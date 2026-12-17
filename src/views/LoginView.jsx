import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Info,
  KeyRound
} from 'lucide-react';

export default function LoginView() {
  const { login, registerParticipant, changeOwnPassword, navigateTo } = useApp();
  const passwordInputRef = useRef(null);

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'participant-signup'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mandatory first-login password change modal
  const [mustChangeModal, setMustChangeModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    if (authMode === 'participant-signup') {
      const result = await registerParticipant({
        name: fullName.trim(),
        email: identifier.trim(),
        phone: phone.trim(),
        password
      });
      setLoading(false);
      if (!result.success) {
        setError(result.message || 'Unable to create participant account.');
      }
      return;
    }
    const result = await login(identifier.trim(), password);
    setLoading(false);
    if (!result.success) {
      setError(result.message || 'Invalid credentials');
      return;
    }
    if (result.user?.mustChangePassword) {
      setMustChangeModal(true);
    }
  };

  const handleFirstLoginPasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setChangingPass(true);
    const res = await changeOwnPassword(password, newPassword);
    setChangingPass(false);
    if (!res.ok) {
      setError(res.error || 'Unable to update password.');
      return;
    }
    setMustChangeModal(false);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 animate-fade-in">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-stone-200/80 p-8 sm:p-10">
        <div className="text-center mb-7">
          <div className="w-14 h-14 rounded-2xl bg-[#7C2B3F] text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-[#7C2B3F]/20 p-2">
            <img
              src="/images/eventra-logo.png"
              alt="EVENTRA"
              className="w-full h-full object-contain rounded-xl"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-stone-900 tracking-tight font-display">
            {authMode === 'participant-signup' ? 'Participant Account' : 'Account Sign In'}
          </h2>
          <p className="text-stone-500 text-xs sm:text-sm mt-1">
            {authMode === 'participant-signup'
              ? 'Track registrations, complete pending payments, and download achieved certificates'
              : 'Enter your email or username and password to access your workspace'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-2xl bg-stone-100 border border-stone-200 mb-5">
          <button
            type="button"
            onClick={() => { setAuthMode('login'); setError(''); }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              authMode === 'login' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setAuthMode('participant-signup'); setError(''); }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              authMode === 'participant-signup' ? 'bg-white text-[#7C2B3F] shadow-sm' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Participant Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {authMode === 'participant-signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-3 rounded-xl border border-stone-200 bg-stone-50 text-stone-900 focus:bg-white focus:border-[#7C2B3F] outline-none text-sm transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-3 rounded-xl border border-stone-200 bg-stone-50 text-stone-900 focus:bg-white focus:border-[#7C2B3F] outline-none text-sm transition-colors"
                />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Email Address or Username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@organization.edu"
                className="w-full pl-10 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
              <input
                ref={passwordInputRef}
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-sm shadow-lg shadow-[#7C2B3F]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Sign In</span>}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 p-4 rounded-2xl bg-stone-50 border border-stone-200/80 text-xs text-stone-600">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#7C2B3F] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-stone-800">Event Attendees</p>
              <p className="text-stone-500 leading-relaxed text-[11px]">
                Guest attendees can register directly on any event page without an account.
              </p>
              <div className="pt-1 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('explore')}
                  className="inline-flex items-center gap-1 font-bold text-[#7C2B3F] hover:underline cursor-pointer"
                >
                  Browse Events <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('register-org')}
                  className="inline-flex items-center gap-1 font-bold text-stone-700 hover:text-[#7C2B3F] hover:underline cursor-pointer"
                >
                  Register Organization <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mandatory First-Login Temporary Password Change Modal */}
      {mustChangeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-stone-900 font-display">
                  Change Temporary Password
                </h3>
                <p className="text-xs text-stone-500">
                  For your security, please set a personal password before continuing.
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleFirstLoginPasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F]"
                />
              </div>
              <button
                type="submit"
                disabled={changingPass}
                className="w-full py-3 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md cursor-pointer"
              >
                {changingPass ? 'Updating Password...' : 'Save Password & Enter Dashboard'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
