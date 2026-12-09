import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import {
  Sparkles,
  ArrowRight,
  Compass,
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  ShieldCheck,
  Award,
  Building2,
  Zap,
  MailCheck,
  Search,
  ScanLine,
  CreditCard,
  Code2,
  Music,
  Wrench,
  Trophy
} from 'lucide-react';
import GlassLogo3D from '../components/common/GlassLogo3D';

function Reveal({ children, delay = 0, variant = 'up', className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const hiddenStyles = {
    up: { opacity: 0, transform: 'translate3d(0, 36px, 0)' },
    left: { opacity: 0, transform: 'translate3d(-44px, 0, 0)' },
    right: { opacity: 0, transform: 'translate3d(44px, 0, 0)' },
    flip: { opacity: 0, transform: 'perspective(900px) rotateX(24deg) translate3d(0, 20px, 0)' },
    zoom: { opacity: 0, transform: 'scale(0.88) translate3d(0, 16px, 0)' },
    curtain: { opacity: 0, clipPath: 'inset(14% 0% 14% 0% round 24px)', transform: 'translate3d(0, 20px, 0)' },
    unfold: { opacity: 0, transform: 'perspective(900px) rotateY(-18deg) translate3d(-14px, 0, 0)' },
    iris: { opacity: 0, clipPath: 'circle(16% at 50% 50%)', transform: 'scale(0.96)' },
    blur: { opacity: 0, transform: 'scale(0.97) translate3d(0, 16px, 0)' },
    drop3d: { opacity: 0, transform: 'perspective(1000px) rotateX(-20deg) translate3d(0, -28px, 0) scale(0.94)' }
  };

  const shownStyle = {
    opacity: 1,
    transform: 'perspective(1000px) translate3d(0,0,0) rotateX(0deg) rotateY(0deg) scale(1)',
    clipPath: variant === 'curtain' ? 'inset(0% 0% 0% 0% round 0px)' : variant === 'iris' ? 'circle(100% at 50% 50%)' : undefined
  };

  const current = visible ? shownStyle : (hiddenStyles[variant] || hiddenStyles.up);

  return (
    <div
      ref={ref}
      style={{
        ...current,
        transition: `opacity 650ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 700ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms${
          variant === 'curtain' || variant === 'iris' ? `, clip-path 750ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms` : ''
        }`,
        willChange: visible ? 'auto' : 'transform, opacity'
      }}
      className={className}
    >
      {children}
    </div>
  );
}

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  const target = Number(value || 0);

  useEffect(() => {
    const duration = 850;
    const startTime = performance.now();
    let raf;
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return <>{display}</>;
}

// Zero-rerender GPU TiltCard using CSS custom properties
function TiltCard({ children, className = '', onClick }) {
  const cardRef = useRef(null);

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty('--rx', `${((0.5 - py) * 9).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((px - 0.5) * 11).toFixed(2)}deg`);
    el.style.setProperty('--tz', '8px');
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--sheen', '0.55');
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--tz', '0px');
    el.style.setProperty('--sheen', '0');
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: 'perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(var(--tz, 0px))',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
      }}
      className={`relative transform-gpu ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl z-10 transition-opacity duration-300"
        style={{
          opacity: 'var(--sheen, 0)',
          background: 'radial-gradient(circle 220px at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.26), transparent 70%)'
        }}
      />
      {children}
    </div>
  );
}

// Zero-rerender GPU BentoGlowCard using CSS custom properties
function BentoGlowCard({ children, className = '' }) {
  const cardRef = useRef(null);

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--bx', `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--by', `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    el.style.setProperty('--bopacity', '1');
  };

  const handleLeave = () => {
    if (cardRef.current) cardRef.current.style.setProperty('--bopacity', '0');
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-rose-400/40 hover:shadow-2xl hover:shadow-rose-950/40 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: 'var(--bopacity, 0)',
          background: 'radial-gradient(360px circle at var(--bx, 50%) var(--by, 50%), rgba(244, 63, 94, 0.16), rgba(99, 102, 241, 0.1) 45%, transparent 75%)'
        }}
      />
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}

