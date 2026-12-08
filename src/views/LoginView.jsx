import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Info,
  Search,
  UserCheck,
  Building2,
  ShieldCheck,
  KeyRound
} from 'lucide-react';

export default function LoginView() {
  const { login, changeOwnPassword, navigateTo } = useApp();
  const passwordInputRef = useRef(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dynamic Easy Login accounts from real database (no passwords, no dummy accounts!)
  const [easyAccounts, setEasyAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [accountSearch, setAccountSearch] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(null);

  // Mandatory first-login password change modal
  const [mustChangeModal, setMustChangeModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/easy-login-accounts', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setEasyAccounts(data.accounts || []);
          setLoadingAccounts(false);
        }
      })
      .catch(() => {
        if (active) setLoadingAccounts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectAccount = (acc) => {
    // Only prefills the identifier and focuses password — NEVER bypasses authentication!
    setIdentifier(acc.email);
    setPassword('');
    setSelectedAccountId(acc.id);
    setError('');
    setTimeout(() => passwordInputRef.current?.focus(), 50);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await login(identifier, password);
    setLoading(false);
    if (!res.success) {
      setError(res.message);
    } else if (res.mustChangePassword) {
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
    if (res.success) {
      setMustChangeModal(false);
    } else {
      setError(res.message);
    }
  };

  const formatRoleBadge = (role) => {
    switch (role) {
      case 'super_admin':
        return { label: 'Super Admin', cls: 'bg-amber-100 text-amber-900' };
      case 'org_admin':
        return { label: 'Org Admin', cls: 'bg-emerald-100 text-emerald-800' };
      case 'fest_coordinator':
        return { label: 'Fest Coordinator', cls: 'bg-purple-100 text-purple-800' };
      case 'coordinator':
        return { label: 'Event Coordinator', cls: 'bg-indigo-100 text-indigo-800' };
      case 'participant':
        return { label: 'Participant', cls: 'bg-sky-100 text-sky-800' };
      default:
        return { label: role, cls: 'bg-stone-100 text-stone-700' };
    }
  };

  const filteredAccounts = easyAccounts.filter((acc) => {
    const matchesRole = roleFilter === 'all' || acc.role === roleFilter;
    const q = accountSearch.toLowerCase();
    const matchesQuery =
      !q ||
      acc.name.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      (acc.organizationName && acc.organizationName.toLowerCase().includes(q));
    return matchesRole && matchesQuery;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Standard Password-Authenticated Sign-In Form */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-xl shadow-stone-200/50 border border-stone-200/80 p-6 sm:p-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#7C2B3F] text-white shadow-md shadow-[#7C2B3F]/20 mb-3 overflow-hidden p-1">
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
              Account Sign In
            </h2>
            <p className="text-stone-500 text-xs sm:text-sm mt-1">
              Enter your email or username and password to access your workspace
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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
              className="w-full py-3.5 px-4 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-sm shadow-lg shadow-[#7C2B3F]/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-stone-100">
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 text-stone-600 text-xs flex items-start gap-3">
              <div className="w-7 h-7 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Info className="w-4 h-4" />
              </div>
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

        {/* Right: Dynamic Authorized Easy Login Shortcut (No passwords exposed, no auto-login!) */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-sm border border-stone-200/80 p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7C2B3F] mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Easy Login Shortcut</span>
              </div>
              <h3 className="text-lg font-extrabold text-stone-900 font-display">
                Select an Active Account
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Prefills your email identifier. Password authentication is always required.
              </p>
            </div>
          </div>

          {/* Search & Role Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-stone-400" />
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Search by name, email, or organization..."
                className="w-full pl-9 pr-4 py-2 bg-stone-50 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7C2B3F]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All Roles' },
                { id: 'super_admin', label: 'Super Admin' },
                { id: 'org_admin', label: 'Org Admin' },
                { id: 'fest_coordinator', label: 'Fest Coord' },
                { id: 'coordinator', label: 'Coordinator' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRoleFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    roleFilter === f.id
                      ? 'bg-[#7C2B3F] text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accounts List */}
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {loadingAccounts ? (
              <div className="py-10 text-center text-xs text-stone-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading active accounts...
              </div>
            ) : filteredAccounts.length > 0 ? (
              filteredAccounts.map((acc) => {
                const badge = formatRoleBadge(acc.role);
                const selected = selectedAccountId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleSelectAccount(acc)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      selected
                        ? 'border-[#7C2B3F] bg-[#F7EBEF]/60 ring-2 ring-[#7C2B3F]/15'
                        : 'border-stone-200/80 bg-stone-50/70 hover:bg-stone-100/80'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-stone-900">{acc.name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <span className="text-[11px] text-stone-500 font-mono block truncate">{acc.email}</span>
                      {(acc.organizationName || acc.assignedFests?.length > 0 || acc.assignedEvents?.length > 0) && (
                        <div className="text-[10px] text-stone-500 flex flex-wrap gap-2 pt-0.5">
                          {acc.organizationName && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-stone-400" /> {acc.organizationName}
                            </span>
                          )}
                          {acc.assignedFests?.length > 0 && (
                            <span className="text-purple-700 font-semibold">
                              Fest: {acc.assignedFests.join(', ')}
                            </span>
                          )}
                          {acc.assignedEvents?.length > 0 && (
                            <span className="text-indigo-700 font-semibold">
                              Events: {acc.assignedEvents.slice(0, 2).join(', ')}
                              {acc.assignedEvents.length > 2 ? ` +${acc.assignedEvents.length - 2}` : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <span className="text-[11px] font-bold text-[#7C2B3F] shrink-0">
                      {selected ? 'Selected' : 'Select →'}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-stone-400">
                No active accounts match your filter.
              </div>
            )}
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
