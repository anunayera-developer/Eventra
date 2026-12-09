import React, { useState, useEffect, useRef } from 'react';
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
import { resolveBannerUrl, getFallbackBannerUrl } from '../utils/media';

function Reveal({ children, delay = 0, direction = 'up', className = '' }) {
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
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const initialTransform =
    direction === 'up'
      ? 'translate3d(0, 32px, 0) scale(0.98)'
      : direction === 'zoom'
      ? 'translate3d(0, 14px, 0) scale(0.86)'
      : direction === 'flip'
      ? 'perspective(900px) rotateX(18deg) translate3d(0, 26px, 0)'
      : direction === 'perspective'
      ? 'perspective(1000px) translate3d(0, 40px, -24px) scale(0.96)'
      : direction === 'left'
      ? 'translate3d(-38px, 0, 0)'
      : direction === 'right'
      ? 'translate3d(38px, 0, 0)'
      : direction === 'drop'
      ? 'translate3d(0, -26px, 0) scale(0.96)'
      : direction === 'blur'
      ? 'translate3d(0, 20px, 0)'
      : 'scale(0.92)';

  const timingFn =
    direction === 'zoom'
      ? 'cubic-bezier(0.34, 1.4, 0.64, 1)'
      : 'cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        filter: direction === 'blur' ? (visible ? 'blur(0px)' : 'blur(8px)') : undefined,
        transform: visible ? 'perspective(1000px) rotateX(0deg) translate3d(0, 0, 0) scale(1)' : initialTransform,
        transition: `opacity 650ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 760ms ${timingFn} ${delay}ms, filter 700ms ease-out ${delay}ms`
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

function AnimatedNumber({ value }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);
  const [started, setStarted] = useState(false);
  const target = Number(value || 0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const duration = 900;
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
  }, [target, started]);

  return <span ref={ref}>{display}</span>;
}

function TiltCard({ children, className = '', onClick }) {
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${((0.5 - py) * 9).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((px - 0.5) * 11).toFixed(2)}deg`);
      el.style.setProperty('--tz', '8px');
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--glow-o', '0.65');
    });
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--tz', '0px');
    el.style.setProperty('--glow-o', '0');
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: 'perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(var(--tz, 0px))',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)'
      }}
      className={`relative transform-gpu will-change-transform ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl z-10 transition-opacity duration-200"
        style={{
          opacity: 'var(--glow-o, 0)',
          background: 'radial-gradient(circle 220px at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.28), transparent 70%)'
        }}
      />
      {children}
    </div>
  );
}

