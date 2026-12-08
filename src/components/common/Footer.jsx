import React from 'react';
import { useApp } from '../../context/AppContext';
import { Shield, Sparkles, Building2, CheckCircle2, QrCode, Award } from 'lucide-react';

export default function Footer() {
  const { navigateTo } = useApp();

  return (
    <footer className="mt-auto bg-white border-t border-stone-200/80 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          
          {/* Brand & Purpose */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#7C2B3F] text-white p-1 overflow-hidden flex items-center justify-center">
                <img 
                  src="/images/eventra-logo.png" 
                  alt="EVENTRA" 
                  className="w-full h-full object-contain rounded-lg"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              </div>
              <span className="text-2xl font-black tracking-tight text-[#7C2B3F] font-serif">
                EVENTRA
              </span>
            </div>
            <p className="text-stone-500 text-xs leading-relaxed">
              Unified multi-organization platform for colleges, clubs, and academic institutions to host events, manage tickets, verify attendance, and distribute automated tamper-proof certificates.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-600">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Multi-Tenant Enterprise Security</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-4">
              Explore Platform
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-600">
              <li>
                <button onClick={() => navigateTo('home')} className="hover:text-[#7C2B3F] transition-colors cursor-pointer">
                  Platform Home
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('explore')} className="hover:text-[#7C2B3F] transition-colors cursor-pointer">
                  All Events & Passes
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('organizations')} className="hover:text-[#7C2B3F] transition-colors cursor-pointer">
                  Registered Organizations
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('verify-pass')} className="hover:text-[#7C2B3F] transition-colors cursor-pointer">
                  Verify Digital Pass
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('verify-cert')} className="hover:text-[#7C2B3F] transition-colors cursor-pointer">
                  Verify Certificate
                </button>
              </li>
            </ul>
          </div>

          {/* Capabilities */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-4">
              Core Capabilities
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-600">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Guest Attendee Booking (No Login)</span>
              </li>
              <li className="flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Instant QR Digital Passes</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Audited Winner Certificate Distribution</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#7C2B3F] shrink-0" />
                <span>Multi-Org Data Isolation</span>
              </li>
            </ul>
          </div>

          {/* Management & Reset */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-4">
              Staff Portals
            </h4>
            <div className="space-y-2">
              <button
                onClick={() => navigateTo('login')}
                className="w-full text-left p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 transition-colors text-xs font-semibold text-stone-800 cursor-pointer flex items-center justify-between"
              >
                <span>Management Sign In</span>
                <span className="text-[#7C2B3F] font-bold">Portal &rarr;</span>
              </button>

              <button
                onClick={() => navigateTo('register-org')}
                className="w-full text-left p-2.5 rounded-xl border border-stone-200 hover:border-[#7C2B3F] text-stone-600 hover:text-[#7C2B3F] transition-colors text-xs font-semibold cursor-pointer flex items-center justify-between"
              >
                <span>Register Organization</span>
                <span>Apply &rarr;</span>
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-stone-100 flex flex-col md:flex-row items-center justify-between text-xs text-stone-400 gap-4">
          <div>
            &copy; {new Date().getFullYear()} EVENTRA Platform. Multi-organization event management, ticketing &amp; certification.
          </div>
          <div className="flex items-center gap-6">
            <span className="hover:text-stone-600 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-stone-600 cursor-pointer">Terms of Service</span>
            <span className="hover:text-stone-600 cursor-pointer">Audit & Compliance</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
