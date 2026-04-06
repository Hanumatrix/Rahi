'use client';

/**
 * VideoCall Component
 * 
 * Premium video call interface for teleconsultation.
 * Features:
 * - Local + remote video feeds (PiP layout)
 * - Floating glassmorphism control bar
 * - Network quality indicator
 * - Call timer
 * - Audio-only mode toggle
 * - Connection status overlay
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { WebRTCManager, type ConnectionState, type CallStats } from '@/lib/webrtc';

interface VideoCallProps {
  appointmentId: string;
  role: 'patient' | 'doctor';
  remoteName: string;
  onCallEnd: () => void;
}

export default function VideoCall({ appointmentId, role, remoteName, onCallEnd }: VideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const managerRef = useRef<WebRTCManager | null>(null);

  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [stats, setStats] = useState<CallStats | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);

  // Format seconds to MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get network quality color
  const getQualityColor = (quality: string): string => {
    switch (quality) {
      case 'excellent': return 'bg-emerald-500';
      case 'good': return 'bg-green-400';
      case 'poor': return 'bg-yellow-400';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  // Get connection status message
  const getStatusMessage = (state: ConnectionState): string => {
    switch (state) {
      case 'idle': return 'Initializing...';
      case 'connecting': return 'Connecting...';
      case 'connected': return '';
      case 'reconnecting': return 'Reconnecting...';
      case 'disconnected': return 'Call Ended';
      case 'failed': return 'Connection Failed';
      default: return '';
    }
  };

  // Initialize the call
  const initCall = useCallback(async () => {
    const manager = new WebRTCManager(appointmentId, role, {
      onRemoteStream: (stream) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = stream;
          // Explicitly play — some browsers need this even with autoPlay attribute
          remoteVideoRef.current.play().catch(() => {
            // Autoplay may be blocked — user interaction required
            console.debug('Remote video autoplay blocked');
          });
        }
      },
      onConnectionStateChange: (state) => {
        setConnectionState(state);
        if (state === 'disconnected' || state === 'failed') {
          // Don't auto-end, let user manually end
        }
      },
      onStatsUpdate: (newStats) => {
        setStats(newStats);
        setCallDuration(newStats.callDuration);
      },
      onError: (error) => {
        console.error('WebRTC error:', error);
      },
    });

    managerRef.current = manager;

    try {
      // Get local media
      const localStream = await manager.initLocalStream();
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }
      setIsInitializing(false);

      if (role === 'doctor') {
        // Doctor creates the offer
        await manager.startCall();
      } else {
        // Patient creates peer connection upfront and polls for offer
        // All signals (offer + ICE) go through the manager's handleSignal
        await manager.waitForCall();
      }
    } catch (error) {
      console.error('Failed to initialize call:', error);
      setConnectionState('failed');
      setIsInitializing(false);
    }
  }, [appointmentId, role]);

  useEffect(() => {
    initCall();
    return () => {
      managerRef.current?.endCall();
    };
  }, [initCall]);

  // Controls
  const handleToggleMute = () => {
    if (managerRef.current) {
      const isEnabled = managerRef.current.toggleAudio();
      setIsMuted(!isEnabled);
    }
  };

  const handleToggleVideo = () => {
    if (managerRef.current) {
      const isAudioOnly = managerRef.current.toggleVideo();
      setIsVideoOff(isAudioOnly);
    }
  };

  const handleEndCall = () => {
    managerRef.current?.endCall();
    onCallEnd();
  };

  const statusMessage = getStatusMessage(connectionState);
  const showOverlay = connectionState !== 'connected' && !isInitializing;

  return (
    <div className="video-call-container">
      {/* Remote Video (Main) */}
      <div className="video-main">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="video-feed"
        />

        {/* Connection Status Overlay */}
        {(showOverlay || isInitializing) && (
          <div className="video-overlay">
            <div className="text-center max-w-sm px-4">
              {connectionState === 'failed' ? (
                <>
                  <div className="text-5xl mb-4">❌</div>
                  <p className="text-lg font-semibold text-white mb-2">Connection Failed</p>
                  <p className="text-sm text-gray-400 mb-1">This can happen if:</p>
                  <ul className="text-xs text-gray-500 mb-6 space-y-1 text-left mx-auto max-w-[14rem]">
                    <li>• The other party hasn&apos;t joined yet</li>
                    <li>• Your network connection is unstable</li>
                    <li>• Camera/mic permissions were blocked</li>
                  </ul>
                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={() => {
                        setConnectionState('idle');
                        setIsInitializing(true);
                        managerRef.current?.endCall();
                        initCall();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-cyan-500/20 text-cyan-300 text-sm font-medium hover:bg-cyan-500/30 transition border border-cyan-500/20"
                    >
                      🔄 Retry Connection
                    </button>
                    <button
                      onClick={onCallEnd}
                      className="px-5 py-2.5 rounded-xl bg-white/5 text-gray-300 text-sm font-medium hover:bg-white/10 transition border border-white/10"
                    >
                      Back to Room
                    </button>
                  </div>
                </>
              ) : connectionState === 'disconnected' ? (
                <>
                  <div className="text-5xl mb-4">📞</div>
                  <p className="text-lg font-semibold text-white mb-2">Call Ended</p>
                  <button
                    onClick={onCallEnd}
                    className="px-5 py-2.5 rounded-xl bg-white/5 text-gray-300 text-sm font-medium hover:bg-white/10 transition border border-white/10 mt-2"
                  >
                    Back to Room
                  </button>
                </>
              ) : connectionState === 'reconnecting' ? (
                <>
                  <div className="spinner !w-10 !h-10 mx-auto mb-4"></div>
                  <p className="text-lg font-medium text-white">Reconnecting…</p>
                  <p className="text-sm text-gray-400 mt-2">Trying to restore the connection</p>
                </>
              ) : (
                <>
                  <div className="spinner !w-10 !h-10 mx-auto mb-4"></div>
                  <p className="text-lg font-medium text-white">
                    {isInitializing ? 'Starting camera...' : 'Connecting...'}
                  </p>
                  {connectionState === 'connecting' && (
                    <p className="text-sm text-gray-400 mt-2">
                      {role === 'doctor' 
                        ? 'Waiting for patient to join the call…'
                        : 'Connecting to doctor — make sure they started the call…'}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Remote user name */}
        {connectionState === 'connected' && (
          <div className="video-remote-label">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-2"></span>
            {remoteName}
          </div>
        )}

        {/* Call Timer */}
        {connectionState === 'connected' && (
          <div className="video-timer">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse inline-block mr-2"></span>
            {formatDuration(callDuration)}
          </div>
        )}
      </div>

      {/* Local Video (PiP) */}
      <div className="video-pip">
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="video-feed"
        />
        {isVideoOff && (
          <div className="video-pip-overlay">
            <span className="text-2xl">🎤</span>
            <span className="text-xs text-gray-300 mt-1">Audio Only</span>
          </div>
        )}
      </div>

      {/* Network Quality */}
      {stats && connectionState === 'connected' && (
        <div className="video-network-indicator">
          <span className={`w-2 h-2 rounded-full ${getQualityColor(stats.networkQuality)} inline-block`}></span>
          <span className="text-xs text-gray-300 capitalize">{stats.networkQuality}</span>
          <span className="text-xs text-gray-500">{stats.roundTripTime}ms</span>
        </div>
      )}

      {/* Control Bar */}
      <div className="video-controls">
        <button
          onClick={handleToggleMute}
          className={`video-control-btn ${isMuted ? 'video-control-btn-active' : ''}`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? '🔇' : '🎤'}
          <span className="text-xs mt-1">{isMuted ? 'Unmute' : 'Mute'}</span>
        </button>

        <button
          onClick={handleToggleVideo}
          className={`video-control-btn ${isVideoOff ? 'video-control-btn-active' : ''}`}
          title={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
        >
          {isVideoOff ? '📷' : '🎥'}
          <span className="text-xs mt-1">{isVideoOff ? 'Camera On' : 'Camera Off'}</span>
        </button>

        <button
          onClick={handleEndCall}
          className="video-control-btn video-control-btn-end"
          title="End Call"
        >
          📞
          <span className="text-xs mt-1">End</span>
        </button>
      </div>
    </div>
  );
}
