import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Compass,
  Building,
  ShieldCheck,
  LogIn,
  LogOut,
  Layers,
  Award,
  Menu,
  X,
  Sparkles,
  ChevronDown
} from 'lucide-react';

export default function Navbar() {
  const { currentUser, route, navigateTo, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let raf = null;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const isScrolled = (window.scrollY || 0) > 24;
        setScrolled((prev) => (prev !== isScrolled ? isScrolled : prev));
        raf = null;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const isActive = (view) => route.view === view;

  const getDashboardRoute = (role) => {
    if (role === 'super_admin') return 'admin-dashboard';
    if (role === 'org_admin') return 'org-dashboard';
    if (role === 'coordinator' || role === 'fest_coordinator') return 'coordinator-dashboard';
    if (role === 'participant') return 'my-certificates';
    return 'home';
  };

  const formatRoleLabel = (role) => {
    if (role === 'super_admin') return 'Super Admin';
    if (role === 'org_admin') return 'Org Admin';
    if (role === 'fest_coordinator') return 'Fest Coordinator';
    if (role === 'coordinator') return 'Coordinator';
    if (role === 'participant') return 'Participant Hub';
    return role;
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] print-hide ${
        scrolled ? 'pt-2.5 px-3 sm:px-6 lg:px-8' : 'pt-0 px-0'
      }`}
    >
      <div
        className={`mx-auto transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? 'max-w-6xl rounded-2xl navbar-glass-scrolled px-4 sm:px-5'
            : 'max-w-full navbar-glass px-4 sm:px-6 lg:px-8'
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            scrolled ? 'h-14 max-w-6xl' : 'h-20 max-w-7xl'
          }`}
        >
          {/* Brand Logo */}
          <div
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div
              className={`rounded-2xl bg-[#7C2B3F] text-white p-1 shadow-md shadow-[#7C2B3F]/20 group-hover:scale-105 transition-all duration-500 overflow-hidden flex items-center justify-center ${
                scrolled ? 'w-9 h-9 rounded-xl' : 'w-11 h-11'
              }`}
            >
              <img
                src="/images/eventra-logo.png"
                alt="EVENTRA"
                className="w-full h-full object-contain rounded-xl"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
            <div className="flex flex-col">
              <span
                className={`font-black tracking-tight text-[#7C2B3F] font-display leading-none transition-all duration-500 ${
                  scrolled ? 'text-xl' : 'text-2xl'
                }`}
              >
                EVENTRA
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-widest text-stone-400 transition-all duration-300 overflow-hidden ${
                  scrolled ? 'max-h-0 opacity-0 mt-0' : 'max-h-4 opacity-100 mt-0.5'
                }`}
              >
                Multi-Org Platform
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold">
            <button
              onClick={() => navigateTo('home')}
              className={`rounded-xl transition-all duration-300 cursor-pointer ${
                scrolled ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
              } ${
                isActive('home')
                  ? 'text-[#7C2B3F] bg-[#F7EBEF]/90 font-bold shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/70'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => navigateTo('explore')}
              className={`rounded-xl transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                scrolled ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
              } ${
                isActive('explore')
                  ? 'text-[#7C2B3F] bg-[#F7EBEF]/90 font-bold shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/70'
              }`}
            >
              <Compass className={scrolled ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
              <span>Explore Events</span>
            </button>
            <button
              onClick={() => navigateTo('organizations')}
              className={`rounded-xl transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                scrolled ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
              } ${
                isActive('organizations')
                  ? 'text-[#7C2B3F] bg-[#F7EBEF]/90 font-bold shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/70'
              }`}
            >
              <Building className={scrolled ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
              <span>Organizations</span>
            </button>
            <button
              onClick={() => navigateTo('verify-pass')}
              className={`rounded-xl transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                scrolled ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
              } ${
                isActive('verify-pass') || isActive('verify-cert')
                  ? 'text-[#7C2B3F] bg-[#F7EBEF]/90 font-bold shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/70'
              }`}
            >
              <ShieldCheck className={scrolled ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
              <span>Verify Pass / Cert</span>
            </button>
            {currentUser?.role === 'participant' && (
              <button
                onClick={() => navigateTo('my-certificates')}
                className={`rounded-xl transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                  scrolled ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
                } ${
                  isActive('my-certificates')
                    ? 'text-[#7C2B3F] bg-[#F7EBEF]/90 font-bold shadow-xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-white/70'
                }`}
              >
                <Award className={scrolled ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                <span>My Certificates</span>
              </button>
            )}
          </nav>

          {/* User Workspace & Role Status */}
          <div className="hidden md:flex items-center gap-2.5">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className={`flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/80 hover:bg-white transition-all text-xs font-semibold cursor-pointer ${
                      scrolled ? 'px-2.5 py-1' : 'px-3 py-1.5'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-stone-700">{formatRoleLabel(currentUser.role)}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                  </button>

                  {userDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-60 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-stone-200 py-2 z-50 animate-fade-in"
                      onMouseLeave={() => setUserDropdownOpen(false)}
                    >
                      <div className="px-4 py-2 border-b border-stone-100 text-xs">
                        <span className="text-stone-400 block font-bold uppercase tracking-wider text-[10px]">Signed in as</span>
                        <span className="font-bold text-stone-900 truncate block">{currentUser.name}</span>
                        <span className="text-stone-400 text-[11px] truncate block">{currentUser.email}</span>
                      </div>

                      <div className="p-1">
                        <button
                          onClick={() => {
                            logout();
                            setUserDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-rose-700 hover:bg-rose-50 flex items-center gap-2 font-semibold cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => navigateTo(getDashboardRoute(currentUser.role))}
                  className={`rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md shadow-[#7C2B3F]/20 flex items-center gap-1.5 transition-all cursor-pointer btn-shine ${
                    scrolled ? 'px-3.5 py-1.5' : 'px-4 py-2'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{currentUser.role === 'participant' ? 'My Certificates' : 'Open Dashboard'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigateTo('login')}
                  className={`rounded-xl border border-stone-200/80 bg-white/80 hover:bg-white text-stone-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    scrolled ? 'px-3 py-1.5' : 'px-4 py-2'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 text-stone-500" />
                  <span>Sign In</span>
                </button>
                <button
                  onClick={() => navigateTo('explore')}
                  className={`rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md shadow-[#7C2B3F]/20 flex items-center gap-1.5 transition-all cursor-pointer btn-shine ${
                    scrolled ? 'px-3.5 py-1.5' : 'px-4 py-2'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Get Passes</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-white/80 border border-stone-200/70 text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200/70 bg-white/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2 rounded-b-2xl animate-fade-in">
            <button
              onClick={() => {
                navigateTo('home');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Home
            </button>
            <button
              onClick={() => {
                navigateTo('explore');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50 flex items-center gap-2"
            >
              <Compass className="w-4 h-4" /> Explore Events
            </button>
            <button
              onClick={() => {
                navigateTo('organizations');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50 flex items-center gap-2"
            >
              <Building className="w-4 h-4" /> Organizations
            </button>
            <button
              onClick={() => {
                navigateTo('verify-pass');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" /> Verify Pass &amp; Certificates
            </button>

            <div className="pt-3 border-t border-stone-100">
              {currentUser ? (
                <div className="space-y-2">
                  <div className="text-xs text-stone-400 font-bold px-3">Signed in as {currentUser.name}</div>
                  <button
                    onClick={() => {
                      navigateTo(getDashboardRoute(currentUser.role));
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold text-center"
                  >
                    Open Dashboard
                  </button>
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2 px-3 rounded-xl border border-stone-200 text-rose-700 text-xs font-bold text-center"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    navigateTo('login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold text-center"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