export default function HomeView() {
  const { events, fests, organizations, categories, bookings, certificates, navigateTo } = useApp();
  const [heroSearch, setHeroSearch] = useState('');
  const containerRef = useRef(null);
  const progressRef = useRef(null);

  // 3.5-second Logo Intro Animation
  const [introStage, setIntroStage] = useState(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('eventra_intro_seen') === '1') {
      return 'done';
    }
    return 'playing';
  });

  useEffect(() => {
    if (introStage !== 'playing') {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const t1 = setTimeout(() => setIntroStage('exiting'), 2800);
    const t2 = setTimeout(() => {
      setIntroStage('done');
      document.body.style.overflow = '';
      sessionStorage.setItem('eventra_intro_seen', '1');
    }, 3550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      document.body.style.overflow = '';
    };
  }, [introStage]);

  // Zero-rerender scroll + mouse parallax via CSS variables
  useEffect(() => {
    let scrollRaf = null;
    let mouseRaf = null;
    let latestMouse = null;

    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (containerRef.current) {
          containerRef.current.style.setProperty('--sy', `${y}`);
        }
        if (progressRef.current) {
          progressRef.current.style.width = `${Math.min(100, (y / maxScroll) * 100).toFixed(2)}%`;
        }
        scrollRaf = null;
      });
    };

    const onMouse = (e) => {
      latestMouse = e;
      if (mouseRaf) return;
      mouseRaf = requestAnimationFrame(() => {
        if (latestMouse && containerRef.current) {
          const nx = (latestMouse.clientX / window.innerWidth - 0.5) * 2;
          const ny = (latestMouse.clientY / window.innerHeight - 0.5) * 2;
          containerRef.current.style.setProperty('--mx', nx.toFixed(3));
          containerRef.current.style.setProperty('--my', ny.toFixed(3));
          containerRef.current.style.setProperty('--mpx', `${((latestMouse.clientX / window.innerWidth) * 100).toFixed(1)}%`);
          containerRef.current.style.setProperty('--mpy', `${((latestMouse.clientY / window.innerHeight) * 100).toFixed(1)}%`);
        }
        mouseRaf = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouse, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouse);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      if (mouseRaf) cancelAnimationFrame(mouseRaf);
    };
  }, []);

  const publicEvents = useMemo(
    () => events.filter((e) => e.visibility !== 'private' && e.visibility !== 'unlisted' && e.status !== 'draft'),
    [events]
  );
  const displayFeatured = useMemo(() => {
    const featured = publicEvents.filter((e) => e.isFeatured).slice(0, 6);
    return featured.length > 0 ? featured : publicEvents.slice(0, 3);
  }, [publicEvents]);
  const totalRegistrations = useMemo(
    () => events.reduce((acc, e) => acc + (e.currentParticipants || 0), 0),
    [events]
  );

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigateTo('explore', heroSearch.trim());
  };

  return (
    <div ref={containerRef} className="space-y-28 pb-24 overflow-x-clip relative">
      <style>{`
        @keyframes marqueeFlow {
          0% { transform: translate3d(0%, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes marqueeFlowReverse {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0%, 0, 0); }
        }
        @keyframes spinSlow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes spinReverse {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes floatY {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50% { transform: translate3d(0, -10px, 0); }
        }
        @keyframes heroSlideUp {
          0% { opacity: 0; transform: translate3d(0, 24px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes introLogoIn {
          0% { opacity: 0; transform: perspective(900px) scale(0.5) rotateY(-35deg); }
          45% { opacity: 1; transform: perspective(900px) scale(1.06) rotateY(8deg); }
          100% { opacity: 1; transform: perspective(900px) scale(1) rotateY(0deg); }
        }
        @keyframes introTitleIn {
          0% { opacity: 0; letter-spacing: 0.7em; transform: translateY(14px); }
          100% { opacity: 1; letter-spacing: 0.35em; transform: translateY(0px); }
        }
        @keyframes introBarFill {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        @keyframes introSheen {
          0% { transform: translateX(-140%) skewX(-20deg); }
          100% { transform: translateX(240%) skewX(-20deg); }
        }
        .animate-marquee { animation: marqueeFlow 30s linear infinite; will-change: transform; }
        .animate-marquee-reverse { animation: marqueeFlowReverse 32s linear infinite; will-change: transform; }
        .animate-spin-slow { animation: spinSlow 46s linear infinite; will-change: transform; }
        .animate-spin-reverse { animation: spinReverse 34s linear infinite; will-change: transform; }
        .animate-gradient-text { background-size: 220% auto; animation: gradientShift 6s ease infinite; }
        .animate-float-y { animation: floatY 5.5s ease-in-out infinite; will-change: transform; }
        .hero-stagger-1 { animation: heroSlideUp 650ms cubic-bezier(0.22, 1, 0.36, 1) 50ms both; }
        .hero-stagger-2 { animation: heroSlideUp 700ms cubic-bezier(0.22, 1, 0.36, 1) 150ms both; }
        .hero-stagger-3 { animation: heroSlideUp 700ms cubic-bezier(0.22, 1, 0.36, 1) 250ms both; }
        .hero-stagger-4 { animation: heroSlideUp 700ms cubic-bezier(0.22, 1, 0.36, 1) 350ms both; }
        .intro-logo { animation: introLogoIn 1200ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .intro-title { animation: introTitleIn 1100ms cubic-bezier(0.22, 1, 0.36, 1) 450ms both; }
        .intro-bar { animation: introBarFill 2600ms cubic-bezier(0.4, 0, 0.2, 1) 200ms both; }
        .intro-sheen { animation: introSheen 1500ms ease-in-out 750ms both; }
      `}</style>

      {/* 3.5-Second Creative Logo Intro Curtain */}
      {introStage !== 'done' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 w-screen h-[100dvh] z-[9999] flex flex-col items-center justify-center bg-[#12070B] text-white overflow-hidden transition-all duration-700 ${
              introStage === 'exiting' ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100 scale-100'
            }`}
          >
            <div className="absolute w-[520px] h-[520px] rounded-full border border-rose-300/10 animate-spin-slow pointer-events-none" />
            <div className="absolute w-[360px] h-[360px] rounded-full border border-amber-200/15 animate-spin-reverse pointer-events-none" />
            <div className="absolute w-72 h-72 rounded-full bg-[#7C2B3F]/40 blur-3xl pointer-events-none" />

            <div className="relative flex flex-col items-center gap-6 px-6 text-center">
              <div className="intro-logo relative w-28 h-28 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/25 p-4 shadow-2xl shadow-[#7C2B3F]/50 overflow-hidden flex items-center justify-center">
                <div className="intro-sheen absolute inset-y-0 w-12 bg-gradient-to-r from-transparent via-white/45 to-transparent pointer-events-none" />
                <img src="/images/eventra-logo.png" alt="EVENTRA" className="w-full h-full object-contain rounded-2xl relative z-10" />
              </div>

              <div className="space-y-2">
                <h2 className="intro-title text-2xl sm:text-3xl font-black font-display tracking-[0.35em] text-white pl-[0.35em]">
                  EVENTRA
                </h2>
                <p className="text-[11px] uppercase tracking-[0.28em] text-rose-200/75 font-semibold">
                  Every Event &bull; One Stage
                </p>
              </div>

              <div className="w-48 h-1 rounded-full bg-white/10 overflow-hidden mt-1">
                <div className="intro-bar h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-300 to-indigo-400" />
              </div>
            </div>

            <button
              onClick={() => {
                setIntroStage('done');
                document.body.style.overflow = '';
                sessionStorage.setItem('eventra_intro_seen', '1');
              }}
              className="absolute bottom-8 right-8 text-[11px] font-bold uppercase tracking-widest text-white/50 hover:text-white transition-colors cursor-pointer"
            >
              Skip &rarr;
            </button>
          </div>,
          document.body
        )}

      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-transparent">
        <div
          ref={progressRef}
          className="h-full bg-gradient-to-r from-[#7C2B3F] via-rose-500 to-indigo-600"
          style={{ width: '0%' }}
        />
      </div>

      {/* 1. PARALLAX & 3D ILLUSION HERO */}
      <section className="relative overflow-hidden pt-12 pb-24 md:pt-20 md:pb-32">
        <div
          className="absolute inset-0 -z-30 pointer-events-none"
          style={{
            background: 'radial-gradient(600px circle at var(--mpx, 50%) var(--mpy, 35%), rgba(124,43,63,0.08), transparent 65%)'
          }}
        />

        <div
          className="absolute inset-0 -z-30 pointer-events-none opacity-45 transform-gpu"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(124,43,63,0.075) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,43,63,0.075) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            transform:
              'perspective(900px) rotateX(55deg) translate3d(calc(var(--mx, 0) * -14px), calc(-60px + var(--sy, 0) * 0.14px), 0) scale(1.36)',
            transformOrigin: 'center top',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.92), transparent 85%)'
          }}
        />

        <div
          className="absolute -top-32 right-[-120px] w-[720px] h-[720px] -z-20 pointer-events-none opacity-35 transform-gpu"
          style={{
            transform: 'translate3d(calc(var(--mx, 0) * 24px), calc(var(--my, 0) * 18px + var(--sy, 0) * 0.16px), 0)'
          }}
        >
          <div
            className="w-full h-full rounded-full animate-spin-slow"
            style={{
              background:
                'repeating-radial-gradient(circle at center, transparent 0px, transparent 14px, rgba(124,43,63,0.13) 15px, transparent 16px)'
            }}
          />
        </div>

        <div
          className="absolute top-12 left-[-180px] w-[540px] h-[540px] -z-20 pointer-events-none opacity-30 transform-gpu"
          style={{
            transform: 'translate3d(calc(var(--mx, 0) * -20px), calc(var(--my, 0) * -14px + var(--sy, 0) * 0.1px), 0)'
          }}
        >
          <div
            className="w-full h-full rounded-full animate-spin-reverse"
            style={{
              background:
                'repeating-radial-gradient(circle at center, transparent 0px, transparent 18px, rgba(79,70,229,0.13) 19px, transparent 20px)'
            }}
          />
        </div>

        <div className="absolute -top-24 right-0 w-[620px] h-[620px] bg-gradient-to-bl from-[#F7EBEF] via-indigo-100/55 to-transparent blur-3xl -z-10 opacity-85 pointer-events-none" />
        <div className="absolute bottom-0 -left-24 w-[480px] h-[480px] bg-gradient-to-tr from-rose-100/60 via-amber-50/50 to-transparent blur-3xl -z-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <h1 className="hero-stagger-1 text-4xl sm:text-6xl lg:text-[70px] font-black text-[#1E2226] tracking-tight font-display leading-[1.02]">
                Every Event. <br />
                <span className="bg-gradient-to-r from-[#7C2B3F] via-rose-500 to-indigo-600 bg-clip-text text-transparent animate-gradient-text">
                  One Stage.
                </span>
              </h1>

              <p className="hero-stagger-2 text-base sm:text-lg text-stone-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Discover college fests, hackathons, workshops, and cultural nights. Book guest passes in seconds, check in at the gate with QR codes, and receive verified certificates.
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="hero-stagger-3 max-w-xl mx-auto lg:mx-0 bg-white/95 p-2 rounded-2xl border border-stone-200/90 shadow-xl shadow-stone-200/60 flex items-center gap-2 transition-all duration-300 focus-within:border-[#7C2B3F] focus-within:ring-4 focus-within:ring-[#7C2B3F]/10 hover:shadow-2xl"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search hackathons, workshops, colleges..."
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-transparent focus:outline-none text-stone-800 placeholder:text-stone-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md transition-all duration-300 cursor-pointer shrink-0 active:scale-95"
                >
                  Find Events
                </button>
              </form>

              <div className="hero-stagger-4 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  onClick={() => navigateTo('explore')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer group hover:-translate-y-1 active:scale-95"
                >
                  <Compass className="w-4 h-4 group-hover:rotate-45 transition-transform duration-300" />
                  <span>Explore All Events</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-300" />
                </button>
                <button
                  onClick={() => navigateTo('register-org')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white hover:bg-stone-50 text-stone-800 font-bold text-xs border border-stone-200 shadow-sm transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 hover:-translate-y-1 hover:shadow-md active:scale-95"
                >
                  <Building2 className="w-4 h-4 text-[#7C2B3F]" />
                  <span>Host an Event</span>
                </button>
              </div>

              <div className="hero-stagger-4 pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-5 text-xs text-stone-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> No-login guest passes
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" /> QR-verified certificates
                </span>
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-600" /> Direct inbox delivery
                </span>
              </div>
            </div>

            <div
              className="lg:col-span-5 relative animate-float-y transform-gpu"
              style={{
                transform: 'perspective(1200px) rotateY(calc(var(--mx, 0) * 6deg)) rotateX(calc(var(--my, 0) * -5deg))',
                transition: 'transform 120ms ease-out'
              }}
            >
              <GlassLogo3D />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 pt-10 border-t border-stone-200/70">
            {[
              { val: publicEvents.length, label: 'Live Campus Events', color: 'text-[#7C2B3F]' },
              { val: organizations.length, label: 'Colleges & Chapters', color: 'text-indigo-600' },
              { val: totalRegistrations + bookings.length, label: 'Confirmed Passes', color: 'text-emerald-600' },
              { val: certificates.length, label: 'Issued Certificates', color: 'text-amber-600' }
            ].map((stat, i) => (
              <Reveal key={i} delay={i * 90} variant="flip">
                <TiltCard className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm hover:shadow-xl transition-shadow">
                  <span className={`text-3xl font-black ${stat.color} font-display block`}>
                    <AnimatedNumber value={stat.val} />
                  </span>
                  <span className="text-xs text-stone-500 font-semibold mt-1 block">{stat.label}</span>
                </TiltCard>
              </Reveal>
            ))}
          </div>

          <Reveal delay={140} variant="blur" className="mt-10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Browse by Category:</span>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => navigateTo('explore', `cat:${cat.slug}`)}
                  className="px-4 py-2 rounded-full bg-white border border-stone-200 hover:border-[#7C2B3F] hover:text-[#7C2B3F] hover:shadow-md text-xs font-bold text-stone-700 shadow-sm transition-all duration-300 cursor-pointer flex items-center gap-2 hover:-translate-y-0.5 active:scale-95"
                >
                  <span>{cat.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-100 text-stone-500">{cat.count}</span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* DUAL COUNTER-SCROLLING KINETIC MARQUEE RIBBONS */}
      <div className="relative -mt-12 space-y-2.5 -rotate-1 scale-[1.03] select-none">
        <div className="overflow-hidden py-3.5 bg-[#18181B] text-white border-y border-stone-800 shadow-xl">
          <div className="flex whitespace-nowrap animate-marquee gap-10 text-xs font-extrabold uppercase tracking-[0.22em] text-stone-300">
            {[...Array(2)].map((_, idx) => (
              <div key={idx} className="flex items-center gap-10 shrink-0">
                <span className="text-amber-300">HACKATHONS</span>
                <span>•</span>
                <span>CULTURAL FESTS</span>
                <span>•</span>
                <span className="text-rose-300">LIVE QR GATE CHECK-IN</span>
                <span>•</span>
                <span>WORKSHOPS &amp; LABS</span>
                <span>•</span>
                <span className="text-emerald-300">PDF CERTIFICATES ATTACHED</span>
                <span>•</span>
                <span>CAMPUS CHAMPIONSHIPS</span>
                <span>•</span>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden py-3 bg-gradient-to-r from-[#7C2B3F] via-rose-600 to-indigo-600 text-white shadow-lg">
          <div className="flex whitespace-nowrap animate-marquee-reverse gap-10 text-[11px] font-extrabold uppercase tracking-[0.22em] text-white/95">
            {[...Array(2)].map((_, idx) => (
              <div key={idx} className="flex items-center gap-10 shrink-0">
                <span>INSTANT GUEST PASSES</span>
                <span>•</span>
                <span>FEST TO EVENT MAPPING</span>
                <span>•</span>
                <span>QR CREDENTIAL VERIFICATION</span>
                <span>•</span>
                <span>ORG-ISOLATED WORKSPACES</span>
                <span>•</span>
                <span>DIRECT WINNER EMAILS</span>
                <span>•</span>
                <span>FAST GATE CHECKOUT</span>
                <span>•</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. EVENT FORMATS SHOWCASE (ZOOM POP-IN) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="zoom" className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 block mb-1">
            Built For Every Campus Event
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
            Every Format, One Workspace
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              slug: 'cat:technical',
              bg: 'bg-indigo-50/80 border-indigo-200/80',
              iconBg: 'bg-indigo-600',
              icon: Code2,
              title: 'Hackathons & Tech',
              desc: 'Team registration, mentor check-ins, and ranked winner certificates.'
            },
            {
              slug: 'cat:cultural',
              bg: 'bg-rose-50/80 border-rose-200/80',
              iconBg: 'bg-rose-600',
              icon: Music,
              title: 'Cultural & Concerts',
              desc: 'Paid or free passes with fast QR gate scanning at the venue.'
            },
            {
              slug: 'cat:workshops',
              bg: 'bg-emerald-50/80 border-emerald-200/80',
              iconBg: 'bg-emerald-600',
              icon: Wrench,
              title: 'Workshops & Labs',
              desc: 'Seat limits, attendance rosters, and participation certificates.'
            },
            {
              slug: 'cat:competitions',
              bg: 'bg-amber-50/80 border-amber-200/80',
              iconBg: 'bg-amber-600',
              icon: Trophy,
              title: 'Competitions',
              desc: 'First, Second, and Third Prize certificate generation approved by org leads.'
            }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={idx} delay={idx * 90} variant="zoom">
                <TiltCard
                  onClick={() => navigateTo('explore', item.slug)}
                  className={`p-6 rounded-3xl border ${item.bg} hover:shadow-2xl transition-shadow duration-300 cursor-pointer space-y-3 h-full`}
                >
                  <div className={`w-11 h-11 rounded-2xl ${item.iconBg} text-white flex items-center justify-center shadow-md`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-stone-900 font-display">{item.title}</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
                </TiltCard>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 3. FESTS & FESTIVALS SHOWCASE (CURTAIN WIPE + CLEAN BASIC HOVER) */}
      {(fests || []).length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal variant="left" className="flex flex-col md:flex-row items-start md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Multi-Event Festivals</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
                Campus Fests &amp; Lineups
              </h2>
            </div>
            <button
              onClick={() => navigateTo('explore')}
              className="text-xs font-bold text-[#7C2B3F] hover:text-[#5B1C2E] flex items-center gap-1.5 cursor-pointer bg-white px-4 py-2.5 rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
            >
              <span>Browse All Events</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {(fests || []).map((fest, idx) => {
              const festEvents = publicEvents.filter((ev) => Number(ev.festId) === Number(fest.id));
              return (
                <Reveal key={fest.id} delay={idx * 100} variant="curtain">
                  <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col h-full">
                    <div
                      onClick={() => navigateTo('explore', `fest:${fest.id}`)}
                      className="relative h-44 overflow-hidden bg-stone-900 cursor-pointer group"
                    >
                      <img
                        src={fest.banner || festEvents[0]?.banner || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80'}
                        alt={fest.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-white/95 text-[10px] font-bold uppercase tracking-wider text-stone-800 shadow-sm">
                          {fest.status || 'upcoming'}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-[#7C2B3F] text-white text-[10px] font-bold shadow-sm">
                          {festEvents.length} Event{festEvents.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="absolute bottom-3.5 left-4 right-4 text-white">
                        <h3 className="text-lg font-extrabold font-display line-clamp-1">{fest.name}</h3>
                        <p className="text-[11px] text-white/80">
                          {fest.startDate || 'TBD'} – {fest.endDate || 'TBD'} {fest.venue ? `• ${fest.venue}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      {fest.description && (
                        <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">{fest.description}</p>
                      )}

                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                          {fest.name} &rarr; Events
                        </span>
                        {festEvents.length > 0 ? (
                          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                            {festEvents.map((ev) => (
                              <button
                                key={ev.id}
                                onClick={() => navigateTo('event', ev.id.toString())}
                                className="w-full px-3 py-2 rounded-xl bg-stone-50 hover:bg-[#F7EBEF] border border-stone-200/80 hover:border-[#7C2B3F]/30 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer group"
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-stone-800 group-hover:text-[#7C2B3F] block truncate">
                                    {ev.name}
                                  </span>
                                  <span className="text-[10px] text-stone-500 block">
                                    {ev.date} &bull; {ev.eventType === 'free' ? 'Free' : `Rs. ${ev.ticketPrice}`}
                                  </span>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#7C2B3F] group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-stone-400 italic">Events for this fest will be announced soon.</p>
                        )}
                      </div>

                      <button
                        onClick={() => navigateTo('explore', `fest:${fest.id}`)}
                        className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-[#7C2B3F] text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <span>Explore {fest.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. FEATURED EVENTS SHOWCASE (SLIDE-UP + CLEAN BASIC HOVER) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="right" className="flex flex-col md:flex-row items-start md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7C2B3F] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Upcoming Highlights</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
              Featured Campus Events
            </h2>
          </div>
          <button
            onClick={() => navigateTo('explore')}
            className="text-xs font-bold text-[#7C2B3F] hover:text-[#5B1C2E] flex items-center gap-1.5 cursor-pointer bg-white px-4 py-2.5 rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
          >
            <span>View Full Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {displayFeatured.map((event, idx) => (
            <Reveal key={event.id} delay={idx * 100} variant="up">
              <div
                onClick={() => navigateTo('event', event.id.toString())}
                className="bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col group cursor-pointer h-full"
              >
                <div className="relative h-52 overflow-hidden bg-stone-900">
                  <img
                    src={event.banner}
                    alt={event.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out opacity-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"></div>

                  <div className="absolute top-3.5 left-3.5 flex gap-2">
                    <span className="px-3 py-1 rounded-full bg-white/95 text-[11px] font-bold text-stone-800 shadow-sm">
                      {event.category}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shadow-sm ${
                        event.eventType === 'free' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {event.eventType === 'free' ? 'Free Entry' : `Rs. ${event.ticketPrice}`}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-[11px] font-semibold">
                    <span>{Math.max(0, event.maxParticipants - event.currentParticipants)} spots left</span>
                  </div>
                </div>

                <div className="p-6 sm:p-7 flex-1 flex flex-col">
                  {(() => {
                    const parentFest = event.festId ? (fests || []).find((f) => Number(f.id) === Number(event.festId)) : null;
                    return parentFest ? (
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7C2B3F] bg-[#F7EBEF] px-2.5 py-0.5 rounded-full self-start mb-2">
                        <span>{parentFest.name}</span>
                        <span>&rarr;</span>
                        <span className="truncate max-w-[140px]">{event.name}</span>
                      </div>
                    ) : null;
                  })()}
                  <h3 className="text-lg font-bold text-stone-900 group-hover:text-[#7C2B3F] transition-colors line-clamp-1 mb-2 font-display">
                    {event.name}
                  </h3>
                  <p className="text-stone-500 text-xs line-clamp-2 leading-relaxed mb-5 flex-1">
                    {event.description}
                  </p>

                  <div className="space-y-2 text-xs text-stone-600 pt-4 border-t border-stone-100">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#7C2B3F]" />
                      <span className="font-semibold">{event.date}</span>
                      <span className="text-stone-400">&bull;</span>
                      <span className="text-stone-500">{event.startTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-stone-400" />
                      <span className="truncate text-stone-600">{event.venue}</span>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-stone-500">
                      <Users className="w-3.5 h-3.5 text-stone-400" />
                      <span><strong>{event.currentParticipants}</strong> Registered</span>
                    </div>
                    <span className="text-xs font-bold text-[#7C2B3F] flex items-center gap-1 group-hover:translate-x-1 transition-transform duration-300">
                      <span>Get Pass</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. DARK BENTO (3D CASCADE DROP + MAGNETIC GLOW AURA) */}
      <section className="relative overflow-hidden bg-[#141417] text-white py-24 border-y border-stone-800">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 22px)'
          }}
        />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[340px] bg-gradient-to-b from-[#7C2B3F]/25 via-indigo-600/15 to-transparent blur-3xl pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal variant="drop3d" className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 block mb-1">
              Built For Organizers &amp; Attendees
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white font-display">
              Everything Your Campus Needs
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Reveal delay={0} variant="drop3d" className="md:col-span-2">
              <BentoGlowCard className="rounded-3xl p-8 text-white shadow-2xl space-y-6 event-gradient-vibrant border border-white/10 h-full">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                    <MailCheck className="w-6 h-6 text-white" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider">
                    Fast Guest Checkout
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold font-display mb-2">
                    Instant QR Passes &amp; Direct Email Delivery
                  </h3>
                  <p className="text-white/85 text-xs sm:text-sm leading-relaxed max-w-xl">
                    Attendees register in seconds without creating extra passwords. Passes and PDF certificates are emailed directly to their inbox.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="px-3 py-1 rounded-full bg-white/15">1. Quick Registration</span>
                  <span className="px-3 py-1 rounded-full bg-white/15">2. Instant QR Pass</span>
                  <span className="px-3 py-1 rounded-full bg-white/15">3. PDF Certificate Mail</span>
                </div>
              </BentoGlowCard>
            </Reveal>

            <Reveal delay={110} variant="drop3d">
              <BentoGlowCard className="bg-white/5 rounded-3xl border border-white/10 p-7 space-y-4 h-full">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
                  <ScanLine className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-display mb-1.5">
                    Camera QR Gate Scanner
                  </h3>
                  <p className="text-stone-400 text-xs leading-relaxed">
                    Coordinators scan passes using webcam, mobile camera, or uploaded pass images, preventing duplicate check-ins at the gate.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('verify-pass')}
                  className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Pass Scanner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </BentoGlowCard>
            </Reveal>

            <Reveal delay={200} variant="drop3d">
              <BentoGlowCard className="bg-white/5 rounded-3xl border border-white/10 p-7 space-y-4 h-full">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-display mb-1.5">
                    Certificate Studio &amp; Approval
                  </h3>
                  <p className="text-stone-400 text-xs leading-relaxed">
                    Coordinators submit winners, organization admins review and approve, and verified PDF certificates are issued with QR codes.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('verify-cert')}
                  className="text-xs font-bold text-amber-300 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <span>Verify a Certificate</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </BentoGlowCard>
            </Reveal>

            <Reveal delay={290} variant="drop3d" className="md:col-span-2">
              <BentoGlowCard className="bg-white/5 rounded-3xl border border-white/10 p-7 h-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 h-full">
                  <div className="space-y-3 max-w-lg">
                    <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Separate Organization Workspaces</span>
                    </div>
                    <h3 className="text-xl font-bold text-white font-display">
                      Built for Multiple Colleges &amp; Clubs
                    </h3>
                    <p className="text-stone-400 text-xs leading-relaxed">
                      Each college council or student chapter manages its own fests, events, coordinators, logo branding, and certificates independently.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
                    <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-bold text-emerald-200 flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      <span>Card &amp; UPI Checkout</span>
                    </div>
                    <div className="px-4 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-xs font-bold text-rose-200 flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      <span>Dedicated Org Dashboards</span>
                    </div>
                  </div>
                </div>
              </BentoGlowCard>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. HOW EVENTRA WORKS (3D UNFOLD STEP-BY-STEP) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="flip" className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7C2B3F] block mb-1">
            Step by Step
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
            How Eventra Works
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            { num: '01', role: 'Org Admin', color: 'bg-indigo-100 text-indigo-700', title: 'Register Org', desc: 'Colleges and clubs apply and receive workspace approval' },
            { num: '02', role: 'Org Admin', color: 'bg-rose-100 text-rose-700', title: 'Publish Event', desc: 'Set schedules, capacity, visibility, and free or paid tickets' },
            { num: '03', role: 'Participant', color: 'bg-emerald-100 text-emerald-700', title: 'Book Pass', desc: 'Register in seconds and download your QR entry pass' },
            { num: '04', role: 'Coordinator', color: 'bg-sky-100 text-sky-700', title: 'Gate Check-in', desc: 'Scan attendee QR codes at the venue and export attendance' },
            { num: '05', role: 'Org + Coord', color: 'bg-amber-100 text-amber-700', title: 'Send Certificates', desc: 'Approve winner lists and email PDF certificates directly' }
          ].map((step, idx) => (
            <Reveal key={idx} delay={idx * 85} variant="unfold">
              <div
                className={`bg-white rounded-3xl p-6 border border-stone-200/80 text-left shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 h-full ${
                  idx % 2 === 1 ? 'md:translate-y-4' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black text-[#7C2B3F] font-mono bg-[#F7EBEF] w-8 h-8 rounded-xl flex items-center justify-center">
                    {step.num}
                  </span>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${step.color}`}>
                    {step.role}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-stone-900 mb-1.5 font-display">{step.title}</h4>
                <p className="text-stone-500 text-xs leading-relaxed">{step.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 7. REGISTERED ORGANIZATIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <Reveal variant="blur" className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7C2B3F] block mb-1">
            Colleges &amp; Chapters
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
            Registered Organizations
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {organizations.map((org, idx) => (
            <Reveal key={org.id} delay={idx * 90} variant="blur">
              <div className="bg-white p-7 rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="w-13 h-13 rounded-2xl bg-white border border-stone-200 shadow-md p-1.5 flex items-center justify-center overflow-hidden shrink-0">
                      <img src={org.logo} alt={org.name} loading="lazy" className="w-full h-full object-contain rounded-xl" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-stone-900 font-display">{org.name}</h4>
                      <span className="text-xs text-stone-500">{org.institutionName}</span>
                    </div>
                  </div>
                  <p className="text-stone-600 text-xs leading-relaxed mb-4">{org.description}</p>
                </div>
                <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs">
                  <span
                    className={`px-3 py-1 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                      org.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {org.status === 'approved' ? 'Verified Host' : 'Pending Review'}
                  </span>
                  <span className="text-stone-400 text-[11px] font-semibold capitalize">{org.orgType}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 8. CTA BANNER (EXPANDING IRIS REVEAL) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="iris">
          <div className="rounded-3xl p-8 sm:p-14 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl event-gradient-vibrant relative overflow-hidden">
            <div className="space-y-2 text-center md:text-left relative z-10">
              <h2 className="text-2xl sm:text-4xl font-extrabold font-display">
                Ready to Host Your Next Campus Event?
              </h2>
              <p className="text-white/85 text-xs sm:text-sm max-w-xl">
                Register your college council, student chapter, or club to manage fests, ticketing, QR gate check-ins, and certificates in one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
              <button
                onClick={() => navigateTo('register-org')}
                className="px-6 py-3.5 rounded-2xl bg-white text-[#7C2B3F] font-bold text-xs shadow-lg hover:bg-stone-100 cursor-pointer transition-all hover:-translate-y-1 active:scale-95"
              >
                Register Organization
              </button>
              <button
                onClick={() => navigateTo('explore')}
                className="px-6 py-3.5 rounded-2xl bg-white/15 border border-white/30 text-white font-bold text-xs hover:bg-white/25 cursor-pointer transition-all hover:-translate-y-1 active:scale-95"
              >
                Explore Events
              </button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
