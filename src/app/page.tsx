/**
 * Rahi - Landing Page (Premium Redesign)
 * 
 * Extraordinary UI with:
 * - Immersive hero with animated gradient mesh
 * - Glassmorphic feature cards with hover glow
 * - Animated stats with gradient numbers
 * - Step-by-step timeline with connector lines
 * - Premium CTA banner with gradient border
 * - Polished footer
 */

import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="app-header">
        <div className="app-header-inner">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-extrabold text-xs shadow-lg shadow-cyan-500/20">
              RC
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Rahi</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-8">
            <Link href="/assessment" className="text-sm text-gray-300 hover:text-white transition font-medium">
              Symptom Check
            </Link>
            <Link href="/appointments" className="text-sm text-gray-300 hover:text-white transition font-medium">
              Doctors
            </Link>
            <Link href="/login" className="text-sm text-gray-300 hover:text-white transition font-medium">
              Login
            </Link>
            <Link href="/signup" className="btn-primary !py-2.5 !px-6 !text-sm !font-semibold">
              Get Started
            </Link>
          </div>

          {/* Mobile Menu */}
          <button className="md:hidden p-2 text-xl text-gray-300 hover:text-white transition">
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </nav>

      {/* ============================================
          HERO SECTION — Immersive & Stunning
          ============================================ */}
      <section className="relative min-h-[92vh] flex items-center justify-center px-6 pt-20 overflow-hidden">
        {/* Animated gradient orbs */}
        <div className="absolute top-[15%] left-[20%] w-[400px] h-[400px] bg-cyan-500/[0.07] rounded-full blur-[120px] float"></div>
        <div className="absolute bottom-[10%] right-[15%] w-[450px] h-[450px] bg-purple-500/[0.06] rounded-full blur-[120px] float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-[60%] left-[60%] w-[300px] h-[300px] bg-pink-500/[0.04] rounded-full blur-[100px] float" style={{ animationDelay: '4s' }}></div>

        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-[0.02]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}></div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-cyan-500/[0.08] border border-cyan-500/20 text-cyan-300 text-xs font-semibold mb-10 animate-in tracking-widest uppercase">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-sm shadow-cyan-400/50"></span>
            AI-Powered Healthcare
          </div>
          
          {/* Main Heading */}
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold mb-6 leading-[1.05] animate-in tracking-tight" style={{ animationDelay: '80ms' }}>
            <span className="text-white">Healthcare Access</span>
            <br />
            <span className="text-white">for </span>
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">Rural Communities</span>
          </h1>
          
          {/* Subheading */}
          <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto mb-12 animate-in leading-relaxed font-light" style={{ animationDelay: '160ms' }}>
            AI-powered symptom assessment that works offline. Connect with doctors through 
            teleconsultation — <span className="text-white font-medium">quality healthcare, even without internet.</span>
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in" style={{ animationDelay: '240ms' }}>
            <Link href="/assessment" className="btn-primary text-base !px-8 !py-4 pulse-glow !rounded-xl !font-semibold">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Check Your Symptoms
            </Link>
            <Link href="/signup" className="btn-secondary text-base !px-8 !py-4 !rounded-xl !font-semibold">
              Create Free Account
            </Link>
          </div>
          
          {/* Trust Indicators */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mt-14 text-sm text-gray-400 animate-in font-medium" style={{ animationDelay: '320ms' }}>
            {[
              { label: 'Works Offline', icon: '📡' },
              { label: '24 Conditions', icon: '🩺' },
              { label: '95% Accuracy', icon: '🎯' },
              { label: 'Free to Use', icon: '✨' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span className="text-base">{item.icon}</span>
                <span className="text-gray-300">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          FEATURES — Glassmorphic Cards with Glow
          ============================================ */}
      <section className="py-24 px-6 relative">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 w-[600px] h-[600px] bg-cyan-500/[0.03] rounded-full blur-[150px] pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400 mb-4">Features</p>
            <h2 className="text-3xl md:text-5xl font-extrabold mb-4 text-white tracking-tight">
              Why Choose <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">Rahi?</span>
            </h2>
            <p className="text-gray-300 max-w-xl mx-auto text-base">
              Purpose-built for rural communities with limited internet connectivity
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Feature 1: AI Symptom Analysis */}
            <div className="feature-card-premium feature-card-cyan">
              <div className="feature-icon-box" style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.15)', color: '#22d3ee' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" /></svg>
              </div>
              <h3 className="text-[1.05rem] font-bold mb-2.5 text-white">AI Symptom Analysis</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Describe symptoms in plain language. Our AI uses TF-IDF and Naive Bayes to suggest conditions with high accuracy.</p>
            </div>

            {/* Feature 2: Works Offline */}
            <div className="feature-card-premium feature-card-emerald">
              <div className="feature-icon-box" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)', color: '#34d399' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z" /></svg>
              </div>
              <h3 className="text-[1.05rem] font-bold mb-2.5 text-white">Works Offline</h3>
              <p className="text-gray-400 text-sm leading-relaxed">No internet? No problem. The AI model runs entirely in your browser. Data syncs when you&apos;re back online.</p>
            </div>

            {/* Feature 3: Find Specialists */}
            <div className="feature-card-premium feature-card-purple">
              <div className="feature-icon-box" style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.15)', color: '#c084fc' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
              </div>
              <h3 className="text-[1.05rem] font-bold mb-2.5 text-white">Find Specialists</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Get matched with the right doctor based on your symptoms. Book teleconsultation directly from the app.</p>
            </div>

            {/* Feature 4: Private & Secure */}
            <div className="feature-card-premium feature-card-rose">
              <div className="feature-icon-box" style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.15)', color: '#fb7185' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>
              </div>
              <h3 className="text-[1.05rem] font-bold mb-2.5 text-white">Private &amp; Secure</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Health data stays on your device. We use encryption and secure authentication to protect your information.</p>
            </div>

            {/* Feature 5: Install as App */}
            <div className="feature-card-premium feature-card-amber">
              <div className="feature-icon-box" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)', color: '#fbbf24' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" /></svg>
              </div>
              <h3 className="text-[1.05rem] font-bold mb-2.5 text-white">Install as App</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Rahi is a PWA. Install it on your phone for quick access, just like a native app — no app store needed.</p>
            </div>

            {/* Feature 6: Health History */}
            <div className="feature-card-premium feature-card-blue">
              <div className="feature-icon-box" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.15)', color: '#60a5fa' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75" /></svg>
              </div>
              <h3 className="text-[1.05rem] font-bold mb-2.5 text-white">Health History</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Track assessments over time. Share health history with doctors for better, more informed consultations.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          STATS — Animated Gradient Numbers
          ============================================ */}
      <section className="py-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/[0.03] via-purple-500/[0.02] to-cyan-500/[0.03]"></div>
        <hr className="section-divider absolute top-0 left-0 right-0" />
        <hr className="section-divider absolute bottom-0 left-0 right-0" />
        
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { value: '24', label: 'Conditions Detected', color: 'from-cyan-400 to-blue-400' },
              { value: '95%', label: 'AI Accuracy', color: 'from-emerald-400 to-cyan-400' },
              { value: '500+', label: 'Symptom Vocabulary', color: 'from-purple-400 to-pink-400' },
              { value: '100%', label: 'Offline Capable', color: 'from-amber-400 to-orange-400' },
            ].map((stat, i) => (
              <div key={i} className="text-center p-6 rounded-2xl transition-all duration-300 hover:-translate-y-1" style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
              }}>
                <div className={`text-4xl md:text-5xl font-extrabold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent tracking-tight`}>
                  {stat.value}
                </div>
                <p className="text-gray-400 mt-2 text-sm font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          HOW IT WORKS — Timeline with Connectors
          ============================================ */}
      <section className="py-24 px-6 relative">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400 mb-4">Process</p>
            <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
              How It <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">Works</span>
            </h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connector line (desktop only) */}
            <div className="hidden md:block absolute top-[3.5rem] left-[16%] right-[16%] h-px bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-pink-500/20"></div>

            {[
              { num: '1', title: 'Describe Symptoms', desc: 'Type your symptoms in plain language or select from common symptoms list', color: { bg: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.2)', text: '#22d3ee' } },
              { num: '2', title: 'Get AI Analysis', desc: 'Our AI analyzes your symptoms and suggests possible conditions instantly', color: { bg: 'rgba(168,85,247,0.1)', border: 'rgba(168,85,247,0.2)', text: '#c084fc' } },
              { num: '3', title: 'Consult a Doctor', desc: 'Book a teleconsultation with the recommended specialist directly', color: { bg: 'rgba(244,63,94,0.1)', border: 'rgba(244,63,94,0.2)', text: '#fb7185' } },
            ].map((step, i) => (
              <div key={i} className="text-center relative z-10">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-extrabold mx-auto mb-5 shadow-lg"
                  style={{ background: step.color.bg, border: `1.5px solid ${step.color.border}`, color: step.color.text, boxShadow: `0 8px 32px ${step.color.bg}` }}
                >
                  {step.num}
                </div>
                <h3 className="font-bold text-white mb-2 text-lg">{step.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          CTA SECTION — Premium Banner
          ============================================ */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="relative p-12 md:p-16 rounded-3xl text-center overflow-hidden" style={{
            background: 'linear-gradient(135deg, rgba(6,182,212,0.06) 0%, rgba(168,85,247,0.04) 50%, rgba(6,182,212,0.06) 100%)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            {/* Top gradient line */}
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent"></div>
            {/* Bottom gradient line */}
            <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-purple-400/30 to-transparent"></div>
            
            {/* Floating orb */}
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-cyan-500/[0.06] rounded-full blur-[80px] pointer-events-none"></div>
            <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-purple-500/[0.06] rounded-full blur-[80px] pointer-events-none"></div>

            <h2 className="text-3xl md:text-4xl font-extrabold mb-4 text-white relative z-10 tracking-tight">
              Start Your Health Check Now
            </h2>
            <p className="text-gray-300 mb-10 max-w-lg mx-auto text-base relative z-10 leading-relaxed">
              It only takes 2 minutes. Get AI-powered health guidance right now, 
              even without internet connection.
            </p>
            <Link href="/assessment" className="btn-primary !px-10 !py-4 !text-base !rounded-xl !font-semibold relative z-10">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Check Symptoms Free
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================
          FOOTER — Clean & Minimal
          ============================================ */}
      <footer className="py-12 px-6 border-t border-white/[0.04]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-[0.55rem]">
                RC
              </div>
              <span className="font-bold text-sm text-white">Rahi</span>
              <span className="text-xs text-gray-500 ml-1">© 2026</span>
            </div>
            
            <p className="text-xs text-gray-400 text-center max-w-md">
              ⚠️ For informational purposes only. Not a substitute for professional medical advice, diagnosis, or treatment.
            </p>
            
            <div className="flex items-center gap-6 text-xs text-gray-400">
              <Link href="/terms" className="hover:text-white transition font-medium">Terms</Link>
              <Link href="/privacy" className="hover:text-white transition font-medium">Privacy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
