import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Building2,
  Users,
  Calendar,
  ShieldCheck,
  Search,
  BarChart3,
  Mail,
  Ban,
  CheckCircle2,
  LayoutDashboard,
  Sliders,
  ExternalLink,
  RefreshCw,
  Send,
  KeyRound,
  AlertTriangle
} from 'lucide-react';
import DashboardShell from '../../components/common/DashboardShell';

export default function SuperAdminDashboard() {
  const {
    currentUser,
    organizations,
    events,
    bookings,
    users,
    emailLogs,
    updateOrgStatus,
    toggleOrgFeature,
    toggleUserStatus,
    updateUserRole,
    updateEvent,
    navigateTo,
    authFetch,
    refreshFromDatabase,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState('analytics');
  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('all');

  const [smtpConfig, setSmtpConfig] = useState({
    configured: false,
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    username: 'anunaybrini301@gmail.com',
    fromEmail: 'anunaybrini301@gmail.com',
    fromName: 'EVENTRA'
  });
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpTestEmail, setSmtpTestEmail] = useState(currentUser?.email || 'anunaybrini301@gmail.com');
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [retryingId, setRetryingId] = useState(null);

  useEffect(() => {
    if (activeTab !== 'emails') return;
    authFetch('/api/admin/smtp')
      .then((r) => r.json())
      .then((data) => {
        if (data && !data.error) {
          setSmtpConfig((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});
  }, [activeTab, authFetch]);

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    setSmtpSaving(true);
    try {
      const res = await authFetch('/api/admin/smtp', {
        method: 'POST',
        body: JSON.stringify({
          host: smtpConfig.host,
          port: Number(smtpConfig.port),
          secure: Boolean(smtpConfig.secure),
          username: smtpConfig.username,
          password: smtpPassword,
          fromEmail: smtpConfig.fromEmail,
          fromName: smtpConfig.fromName
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSmtpConfig((prev) => ({ ...prev, configured: data.configured }));
        setSmtpPassword('');
        showToast(
          data.configured
            ? 'SMTP settings saved! Direct mailing is ready.'
            : 'SMTP settings saved, but App Password is still required to send emails.',
          data.configured ? 'success' : 'info'
        );
      } else {
        showToast(data.error || 'Failed to save SMTP settings.', 'error');
      }
    } catch {
      showToast('Failed to save SMTP settings.', 'error');
    } finally {
      setSmtpSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setSmtpTesting(true);
    try {
      const res = await authFetch('/api/admin/smtp/test', {
        method: 'POST',
        body: JSON.stringify({ to: smtpTestEmail })
      });
      const data = await res.json();
      await refreshFromDatabase();
      if (data.sent) {
        showToast(`Test email sent directly to ${smtpTestEmail}!`, 'success');
      } else {
        showToast(data.error || 'Test email could not be sent.', 'error');
      }
    } catch {
      showToast('Failed to run SMTP test.', 'error');
    } finally {
      setSmtpTesting(false);
    }
  };

  const handleRetryEmail = async (logId) => {
    setRetryingId(logId);
    try {
      const res = await authFetch(`/api/email-logs/${logId}/retry`, { method: 'POST' });
      const data = await res.json();
      await refreshFromDatabase();
      if (data.sent) {
        showToast('Email resent successfully!', 'success');
      } else {
        showToast(data.error || 'Retry failed.', 'error');
      }
    } catch {
      showToast('Retry request failed.', 'error');
    } finally {
      setRetryingId(null);
    }
  };

  const totalOrgs = organizations.length;
  const approvedOrgs = organizations.filter((o) => o.status === 'approved').length;
  const pendingOrgs = organizations.filter((o) => o.status === 'pending').length;
  const upcomingEvents = events.filter((e) => e.status === 'registration_open' || e.status === 'published').length;
  const totalRegistrations = events.reduce((acc, e) => acc + (e.currentParticipants || 0), 0);

  const filteredOrgs = organizations.filter(
    (o) =>
      o.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.institutionName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredEvents = events.filter((e) => {
    const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase()) || e.venue.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = eventFilter === 'all' || e.status === eventFilter;
    return matchesSearch && matchesStatus;
  });

  const navItems = [
    { id: 'analytics', label: 'System Analytics', icon: BarChart3 },
    { id: 'orgs', label: 'Organizations', icon: Building2, badge: pendingOrgs > 0 ? pendingOrgs : null },
    { id: 'users', label: 'Staff Users', icon: Users },
    { id: 'events', label: 'Event Monitoring', icon: Calendar },
    { id: 'emails', label: 'Direct Email Logs', icon: Mail }
  ];

  return (
    <DashboardShell
      roleLabel="Super Admin"
      roleColorClass="bg-amber-100 text-amber-900"
      title="Platform Governance"
      subtitle="Global controls, approvals & audit"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <>
          <div>
            <h1 className="text-lg font-extrabold text-stone-900 font-display">Super Admin Console</h1>
            <p className="text-xs text-stone-500">Platform governance &amp; analytics</p>
          </div>
          <button
            onClick={() => navigateTo('explore')}
            className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Browse Public Events &rarr;
          </button>
        </>
      }
    >
          {/* 6 KPI Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Total Organizations</span>
              <span className="text-3xl font-black text-stone-900 font-serif mt-1 block">{totalOrgs}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Active Organizations</span>
              <span className="text-3xl font-black text-emerald-700 font-serif mt-1 block">{approvedOrgs}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Total Events</span>
              <span className="text-3xl font-black text-stone-900 font-serif mt-1 block">{events.length}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Upcoming Events</span>
              <span className="text-3xl font-black text-[#7C2B3F] font-serif mt-1 block">{upcomingEvents}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Total Participants</span>
              <span className="text-3xl font-black text-stone-900 font-serif mt-1 block">{totalRegistrations}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Confirmed Passes</span>
              <span className="text-3xl font-black text-[#7C2B3F] font-serif mt-1 block">{bookings.length}</span>
            </div>
          </div>

          {/* TAB: System Analytics */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-stone-900">Registration Volume by Event</h3>
                <div className="space-y-3">
                  {events.map((evt) => {
                    const pct = Math.min(100, Math.round(((evt.currentParticipants || 0) / (evt.maxParticipants || 100)) * 100));
                    return (
                      <div key={evt.id} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span className="truncate pr-2 text-stone-800">{evt.name}</span>
                          <span className="text-[#7C2B3F] shrink-0">{evt.currentParticipants} / {evt.maxParticipants} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
                          <div className="bg-[#7C2B3F] h-full rounded-full transition-all" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-stone-900">Organization Distribution & Status</h3>
                <div className="space-y-3">
                  {organizations.map((org) => {
                    const orgEvtCount = events.filter((e) => e.organizationId === org.id).length;
                    return (
                      <div key={org.id} className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/70 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-stone-900 block">{org.name}</span>
                          <span className="text-stone-500 text-[11px]">{org.institutionName} &bull; {orgEvtCount} Events</span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                          org.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : org.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {org.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB: Organizations Management & Feature Access */}
          {activeTab === 'orgs' && (
            <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-stone-900">Organization Approvals & Access Control</h3>
                  <p className="text-xs text-stone-500">Approve/reject organizations and configure module permissions</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search organizations..."
                    className="w-full pl-9 pr-4 py-2 bg-stone-50 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7C2B3F]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                    <tr>
                      <th className="py-3 px-6">Organization</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Module Access</th>
                      <th className="py-3 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-medium">
                    {filteredOrgs.map((org) => (
                      <tr key={org.id} className="hover:bg-stone-50/70">
                        <td className="py-4 px-6">
                          <span className="font-bold text-stone-900 block text-sm">{org.name}</span>
                          <span className="text-stone-400 text-[11px] block">{org.institutionName} &bull; {org.email}</span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                            org.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : org.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {org.status}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {['paid_ticketing', 'certificate_module', 'qr_checkin'].map((feat) => (
                              <button
                                key={feat}
                                onClick={() => toggleOrgFeature(org.id, feat)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                                  org.features?.[feat] ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-stone-100 text-stone-400 border-stone-200'
                                }`}
                              >
                                {feat.replace('_', ' ')}: {org.features?.[feat] ? 'ON' : 'OFF'}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          {org.status === 'pending' ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                onClick={() => updateOrgStatus(org.id, 'approved')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => updateOrgStatus(org.id, 'rejected')}
                                className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-[11px] cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : org.status === 'approved' ? (
                            <button
                              onClick={() => updateOrgStatus(org.id, 'suspended')}
                              className="px-3 py-1 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => updateOrgStatus(org.id, 'approved')}
                              className="px-3 py-1 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: Staff Users Management */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-stone-100">
                <h3 className="text-base font-bold text-stone-900">Staff User Accounts</h3>
                <p className="text-xs text-stone-500">Manage Super Admins, Organization Admins, and Event Coordinators (no participant logins)</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                    <tr>
                      <th className="py-3 px-6">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Account Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-medium">
                    {(users || []).map((u) => {
                      const isSelf = Number(u.id) === Number(currentUser?.id);
                      return (
                      <tr key={u.id} className="hover:bg-stone-50/70">
                        <td className="py-3.5 px-6">
                          <span className="font-bold text-stone-900 block">
                            {u.name} {isSelf && <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">You</span>}
                          </span>
                          <span className="text-stone-400 text-[11px]">{u.email}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => updateUserRole(u.id, e.target.value)}
                            className="px-2.5 py-1 rounded-lg bg-stone-50 border border-stone-200 text-xs font-semibold disabled:opacity-50"
                          >
                            <option value="super_admin">Super Admin</option>
                            <option value="org_admin">Org Admin</option>
                            <option value="fest_coordinator">Fest Coordinator</option>
                            <option value="coordinator">Coordinator</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {u.status || 'active'}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          {isSelf ? (
                            <span className="text-[11px] font-bold text-stone-400">Protected Account</span>
                          ) : (
                            <button
                              onClick={() => toggleUserStatus(u.id)}
                              className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer border ${
                                u.status === 'active'
                                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {u.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );})}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: Event Monitoring */}
          {activeTab === 'events' && (
            <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-stone-100">
                <h3 className="text-base font-bold text-stone-900">Platform Event Monitoring</h3>
                <div className="flex items-center gap-2">
                  <select
                    value={eventFilter}
                    onChange={(e) => setEventFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold"
                  >
                    <option value="all">All Statuses</option>
                    <option value="registration_open">Registration Open</option>
                    <option value="completed">Completed</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {filteredEvents.map((evt) => (
                  <div key={evt.id} className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-stone-900">{evt.name}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          evt.status === 'suspended' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {evt.status.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-xs text-stone-500 block mt-0.5">
                        {evt.category} &bull; {evt.date} &bull; {evt.currentParticipants} Registered
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigateTo('event', evt.id.toString())}
                        className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold hover:bg-stone-100 cursor-pointer flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> View
                      </button>
                      {evt.status !== 'suspended' ? (
                        <button
                          onClick={() => updateEvent(evt.id, { status: 'suspended' })}
                          className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold hover:bg-rose-200 cursor-pointer flex items-center gap-1"
                        >
                          <Ban className="w-3 h-3" /> Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() => updateEvent(evt.id, { status: 'registration_open' })}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Restore
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: Direct Email Outbox & SMTP Settings */}
          {activeTab === 'emails' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#7C2B3F]" /> Direct SMTP Mailer Configuration
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Configure Gmail SMTP (use a 16-character Google App Password) to send real passes, onboarding notices, and certificates directly.
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                      smtpConfig.configured
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {smtpConfig.configured ? 'SMTP Configured & Ready' : 'App Password Required'}
                  </span>
                </div>

                {!smtpConfig.configured && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>Emails are currently not being dispatched.</strong> Enter your Gmail App Password below (Google Account &rarr; Security &rarr; 2-Step Verification &rarr; App Passwords) and click <strong>Save SMTP Settings</strong>.
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveSmtp} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">SMTP Host</label>
                    <input
                      type="text"
                      value={smtpConfig.host}
                      onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                      placeholder="smtp.gmail.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Port</label>
                    <input
                      type="number"
                      value={smtpConfig.port}
                      onChange={(e) => setSmtpConfig({ ...smtpConfig, port: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                      placeholder="587"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">SMTP Username</label>
                    <input
                      type="email"
                      value={smtpConfig.username}
                      onChange={(e) => setSmtpConfig({ ...smtpConfig, username: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                      placeholder="anunaybrini301@gmail.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">From Email</label>
                    <input
                      type="email"
                      value={smtpConfig.fromEmail}
                      onChange={(e) => setSmtpConfig({ ...smtpConfig, fromEmail: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                      placeholder="anunaybrini301@gmail.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Sender Name</label>
                    <input
                      type="text"
                      value={smtpConfig.fromName}
                      onChange={(e) => setSmtpConfig({ ...smtpConfig, fromName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                      placeholder="EVENTRA"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Gmail App Password {smtpConfig.configured && <span className="text-stone-400 font-normal">(leave blank to keep)</span>}
                    </label>
                    <input
                      type="password"
                      value={smtpPassword}
                      onChange={(e) => setSmtpPassword(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200 font-mono"
                      placeholder={smtpConfig.configured ? '••••••••••••••••' : '16-char Google App Password'}
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={smtpSaving}
                      className="px-4 py-2.5 rounded-xl bg-[#7C2B3F] text-white font-bold hover:bg-[#662233] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {smtpSaving ? 'Saving...' : 'Save SMTP Settings'}
                    </button>

                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={smtpTestEmail}
                        onChange={(e) => setSmtpTestEmail(e.target.value)}
                        placeholder="Recipient for test email"
                        className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs w-56"
                      />
                      <button
                        type="button"
                        onClick={handleTestSmtp}
                        disabled={smtpTesting}
                        className="px-3.5 py-2 rounded-xl bg-stone-900 text-white font-bold hover:bg-stone-800 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {smtpTesting ? 'Sending...' : 'Send Test Email'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-stone-900">Email Dispatch Log</h3>
                  <p className="text-xs text-stone-500">
                    Real SMTP delivery tracking from <strong>{smtpConfig.fromEmail || 'anunaybrini301@gmail.com'}</strong>
                  </p>
                </div>
                <div className="space-y-3">
                  {(emailLogs || []).length === 0 && (
                    <p className="text-xs text-stone-400 py-6 text-center">No email dispatch logs yet.</p>
                  )}
                  {(emailLogs || []).map((log) => {
                    const isSent = log.status === 'sent' || log.status === 'delivered';
                    const isNotConfigured = log.status === 'not_configured';
                    return (
                      <div key={log.id} className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-[#F7EBEF] text-[#7C2B3F] font-bold text-[10px]">{log.type}</span>
                            <span className="font-bold text-stone-900">{log.subject}</span>
                          </div>
                          <div className="text-stone-500 font-mono text-[11px]">
                            From: {log.from} &rarr; To: <strong className="text-stone-800">{log.to}</strong>
                          </div>
                          {log.errorMessage && (
                            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200/70 rounded-lg px-2.5 py-1 mt-1">
                              {log.errorMessage}
                            </p>
                          )}
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <span
                            className={`font-bold text-xs px-2.5 py-0.5 rounded-full ${
                              isSent
                                ? 'bg-emerald-100 text-emerald-800'
                                : isNotConfigured
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isSent ? 'Sent' : isNotConfigured ? 'Not Configured' : log.status}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-stone-400">{log.sentAt}</span>
                            {!isSent && (
                              <button
                                onClick={() => handleRetryEmail(log.id)}
                                disabled={retryingId === log.id}
                                className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer flex items-center gap-1 disabled:opacity-50"
                              >
                                <RefreshCw className={`w-3 h-3 ${retryingId === log.id ? 'animate-spin' : ''}`} />
                                Retry
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
    </DashboardShell>
  );
}
