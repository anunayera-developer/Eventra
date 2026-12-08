import React, { useRef } from 'react';
import { Ticket, Award, ShieldCheck, MailCheck } from 'lucide-react';

export default function GlassLogo3D() {
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${((0.5 - py) * 16).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((px - 0.5) * 18).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    });
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--gx', '50%');
    el.style.setProperty('--gy', '50%');
  };

  return (
    <div
      className="relative flex items-center justify-center py-10 select-none"
      style={{ perspective: '1200px' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Orbiting Ambient Glow */}
      <div className="absolute w-80 h-80 rounded-full bg-gradient-to-tr from-[#7C2B3F]/25 via-rose-400/20 to-indigo-500/25 blur-3xl pointer-events-none animate-blob-morph" />

      {/* Rotating Dashed Orbital Halo */}
      <div className="absolute w-[360px] h-[360px] sm:w-[420px] sm:h-[420px] rounded-full border border-dashed border-[#7C2B3F]/20 pointer-events-none animate-spin-slow" />
      <div className="absolute w-[310px] h-[310px] sm:w-[370px] sm:h-[370px] rounded-full border border-indigo-400/15 pointer-events-none animate-spin-reverse" />

      {/* Floating Satellite Micro-Badges */}
      <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/90 backdrop-blur-md border border-white shadow-lg text-[11px] font-bold text-stone-800 absolute -top-1 left-2 z-20 animate-float-y">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>QR Gate Ready</span>
      </div>

      <div
        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/90 backdrop-blur-md border border-white shadow-lg text-[11px] font-bold text-stone-800 absolute bottom-2 -right-2 z-20 animate-float-y"
        style={{ animationDelay: '-2.6s' }}
      >
        <MailCheck className="w-3.5 h-3.5 text-[#7C2B3F]" />
        <span>PDF Cert Mailed</span>
      </div>

      {/* 3D Glass Prism Container (GPU CSS-Var Driven) */}
      <div
        ref={cardRef}
        className="relative w-80 sm:w-96 rounded-[2.2rem] p-8 transition-transform duration-300 ease-out shadow-[0_30px_70px_-15px_rgba(124,43,63,0.26)] transform-gpu will-change-transform group"
        style={{
          transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
          transformStyle: 'preserve-3d',
          background: 'linear-gradient(145deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.48) 100%)',
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
          border: '1.5px solid rgba(255, 255, 255, 0.92)'
        }}
      >
        {/* Dynamic Glare Reflection */}
        <div
          className="absolute inset-0 rounded-[2.2rem] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: 'radial-gradient(circle 240px at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.55), transparent 70%)'
          }}
        />
        <div className="absolute inset-0 rounded-[2.2rem] bg-gradient-to-br from-white/70 via-transparent to-[#7C2B3F]/10 pointer-events-none" />

        {/* Floating Inner 3D Logo Prism */}
        <div
          className="relative flex flex-col items-center text-center space-y-5"
          style={{ transform: 'translateZ(36px)' }}
        >
          <div className="w-32 h-32 rounded-3xl p-2 bg-white/85 backdrop-blur-md border border-white shadow-xl flex items-center justify-center animate-float">
            <div className="w-full h-full rounded-2xl bg-[#7C2B3F] p-2.5 shadow-inner flex items-center justify-center overflow-hidden">
              <img
                src="/images/eventra-logo.png"
                alt="EVENTRA"
                className="w-full h-full object-contain drop-shadow-md"
              />
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-2xl font-black tracking-tight text-stone-900 font-display">
              EVENTRA
            </h3>
            <p className="text-xs font-semibold text-[#7C2B3F]">
              Campus Events, Ticketing &amp; Certificates
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
            <div className="p-3 rounded-2xl bg-white/85 border border-white/95 shadow-sm text-left transition-transform duration-300 group-hover:-translate-y-0.5">
              <div className="flex items-center gap-1.5 text-rose-600 text-[10px] font-bold uppercase">
                <Ticket className="w-3.5 h-3.5" /> Passes
              </div>
              <span className="text-sm font-extrabold text-stone-900 block mt-0.5">Instant QR</span>
            </div>
            <div className="p-3 rounded-2xl bg-white/85 border border-white/95 shadow-sm text-left transition-transform duration-300 group-hover:-translate-y-0.5">
              <div className="flex items-center gap-1.5 text-amber-600 text-[10px] font-bold uppercase">
                <Award className="w-3.5 h-3.5" /> Awards
              </div>
              <span className="text-sm font-extrabold text-stone-900 block mt-0.5">Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