export default function HomeView() {
  const { events, fests, organizations, categories, bookings, certificates, navigateTo } = useApp();
  const [heroSearch, setHeroSearch] = useState('');
  const [timelineActive, setTimelineActive] = useState(false);

  const rootRef = useRef(null);
  const progressRef = useRef(null);
  const timelineRef = useRef(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    let scrollRaf = null;
    let mouseRaf = null;

    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(1, y / maxScroll);
        el.style.setProperty('--scroll', `${y.toFixed(1)}px`);
        el.style.setProperty('--scroll-n', `${y.toFixed(1)}`);
        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
        }
        scrollRaf = null;
      });
    };

    const onMouse = (e) => {
      if (mouseRaf) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      mouseRaf = requestAnimationFrame(() => {
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        const nx = (clientX / w - 0.5) * 2;
        const ny = (clientY / h - 0.5) * 2;
        el.style.setProperty('--mx', nx.toFixed(3));
        el.style.setProperty('--my', ny.toFixed(3));
        el.style.setProperty('--px', `${((clientX / w) * 100).toFixed(1)}%`);
        el.style.setProperty('--py', `${((clientY / h) * 100).toFixed(1)}%`);
        mouseRaf = null;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouse, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouse);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      if (mouseRaf) cancelAnimationFrame(mouseRaf);
    };
  }, []);

  useEffect(() => {
    const tl = timelineRef.current;
    if (!tl) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimelineActive(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(tl);
    return () => obs.disconnect();
  }, []);

  const approvedOrganizations = organizations.filter((org) => org.status === 'approved');
  const publicEvents = events.filter(
    (e) => e.visibility !== 'private' && e.visibility !== 'unlisted' && e.status !== 'draft'
  );
  const featuredEvents = publicEvents.filter((e) => e.isFeatured).slice(0, 6);
  const displayFeatured = featuredEvents.length > 0 ? featuredEvents : publicEvents.slice(0, 3);
  const totalRegistrations = events.reduce((acc, e) => acc + (e.currentParticipants || 0), 0);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigateTo('explore', heroSearch.trim());
  };

  return (
    <div ref={rootRef} className="space-y-28 pb-24 overflow-x-clip relative">
      <style>{`
        @keyframes marqueeFlow {
          0% { transform: translate3d(0%, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes marqueeReverse {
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
        @keyframes blobMorph {
          0%, 100% { border-radius: 42% 58% 65% 35% / 45% 38% 62% 55%; transform: translate3d(0, 0, 0) scale(1); }
          33% { border-radius: 62% 38% 42% 58% / 55% 60% 40% 45%; transform: translate3d(14px, -16px, 0) scale(1.04); }
          66% { border-radius: 36% 64% 55% 45% / 38% 52% 48% 62%; transform: translate3d(-12px, 10px, 0) scale(0.97); }
        }
        @keyframes floatY {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -10px, 0); }
        }
        @keyframes floatOrbit {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.55; }
          50% { transform: translate3d(10px, -18px, 0) scale(1.18); opacity: 0.95; }
        }
        @keyframes heroSlideUp {
          0% { opacity: 0; transform: translate3d(0, 24px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes underlineDraw {
          0% { transform: scaleX(0); opacity: 0; }
          100% { transform: scaleX(1); opacity: 1; }
        }
        @keyframes barGrow {
          0% { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
        .animate-marquee { animation: marqueeFlow 28s linear infinite; }
        .animate-marquee-reverse { animation: marqueeReverse 32s linear infinite; }
        .marquee-group:hover .animate-marquee,
        .marquee-group:hover .animate-marquee-reverse { animation-play-state: paused; }
        .animate-spin-slow { animation: spinSlow 46s linear infinite; }
        .animate-spin-reverse { animation: spinReverse 34s linear infinite; }
        .animate-gradient-text { background-size: 220% auto; animation: gradientShift 6s ease infinite; }
        .animate-blob-morph { animation: blobMorph 14s ease-in-out infinite; }
        .animate-float-y { animation: floatY 5.5s ease-in-out infinite; }
        .animate-float-orbit { animation: floatOrbit 6.5s ease-in-out infinite; }
        .animate-underline-draw { transform-origin: left; animation: underlineDraw 900ms cubic-bezier(0.22, 1, 0.36, 1) 420ms both; }
        .animate-bar-grow { transform-origin: left; animation: barGrow 1s cubic-bezier(0.22, 1, 0.36, 1) 250ms both; }
        .hero-stagger-0 { animation: heroSlideUp 600ms cubic-bezier(0.22, 1, 0.36, 1) 20ms both; }
        .hero-stagger-1 { animation: heroSlideUp 680ms cubic-bezier(0.22, 1, 0.36, 1) 90ms both; }
        .hero-stagger-2 { animation: heroSlideUp 700ms cubic-bezier(0.22, 1, 0.36, 1) 180ms both; }
        .hero-stagger-3 { animation: heroSlideUp 700ms cubic-bezier(0.22, 1, 0.36, 1) 270ms both; }
        .hero-stagger-4 { animation: heroSlideUp 700ms cubic-bezier(0.22, 1, 0.36, 1) 360ms both; }

        /* Section-specific hover animations */
        .bento-sheen {
          position: relative;
          overflow: hidden;
        }
        .bento-sheen::before {
          content: '';
          position: absolute;
          top: 0;
          left: -75%;
          width: 50%;
          height: 100%;
          background: linear-gradient(120deg, transparent, rgba(255, 255, 255, 0.12), transparent);
          transform: skewX(-20deg);
          transition: left 750ms cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .bento-sheen:hover::before {
          left: 135%;
        }

        @keyframes pulseHalo {
          0%, 100% { box-shadow: 0 0 0 0 rgba(124, 43, 63, 0.18); }
          50% { box-shadow: 0 0 0 8px rgba(124, 43, 63, 0); }
        }
        .format-card:hover .format-icon {
          animation: pulseHalo 1.6s ease-out infinite;
        }
      `}</style>

      {/* Top Scroll Progress Bar (GPU ScaleX) */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-transparent">
        <div
          ref={progressRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[#7C2B3F] via-rose-500 to-indigo-600 will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* 1. PARALLAX & 3D ILLUSION HERO (Extra top breathing room) */}
      <section className="relative overflow-hidden pt-20 pb-24 sm:pt-28 md:pt-32 md:pb-36">
        {/* Interactive Mouse Spotlight */}
        <div
          className="absolute inset-0 -z-30 pointer-events-none"
          style={{
            background: 'radial-gradient(620px circle at var(--px, 50%) var(--py, 35%), rgba(124,43,63,0.085), transparent 65%)'
          }}
        />

        {/* Layer 1: Perspective Horizon Grid (GPU CSS-Var Parallax) */}
        <div
          className="absolute inset-0 -z-30 pointer-events-none opacity-45 will-change-transform"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(124,43,63,0.075) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,43,63,0.075) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            transform: 'perspective(900px) rotateX(55deg) translate3d(calc(var(--mx, 0) * -14px), calc(-60px + var(--scroll-n, 0) * 0.14px), 0) scale(1.38)',
            transformOrigin: 'center top',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.92), transparent 85%)'
          }}
        />

        {/* Layer 2: Optical Illusion Concentric Moire Rings */}
        <div
          className="absolute -top-32 right-[-120px] w-[720px] h-[720px] -z-20 pointer-events-none opacity-35 will-change-transform"
          style={{
            transform: 'translate3d(calc(var(--mx, 0) * 24px), calc(var(--my, 0) * 18px + var(--scroll-n, 0) * 0.18px), 0)'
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
          className="absolute top-12 left-[-180px] w-[540px] h-[540px] -z-20 pointer-events-none opacity-30 will-change-transform"
          style={{
            transform: 'translate3d(calc(var(--mx, 0) * -20px), calc(var(--my, 0) * -14px + var(--scroll-n, 0) * 0.1px), 0)'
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

        {/* Layer 3: Morphing Optical Glass Blobs + Floating Particles */}
        <div
          className="absolute -top-24 right-0 w-[620px] h-[620px] bg-gradient-to-bl from-[#F7EBEF] via-indigo-100/55 to-transparent blur-3xl -z-10 opacity-85 pointer-events-none animate-blob-morph"
        />
        <div
          className="absolute bottom-0 -left-24 w-[480px] h-[480px] bg-gradient-to-tr from-rose-100/60 via-amber-50/50 to-transparent blur-3xl -z-10 pointer-events-none animate-blob-morph"
          style={{ animationDelay: '-5s' }}
        />

        {/* Lightweight Floating Geometric Sparkle Particles */}
        <span className="hidden md:block absolute top-44 left-[48%] w-2 h-2 rounded-full bg-indigo-500/30 animate-float-orbit pointer-events-none" style={{ animationDelay: '-2.2s' }} />
        <span className="hidden md:block absolute bottom-36 right-[14%] w-3 h-3 rounded-full bg-amber-500/25 animate-float-orbit pointer-events-none" style={{ animationDelay: '-4.1s' }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Hero Content */}
            <div
              className="lg:col-span-7 space-y-7 text-center lg:text-left will-change-transform"
              style={{ transform: 'translate3d(0, calc(min(var(--scroll-n, 0) * 0.05, 24) * 1px), 0)' }}
            >
              <h1 className="hero-stagger-1 text-4xl sm:text-6xl lg:text-[70px] font-black text-[#1E2226] tracking-tight font-display leading-[1.03]">
                Every Event. <br />
                <span className="relative inline-block">
                  <span className="bg-gradient-to-r from-[#7C2B3F] via-rose-500 to-indigo-600 bg-clip-text text-transparent animate-gradient-text">
                    One Stage.
                  </span>
                  <span className="absolute left-0 right-0 -bottom-1.5 h-1.5 rounded-full bg-gradient-to-r from-[#7C2B3F]/75 via-rose-400/75 to-indigo-500/75 animate-underline-draw" />
                </span>
              </h1>

              <p className="hero-stagger-2 text-base sm:text-lg text-stone-600 max-w-xl mx-auto lg:mx-0 leading-relaxed pt-1">
                Discover college fests, hackathons, workshops, and cultural nights. Book guest passes in seconds, check in at the gate with QR codes, and receive verified PDF certificates straight to your inbox.
              </p>

              {/* Inline Hero Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="hero-stagger-3 max-w-xl mx-auto lg:mx-0 bg-white/95 backdrop-blur-md p-2 rounded-2xl border border-stone-200/90 shadow-xl shadow-stone-200/60 flex items-center gap-2 transition-all duration-300 focus-within:border-[#7C2B3F] focus-within:ring-4 focus-within:ring-[#7C2B3F]/10 hover:shadow-2xl"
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
                  className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md transition-all duration-300 cursor-pointer shrink-0 active:scale-95 btn-shine"
                >
                  Find Events
                </button>
              </form>

              <div className="hero-stagger-4 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  onClick={() => navigateTo('explore')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer group hover:-translate-y-1 active:scale-95 btn-shine"
                >
                  <Compass className="w-4 h-4 group-hover:rotate-45 transition-transform duration-300" />
                  <span>Explore All Events</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-300" />
                </button>
                <button
                  onClick={() => navigateTo('register-org')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white/90 backdrop-blur-md hover:bg-white text-stone-800 font-bold text-xs border border-stone-200 shadow-sm transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 hover:-translate-y-1 hover:shadow-md active:scale-95 group"
                >
                  <Building2 className="w-4 h-4 text-[#7C2B3F] group-hover:scale-110 transition-transform" />
                  <span>Host an Event</span>
                </button>
              </div>

              <div className="hero-stagger-4 pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-5 text-xs text-stone-500 font-medium">
                <span className="flex items-center gap-1.5 hover:text-stone-800 transition-colors">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> No-login guest passes
                </span>
                <span className="flex items-center gap-1.5 hover:text-stone-800 transition-colors">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" /> QR-verified certificates
                </span>
                <span className="flex items-center gap-1.5 hover:text-stone-800 transition-colors">
                  <Zap className="w-4 h-4 text-rose-600" /> Instant PDF mail delivery
                </span>
              </div>
            </div>

            {/* Right Interactive 3D Glass Logo Centerpiece with Float + Mouse Parallax */}
            <div
              className="lg:col-span-5 relative animate-float-y will-change-transform"
              style={{
                transform: 'perspective(1200px) rotateY(calc(var(--mx, 0) * 5deg)) rotateX(calc(var(--my, 0) * -4deg)) translate3d(0, calc(var(--scroll-n, 0) * -0.05px), 0)'
              }}
            >
              <GlassLogo3D />
            </div>
          </div>

          {/* Live Platform Counters (Zoom-Pop Entrance + Progress Sweep) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-20 pt-10 border-t border-stone-200/70">
            {[
              { val: publicEvents.length, label: 'Live Campus Events', color: 'text-[#7C2B3F]', bar: 'from-[#7C2B3F] to-rose-400' },
              { val: approvedOrganizations.length, label: 'Colleges & Chapters', color: 'text-indigo-600', bar: 'from-indigo-600 to-sky-400' },
              { val: totalRegistrations + bookings.length, label: 'Confirmed Passes', color: 'text-emerald-600', bar: 'from-emerald-600 to-teal-400' },
              { val: certificates.length, label: 'Issued Certificates', color: 'text-amber-600', bar: 'from-amber-500 to-orange-400' }
            ].map((stat, i) => (
              <Reveal key={i} delay={i * 80} direction="zoom">
                <div className="p-5 rounded-3xl bg-white/90 backdrop-blur-md border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 group overflow-hidden">
                  <span className={`text-3xl font-black ${stat.color} font-display block`}>
                    <AnimatedNumber value={stat.val} />
                  </span>
                  <span className="text-xs text-stone-500 font-semibold mt-1 block">{stat.label}</span>
                  <div className="mt-3 h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                    <div className={`h-full w-2/3 rounded-full bg-gradient-to-r ${stat.bar} animate-bar-grow group-hover:w-full transition-[width] duration-500`} />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Interactive Category Strip */}
          <Reveal delay={160} className="mt-10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Browse by Category:</span>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => navigateTo('explore', `cat:${cat.slug}`)}
                  className="px-4 py-2 rounded-full bg-white/90 backdrop-blur-sm border border-stone-200 hover:border-[#7C2B3F] hover:text-[#7C2B3F] hover:shadow-md text-xs font-bold text-stone-700 shadow-sm transition-all duration-300 cursor-pointer flex items-center gap-2 hover:-translate-y-0.5 active:scale-95 group"
                >
                  <span>{cat.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-100 group-hover:bg-[#F7EBEF] group-hover:text-[#7C2B3F] text-stone-500 transition-colors">
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* DUAL KINETIC MARQUEE RIBBONS (Pause on Hover) */}
      <div className="relative -mt-12 space-y-2 marquee-group">
        <div className="overflow-hidden py-4 bg-[#18181B] text-white border-y border-stone-800 -rotate-1 scale-[1.02] shadow-xl">
          <div className="flex whitespace-nowrap animate-marquee gap-10 text-xs font-extrabold uppercase tracking-[0.22em] text-stone-300 will-change-transform">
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

        <div className="overflow-hidden py-2.5 bg-gradient-to-r from-[#7C2B3F] via-rose-700 to-indigo-700 text-white/90 -rotate-1 scale-[1.02] shadow-md">
          <div className="flex whitespace-nowrap animate-marquee-reverse gap-10 text-[11px] font-bold uppercase tracking-[0.2em] will-change-transform">
            {[...Array(2)].map((_, idx) => (
              <div key={idx} className="flex items-center gap-10 shrink-0">
                <span>INSTANT GUEST PASSES</span>
                <span>&bull;</span>
                <span>ORG-ISOLATED WORKSPACES</span>
                <span>&bull;</span>
                <span>CONGRATULATORY WINNER EMAILS</span>
                <span>&bull;</span>
                <span>TAMPER-PROOF QR CREDENTIALS</span>
                <span>&bull;</span>
                <span>ZERO-FRICTION CHECKOUT</span>
                <span>&bull;</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. EVENT FORMATS SHOWCASE (STAGGERED REVEAL + 3D TILT + ICON MICRO-ANIMATIONS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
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
              desc: 'First, Second, and Third Prize PDF certificates emailed straight to winners.'
            }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={idx} delay={idx * 95} direction="flip">
                <div
                  onClick={() => navigateTo('explore', item.slug)}
                  className={`format-card p-6 rounded-3xl border ${item.bg} hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer space-y-3 h-full group`}
                >
                  <div className={`format-icon w-11 h-11 rounded-2xl ${item.iconBg} text-white flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-stone-900 font-display group-hover:text-[#7C2B3F] transition-colors">{item.title}</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 3. FESTS & FESTIVALS SHOWCASE (FEST -> EVENTS PATH) */}
      {(fests || []).length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col md:flex-row items-start md:items-end justify-between mb-10 gap-4">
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
                <Reveal key={fest.id} delay={idx * 100}>
                  <TiltCard className="bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-2xl transition-shadow duration-300 overflow-hidden flex flex-col h-full">
                    <div
                      onClick={() => navigateTo('explore', `fest:${fest.id}`)}
                      className="relative h-44 overflow-hidden bg-stone-900 cursor-pointer group"
                    >
                      <img
                        src={fest.banner || festEvents[0]?.banner || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80'}
                        alt={fest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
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
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. FEATURED EVENTS SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col md:flex-row items-start md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7C2B3F] mb-1">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>Upcoming Highlights</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
              Featured Campus Events
            </h2>
          </div>
          <button
            onClick={() => navigateTo('explore')}
            className="text-xs font-bold text-[#7C2B3F] hover:text-[#5B1C2E] flex items-center gap-1.5 cursor-pointer bg-white px-4 py-2.5 rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 group"
          >
            <span>View Full Directory</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {displayFeatured.map((event, idx) => (
            <Reveal key={event.id} delay={idx * 100} direction="perspective">
              <TiltCard
                onClick={() => navigateTo('event', event.id.toString())}
                className="bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-2xl hover:shadow-stone-300/60 transition-shadow duration-300 overflow-hidden flex flex-col group cursor-pointer h-full"
              >
                <div className="relative h-52 overflow-hidden bg-stone-900">
                  <img
                    src={resolveBannerUrl(event.banner, event.categorySlug || event.category)}
                    alt={event.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getFallbackBannerUrl(event.categorySlug || event.category);
                    }}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out opacity-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

                  <div className="absolute top-3.5 left-3.5 flex gap-2">
                    <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-bold text-stone-800 shadow-sm">
                      {event.category}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-sm ${
                        event.eventType === 'free' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {event.eventType === 'free' ? 'Free Entry' : `Rs. ${event.ticketPrice}`}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {Math.max(0, event.maxParticipants - event.currentParticipants)} spots left
                    </span>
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
                    <span className="text-xs font-bold text-[#7C2B3F] flex items-center gap-1 group-hover:translate-x-1.5 transition-transform duration-300">
                      <span>Get Pass</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4. PARALLAX DARK DEPTH BENTO */}
      <section className="relative overflow-hidden bg-[#141417] text-white py-24 border-y border-stone-800">
        {/* Ambient Moving Glow Orbs */}
        <div className="absolute -top-20 left-1/4 w-96 h-96 rounded-full bg-[#7C2B3F]/25 blur-3xl pointer-events-none animate-blob-morph" />
        <div className="absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none animate-blob-morph" style={{ animationDelay: '-6s' }} />

        <div
          className="absolute inset-0 opacity-20 pointer-events-none will-change-transform"
          style={{
            backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 22px)',
            transform: 'translate3d(0, calc((var(--scroll-n, 0) - 1200) * 0.06px), 0)'
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 block mb-1">
              Built For Organizers &amp; Attendees
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white font-display">
              Everything Your Campus Needs
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Reveal delay={60} direction="left" className="md:col-span-2">
              <div className="bento-sheen rounded-3xl p-8 text-white shadow-2xl flex flex-col justify-between space-y-6 event-gradient-vibrant border border-white/15 hover:border-white/30 hover:-translate-y-1 transition-all duration-300 h-full group">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-md group-hover:scale-110 transition-transform">
                    <MailCheck className="w-6 h-6 text-white" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md">
                    Fast Guest Checkout &amp; Mail
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold font-display mb-2">
                    Instant QR Passes &amp; Direct PDF Certificate Mailing
                  </h3>
                  <p className="text-white/85 text-xs sm:text-sm leading-relaxed max-w-xl">
                    Attendees register in seconds without creating extra passwords. Winners receive congratulatory emails with their official PDF certificates attached automatically.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 transition-colors">1. Quick Registration</span>
                  <span className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 transition-colors">2. Instant QR Pass</span>
                  <span className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 transition-colors">3. Attached PDF Certificate Mail</span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={130} direction="right">
              <div className="bento-sheen bg-white/5 hover:bg-white/[0.09] hover:border-white/25 hover:-translate-y-1 transition-all duration-300 backdrop-blur-xl rounded-3xl border border-white/10 p-7 flex flex-col justify-between space-y-4 h-full group">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center group-hover:scale-110 transition-transform">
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
                  className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1 cursor-pointer group-hover:translate-x-1 transition-transform"
                >
                  <span>Open Pass Scanner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </Reveal>

            <Reveal delay={170} direction="left">
              <div className="bento-sheen bg-white/5 hover:bg-white/[0.09] hover:border-white/25 hover:-translate-y-1 transition-all duration-300 backdrop-blur-xl rounded-3xl border border-white/10 p-7 flex flex-col justify-between space-y-4 h-full group">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-display mb-1.5">
                    Certificate Studio &amp; Approval
                  </h3>
                  <p className="text-stone-400 text-xs leading-relaxed">
                    Coordinators submit winners, organization admins review and approve, and verified PDF certificates are generated, emailed, and QR-verifiable.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('verify-cert')}
                  className="text-xs font-bold text-amber-300 hover:text-white flex items-center gap-1 cursor-pointer group-hover:translate-x-1 transition-transform"
                >
                  <span>Verify a Certificate</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </Reveal>

            <Reveal delay={220} direction="right" className="md:col-span-2">
              <div className="bento-sheen bg-white/5 hover:bg-white/[0.09] hover:border-white/25 hover:-translate-y-1 transition-all duration-300 backdrop-blur-xl rounded-3xl border border-white/10 p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 h-full">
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
                  <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-bold text-emerald-200 flex items-center gap-2 hover:bg-emerald-500/25 transition-colors">
                    <CreditCard className="w-4 h-4" />
                    <span>Card &amp; UPI Checkout</span>
                  </div>
                  <div className="px-4 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-xs font-bold text-rose-200 flex items-center gap-2 hover:bg-rose-500/25 transition-colors">
                    <Building2 className="w-4 h-4" />
                    <span>Dedicated Org Dashboards</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. HOW EVENTRA WORKS (ANIMATED PROGRESS TIMELINE) */}
      <section ref={timelineRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7C2B3F] block mb-1">
            Step by Step
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
            How Eventra Works
          </h2>
        </Reveal>

        <div className="relative">
          {/* Animated Connecting Progress Line on Desktop */}
          <div className="hidden md:block absolute top-11 left-10 right-10 h-0.5 bg-stone-200/80 overflow-hidden rounded-full">
            <div
              className="h-full w-full origin-left bg-gradient-to-r from-indigo-500 via-[#7C2B3F] to-amber-500 transition-transform duration-1000 ease-out"
              style={{ transform: timelineActive ? 'scaleX(1)' : 'scaleX(0)' }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative z-10">
            {[
              { num: '01', role: 'Org Admin', color: 'bg-indigo-100 text-indigo-700', title: 'Register Org', desc: 'Colleges and clubs apply and receive workspace approval' },
              { num: '02', role: 'Org Admin', color: 'bg-rose-100 text-rose-700', title: 'Publish Event', desc: 'Set schedules, capacity, visibility, and free or paid tickets' },
              { num: '03', role: 'Participant', color: 'bg-emerald-100 text-emerald-700', title: 'Book Pass', desc: 'Register in seconds and download your QR entry pass' },
              { num: '04', role: 'Coordinator', color: 'bg-sky-100 text-sky-700', title: 'Gate Check-in', desc: 'Scan attendee QR codes at the venue and export attendance' },
              { num: '05', role: 'Org + Coord', color: 'bg-amber-100 text-amber-700', title: 'Mail PDF Certs', desc: 'Approve winners and dispatch congratulatory emails with PDF attached' }
            ].map((step, idx) => (
              <Reveal key={idx} delay={idx * 105} direction="drop">
                <div
                  className={`bg-white rounded-3xl p-6 border border-stone-200/80 text-left shadow-sm hover:shadow-xl hover:border-[#7C2B3F]/40 hover:-translate-y-1.5 transition-all duration-300 h-full group ${
                    idx % 2 === 1 ? 'md:translate-y-4' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-[#7C2B3F] font-mono bg-[#F7EBEF] group-hover:bg-[#7C2B3F] group-hover:text-white group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 w-8 h-8 rounded-xl flex items-center justify-center">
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
        </div>
      </section>

      {/* 6. REGISTERED ORGANIZATIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7C2B3F] block mb-1">
            Colleges &amp; Chapters
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
            Registered Organizations
          </h2>
        </Reveal>

        {approvedOrganizations.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-stone-200/80 text-center text-sm text-stone-500">
            No approved organizations are currently listed.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {approvedOrganizations.map((org, idx) => (
              <Reveal key={org.id} delay={idx * 100} direction="blur">
                <div className="relative overflow-hidden bg-white p-7 rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full group">
                  <span className="absolute left-0 top-6 bottom-6 w-1 rounded-r-full bg-[#7C2B3F] scale-y-0 group-hover:scale-y-100 transition-transform duration-300 origin-center" />
                  <div>
                    <div className="flex items-center gap-3.5 mb-4">
                      <div className="w-13 h-13 rounded-2xl bg-white border border-stone-200 shadow-md p-1.5 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                        <img src={org.logo} alt={org.name} className="w-full h-full object-contain rounded-xl" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-stone-900 font-display group-hover:text-[#7C2B3F] transition-colors">{org.name}</h4>
                        <span className="text-xs text-stone-500">{org.institutionName}</span>
                      </div>
                    </div>
                    <p className="text-stone-600 text-xs leading-relaxed mb-4">{org.description}</p>
                  </div>
                  <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs">
                    <span className="px-3 py-1 rounded-full font-bold text-[10px] uppercase tracking-wider inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                      Verified Host
                    </span>
                    <span className="text-stone-400 text-[11px] font-semibold capitalize">{org.orgType}</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 7. CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal direction="scale">
          <div className="rounded-3xl p-8 sm:p-14 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl event-gradient-vibrant relative overflow-hidden">
            {/* Animated Decorative Rings */}
            <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full border border-white/15 animate-spin-slow pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-white/10 blur-2xl animate-blob-morph pointer-events-none" />

            <div className="space-y-2 text-center md:text-left relative z-10">
              <h2 className="text-2xl sm:text-4xl font-extrabold font-display">
                Ready to Host Your Next Campus Event?
              </h2>
              <p className="text-white/85 text-xs sm:text-sm max-w-xl">
                Register your college council, student chapter, or club to manage fests, ticketing, QR gate check-ins, and automated PDF certificate mailing in one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
              <button
                onClick={() => navigateTo('register-org')}
                className="px-6 py-3.5 rounded-2xl bg-white text-[#7C2B3F] font-bold text-xs shadow-lg hover:bg-stone-100 cursor-pointer transition-all hover:-translate-y-1 active:scale-95 btn-shine"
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
