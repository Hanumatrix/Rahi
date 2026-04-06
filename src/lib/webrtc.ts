/**
 * WebRTC Manager
 * 
 * Manages the WebRTC peer connection for teleconsultation video calls.
 * 
 * Features:
 * - P2P video/audio connection via RTCPeerConnection
 * - Adaptive bitrate for low-bandwidth networks
 * - Audio-only fallback mode
 * - Network quality monitoring
 * - Auto-reconnection on connection drops
 * - ICE candidate trickle via polling-based signaling
 */

// ===== Types =====

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'failed';
export type NetworkQuality = 'excellent' | 'good' | 'poor' | 'critical';

export interface CallStats {
  roundTripTime: number;      // ms
  packetLoss: number;         // percentage 0-100
  bandwidth: number;          // kbps estimated
  networkQuality: NetworkQuality;
  isAudioOnly: boolean;
  callDuration: number;       // seconds
}

export interface WebRTCCallbacks {
  onRemoteStream: (stream: MediaStream) => void;
  onConnectionStateChange: (state: ConnectionState) => void;
  onStatsUpdate: (stats: CallStats) => void;
  onError: (error: string) => void;
}

// ===== Bandwidth Presets =====

interface BandwidthPreset {
  maxBitrate: number;
  maxWidth: number;
  maxHeight: number;
  maxFramerate: number;
}

const BANDWIDTH_PRESETS: Record<string, BandwidthPreset> = {
  high: { maxBitrate: 1500000, maxWidth: 640, maxHeight: 480, maxFramerate: 15 },
  medium: { maxBitrate: 500000, maxWidth: 320, maxHeight: 240, maxFramerate: 10 },
  low: { maxBitrate: 150000, maxWidth: 160, maxHeight: 120, maxFramerate: 5 },
};

// Free STUN servers for NAT traversal
const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

// ===== WebRTC Manager Class =====

export class WebRTCManager {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private callbacks: WebRTCCallbacks;
  private connectionState: ConnectionState = 'idle';
  private statsInterval: ReturnType<typeof setInterval> | null = null;
  private callStartTime: number = 0;
  private isAudioOnly: boolean = false;
  private appointmentId: string;
  private role: 'patient' | 'doctor';
  private pollingInterval: ReturnType<typeof setInterval> | null = null;
  private pendingCandidates: RTCIceCandidate[] = [];

  constructor(
    appointmentId: string,
    role: 'patient' | 'doctor',
    callbacks: WebRTCCallbacks
  ) {
    this.appointmentId = appointmentId;
    this.role = role;
    this.callbacks = callbacks;
  }

  /**
   * Initialize local media stream
   */
  async initLocalStream(audioOnly: boolean = false): Promise<MediaStream> {
    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: audioOnly ? false : {
          width: { ideal: 640, max: 640 },
          height: { ideal: 480, max: 480 },
          frameRate: { ideal: 15, max: 15 },
          facingMode: 'user',
        },
      };

      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      this.isAudioOnly = audioOnly;
      return this.localStream;
    } catch (error) {
      // If video fails, fall back to audio-only
      if (!audioOnly) {
        console.warn('Video capture failed, falling back to audio-only');
        return this.initLocalStream(true);
      }
      throw error;
    }
  }

  /**
   * Create the RTCPeerConnection and set up event handlers
   */
  private createPeerConnection(): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    // Add local tracks to connection
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.localStream!);
      });
    }

    // Handle remote stream — build a persistent stream from incoming tracks
    if (!this.remoteStream) {
      this.remoteStream = new MediaStream();
    }
    pc.ontrack = (event) => {
      // Add track to our persistent remote stream
      if (event.track) {
        // Remove existing track of the same kind to avoid duplicates
        const existingTracks = this.remoteStream!.getTracks().filter(
          t => t.kind === event.track.kind
        );
        existingTracks.forEach(t => this.remoteStream!.removeTrack(t));
        this.remoteStream!.addTrack(event.track);
      }
      // Always callback with the persistent stream so the <video> element stays updated
      this.callbacks.onRemoteStream(this.remoteStream!);
    };

    // Handle ICE candidates — send to signaling server
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal('ice-candidate', {
          candidate: event.candidate.toJSON(),
        });
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      switch (pc.connectionState) {
        case 'connecting':
          this.updateState('connecting');
          break;
        case 'connected':
          this.updateState('connected');
          this.callStartTime = Date.now();
          this.startStatsMonitoring();
          break;
        case 'disconnected':
          this.updateState('reconnecting');
          // Auto-reconnect timeout
          setTimeout(() => {
            if (this.connectionState === 'reconnecting') {
              this.updateState('failed');
            }
          }, 30000);
          break;
        case 'failed':
          this.updateState('failed');
          break;
        case 'closed':
          this.updateState('disconnected');
          break;
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        // Apply any pending ICE candidates
        this.pendingCandidates.forEach((candidate) => {
          pc.addIceCandidate(candidate).catch(console.error);
        });
        this.pendingCandidates = [];
      }
    };

    this.pc = pc;
    return pc;
  }

  /**
   * Start a call (doctor initiates as offerer)
   */
  async startCall(): Promise<void> {
    this.updateState('connecting');
    const pc = this.createPeerConnection();

    const offer = await pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    });
    await pc.setLocalDescription(offer);

    // Send offer via signaling API
    await this.sendSignal('offer', {
      sdp: offer.sdp,
      type: offer.type,
    });

    // Start polling for answer and ICE candidates
    this.startPolling();
  }

  /**
   * Join a call (patient waits for doctor's offer)
   * Creates peer connection upfront so ICE candidates aren't lost.
   */
  async waitForCall(): Promise<void> {
    this.updateState('connecting');
    this.createPeerConnection();
    // Start polling — when an offer arrives, handleSignal will
    // set remote description, create answer, and send it back.
    this.startPolling();
  }

  /**
   * Toggle video on/off (audio-only mode)
   */
  toggleVideo(): boolean {
    if (!this.localStream) return this.isAudioOnly;

    const videoTracks = this.localStream.getVideoTracks();
    if (videoTracks.length > 0) {
      videoTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      this.isAudioOnly = !videoTracks[0].enabled;
    }

    return this.isAudioOnly;
  }

  /**
   * Toggle microphone on/off
   */
  toggleAudio(): boolean {
    if (!this.localStream) return false;

    const audioTracks = this.localStream.getAudioTracks();
    if (audioTracks.length > 0) {
      audioTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      return audioTracks[0].enabled;
    }
    return false;
  }

  /**
   * End the call and clean up
   */
  endCall(): void {
    this.stopPolling();
    this.stopStatsMonitoring();

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }

    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }

    this.updateState('disconnected');
  }

  // ===== Signaling =====

  private async sendSignal(type: string, data: Record<string, unknown>): Promise<void> {
    try {
      await fetch('/api/consultations/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId: this.appointmentId,
          fromRole: this.role,
          toRole: this.role === 'doctor' ? 'patient' : 'doctor',
          type,
          data,
        }),
      });
    } catch (error) {
      console.error('Failed to send signal:', error);
    }
  }

  private startPolling(): void {
    this.pollingInterval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/consultations/signal?appointmentId=${this.appointmentId}&role=${this.role}`
        );
        if (!res.ok) return;

        const { signals } = await res.json();
        if (!signals || signals.length === 0) return;

        for (const signal of signals) {
          await this.handleSignal(signal);
        }
      } catch (error) {
        // Silently fail on polling errors (may be offline)
        console.debug('Polling error:', error);
      }
    }, 1000); // Poll every 1 second
  }

  private stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  private async handleSignal(signal: { type: string; data: Record<string, unknown> }): Promise<void> {
    if (!this.pc) return;

    switch (signal.type) {
      case 'offer': {
        const offerDesc = new RTCSessionDescription(signal.data as unknown as RTCSessionDescriptionInit);
        await this.pc.setRemoteDescription(offerDesc);
        // Flush any ICE candidates that arrived before the offer
        await this.flushPendingCandidates();
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        await this.sendSignal('answer', { sdp: answer.sdp, type: answer.type });
        break;
      }
      case 'answer': {
        const answerDesc = new RTCSessionDescription(signal.data as unknown as RTCSessionDescriptionInit);
        if (this.pc.signalingState === 'have-local-offer') {
          await this.pc.setRemoteDescription(answerDesc);
          // Flush any ICE candidates that arrived before the answer
          await this.flushPendingCandidates();
        }
        break;
      }
      case 'ice-candidate': {
        const candidateData = signal.data as { candidate: RTCIceCandidateInit };
        if (candidateData.candidate) {
          const candidate = new RTCIceCandidate(candidateData.candidate);
          if (this.pc.remoteDescription) {
            await this.pc.addIceCandidate(candidate);
          } else {
            this.pendingCandidates.push(candidate);
          }
        }
        break;
      }
    }
  }

  private async flushPendingCandidates(): Promise<void> {
    if (!this.pc || this.pendingCandidates.length === 0) return;
    for (const candidate of this.pendingCandidates) {
      try {
        await this.pc.addIceCandidate(candidate);
      } catch (e) {
        console.warn('Failed to add pending ICE candidate:', e);
      }
    }
    this.pendingCandidates = [];
  }

  // ===== Stats & Adaptive Bitrate =====

  private startStatsMonitoring(): void {
    this.statsInterval = setInterval(async () => {
      if (!this.pc) return;

      try {
        const stats = await this.pc.getStats();
        let rtt = 0;
        let packetsLost = 0;
        let packetsSent = 0;
        let bytesSent = 0;

        stats.forEach((report) => {
          if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            rtt = report.currentRoundTripTime ? report.currentRoundTripTime * 1000 : 0;
          }
          if (report.type === 'outbound-rtp' && report.kind === 'video') {
            packetsSent = report.packetsSent || 0;
            bytesSent = report.bytesSent || 0;
          }
          if (report.type === 'remote-inbound-rtp') {
            packetsLost = report.packetsLost || 0;
          }
        });

        const packetLoss = packetsSent > 0 ? (packetsLost / packetsSent) * 100 : 0;
        const bandwidth = bytesSent > 0 ? (bytesSent * 8) / 1000 : 0; // kbps rough
        const quality = this.calculateQuality(rtt, packetLoss);

        const callStats: CallStats = {
          roundTripTime: Math.round(rtt),
          packetLoss: Math.round(packetLoss * 10) / 10,
          bandwidth: Math.round(bandwidth),
          networkQuality: quality,
          isAudioOnly: this.isAudioOnly,
          callDuration: Math.round((Date.now() - this.callStartTime) / 1000),
        };

        this.callbacks.onStatsUpdate(callStats);
        this.adaptBitrate(quality);
      } catch {
        // Stats collection may fail, ignore
      }
    }, 3000); // Every 3 seconds
  }

  private stopStatsMonitoring(): void {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }

  private calculateQuality(rtt: number, packetLoss: number): NetworkQuality {
    if (rtt < 100 && packetLoss < 1) return 'excellent';
    if (rtt < 300 && packetLoss < 3) return 'good';
    if (rtt < 500 && packetLoss < 8) return 'poor';
    return 'critical';
  }

  private async adaptBitrate(quality: NetworkQuality): Promise<void> {
    if (!this.pc) return;

    const sender = this.pc.getSenders().find((s) => s.track?.kind === 'video');
    if (!sender) return;

    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) {
      params.encodings = [{}];
    }

    let preset: BandwidthPreset;
    switch (quality) {
      case 'excellent':
      case 'good':
        preset = BANDWIDTH_PRESETS.high;
        break;
      case 'poor':
        preset = BANDWIDTH_PRESETS.medium;
        break;
      case 'critical':
        preset = BANDWIDTH_PRESETS.low;
        // Auto-switch to audio-only on critical
        if (!this.isAudioOnly) {
          this.toggleVideo();
          this.callbacks.onError('Network quality is very low. Switched to audio-only mode.');
        }
        return;
    }

    params.encodings[0].maxBitrate = preset.maxBitrate;
    try {
      await sender.setParameters(params);
    } catch {
      // Parameter setting may fail, ignore
    }
  }

  // ===== State Management =====

  private updateState(state: ConnectionState): void {
    this.connectionState = state;
    this.callbacks.onConnectionStateChange(state);
  }

  getState(): ConnectionState {
    return this.connectionState;
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  isInAudioOnlyMode(): boolean {
    return this.isAudioOnly;
  }
}

export default WebRTCManager;
