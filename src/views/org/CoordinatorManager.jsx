import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  UserPlus,
  Search,
  Eye,
  EyeOff,
  Edit3,
  KeyRound,
  Power,
  Trash2,
  Copy,
  Check,
  X,
  Users,
  Calendar,
  Sparkles,
  ShieldAlert
} from 'lucide-react';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: 'Empty', color: 'bg-stone-200' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-sky-500' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-600' };
}

export function AddCoordinatorForm({ fests, events, onCreated, onCancel }) {
  const { createCoordinator } = useApp();
  const [form, setForm] = useState({
    name: '',
    email: '',
    username: '',
    phone: '',
    avatar: '',
    role: 'coordinator',
    festId: '',
    eventIds: [],
    status: 'active',
    passwordMode: 'manual',
    password: '',
    confirmPassword: ''
  });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTempPass, setCreatedTempPass] = useState(null);
  const [copied, setCopied] = useState(false);

  const strength = getPasswordStrength(form.password);

  const toggleEvent = (eid) => {
    setForm((prev) => ({
      ...prev,
      eventIds: prev.eventIds.includes(eid)
        ? prev.eventIds.filter((id) => id !== eid)
        : [...prev.eventIds, eid]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.passwordMode === 'manual') {
      if (form.password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    const res = await createCoordinator({
      ...form,
      festId: form.festId ? Number(form.festId) : null
    });
    setSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Could not create coordinator.');
      return;
    }

    if (res.temporaryPassword) {
      setCreatedTempPass({ email: res.user.email, password: res.temporaryPassword, user: res.user });
    } else if (onCreated) {
      onCreated(res.user);
    }
  };

  const handleCopy = () => {
    if (!createdTempPass) return;
    navigator.clipboard?.writeText(createdTempPass.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (createdTempPass) {
    return (
      <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-4">
        <div className="flex items-start gap-3">
          <KeyRound className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-extrabold text-emerald-950">Coordinator Account Created</h4>
            <p className="text-xs text-emerald-800 mt-0.5">
              Copy this temporary password now. For security, it is shown <strong>only once</strong> and the coordinator will be required to change it on first login.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-3">
          <div className="text-xs">
            <span className="text-stone-400 block">Email: {createdTempPass.email}</span>
            <span className="font-mono font-bold text-sm text-stone-900">{createdTempPass.password}</span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onCreated && onCreated(createdTempPass.user)}
          className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Full Name *</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Full name"
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 focus:outline-none focus:border-[#7C2B3F]"
          />
        </div>
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Email Address *</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="coordinator@organization.edu"
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 focus:outline-none focus:border-[#7C2B3F]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Username (Optional)</label>
          <input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="username"
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
          />
        </div>
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Phone Number</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 98..."
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
          />
        </div>
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Coordinator Role</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 font-semibold"
          >
            <option value="coordinator">Event Coordinator</option>
            <option value="fest_coordinator">Fest Coordinator</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Profile Photo URL (Optional)</label>
          <input
            type="url"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
          />
        </div>
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Account Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 font-semibold"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Fest & Event Assignments */}
      <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Assign to Fest (Optional)</label>
          <select
            value={form.festId}
            onChange={(e) => setForm({ ...form, festId: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200"
          >
            <option value="">No specific fest</option>
            {fests.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1.5">Assign to Events</label>
          {events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
              {events.map((ev) => (
                <label key={ev.id} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.eventIds.includes(ev.id)}
                    onChange={() => toggleEvent(ev.id)}
                    className="accent-[#7C2B3F]"
                  />
                  <span className="truncate font-medium text-stone-800">{ev.name}</span>
                </label>
              ))}
            </div>
          ) : (
            <span className="text-stone-400">No events in organization yet.</span>
          )}
        </div>
      </div>

      {/* Password Management Options */}
      <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
        <span className="font-bold text-stone-800 block">Password Setup</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setForm({ ...form, passwordMode: 'manual' })}
            className={`py-2 px-3 rounded-xl font-bold border cursor-pointer ${
              form.passwordMode === 'manual'
                ? 'bg-[#7C2B3F] text-white border-[#7C2B3F]'
                : 'bg-white text-stone-700 border-stone-200'
            }`}
          >
            Set Password Manually
          </button>
          <button
            type="button"
            onClick={() => setForm({ ...form, passwordMode: 'generate' })}
            className={`py-2 px-3 rounded-xl font-bold border cursor-pointer ${
              form.passwordMode === 'generate'
                ? 'bg-[#7C2B3F] text-white border-[#7C2B3F]'
                : 'bg-white text-stone-700 border-stone-200'
            }`}
          >
            Generate Temporary Password
          </button>
        </div>

        {form.passwordMode === 'manual' ? (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Password * (min 8 chars)</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 pr-9 rounded-xl bg-white border border-stone-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-2.5 top-2 text-stone-400 cursor-pointer"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Confirm Password *</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200"
                />
              </div>
            </div>

            {form.password && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-stone-500">Password Strength</span>
                  <span className="font-bold text-stone-700">{strength.label}</span>
                </div>
                <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${strength.color}`} style={{ width: `${strength.score * 25}%` }} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-stone-500">
            A secure random temporary password will be generated upon creation, shown once for you to copy, and the coordinator will be required to change it on first login.
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-700 font-bold cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold shadow-md cursor-pointer"
        >
          {submitting ? 'Creating Account...' : 'Create Coordinator Account'}
        </button>
      </div>
    </form>
  );
}

export default function CoordinatorManager({ orgId, fests, events }) {
  const {
    users,
    coordinatorAssignments,
    updateCoordinator,
    resetCoordinatorPassword,
    toggleCoordinatorStatus,
    removeCoordinator
  } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [viewCoord, setViewCoord] = useState(null);
  const [editCoord, setEditCoord] = useState(null);
  const [resetCoord, setResetCoord] = useState(null);

  // Edit state
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', role: 'coordinator', festId: '', eventIds: [] });

  // Reset Password state
  const [resetForm, setResetForm] = useState({
    passwordMode: 'manual',
    password: '',
    confirmPassword: '',
    requireChangeOnNextLogin: true
  });
  const [resetTempResult, setResetTempResult] = useState(null);
  const [resetError, setResetError] = useState('');

  const orgCoordinators = (users || []).filter(
    (u) => Number(u.organizationId) === Number(orgId) && ['coordinator', 'fest_coordinator'].includes(u.role)
  );

  const getCoordAssignments = (userId) => {
    const rows = (coordinatorAssignments || []).filter((a) => Number(a.user_id) === Number(userId));
    const assignedFestIds = [...new Set(rows.map((r) => r.fest_id).filter(Boolean).map(Number))];
    const assignedEventIds = [...new Set(rows.map((r) => r.event_id).filter(Boolean).map(Number))];
    return {
      assignedFestIds,
      assignedEventIds,
      festNames: fests.filter((f) => assignedFestIds.includes(Number(f.id))).map((f) => f.name),
      eventNames: events.filter((e) => assignedEventIds.includes(Number(e.id))).map((e) => e.name)
    };
  };

  const filtered = orgCoordinators.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
    const matchesRole = roleFilter === 'all' || c.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openEdit = (c) => {
    const { assignedFestIds, assignedEventIds } = getCoordAssignments(c.id);
    setEditForm({
      name: c.name,
      email: c.email,
      phone: c.phone || '',
      role: c.role,
      festId: assignedFestIds[0] ? String(assignedFestIds[0]) : '',
      eventIds: assignedEventIds
    });
    setEditCoord(c);
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    await updateCoordinator(editCoord.id, {
      ...editForm,
      festId: editForm.festId ? Number(editForm.festId) : null
    });
    setEditCoord(null);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');
    if (resetForm.passwordMode === 'manual') {
      if (resetForm.password.length < 8) {
        setResetError('Password must be at least 8 characters.');
        return;
      }
      if (resetForm.password !== resetForm.confirmPassword) {
        setResetError('Passwords do not match.');
        return;
      }
    }
    const res = await resetCoordinatorPassword(resetCoord.id, resetForm);
    if (!res.success) {
      setResetError(res.error);
      return;
    }
    if (res.temporaryPassword) {
      setResetTempResult(res.temporaryPassword);
    } else {
      setResetCoord(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-extrabold text-stone-900 font-display">Coordinator Management</h3>
            <p className="text-xs text-stone-500">
              Create coordinator accounts, assign fests and events, manage status, and reset passwords securely.
            </p>
          </div>
          <button
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Coordinator</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-stone-100 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 font-semibold"
          >
            <option value="all">All Coordinator Roles</option>
            <option value="coordinator">Event Coordinator</option>
            <option value="fest_coordinator">Fest Coordinator</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Coordinators Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-b border-stone-100">
                <tr>
                  <th className="py-3.5 px-5">Coordinator</th>
                  <th className="py-3.5 px-4">Role &amp; Assignments</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Activity</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paginated.map((c) => {
                  const { festNames, eventNames } = getCoordAssignments(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-stone-50/70">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#F7EBEF] text-[#7C2B3F] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                            {c.avatar ? (
                              <img src={c.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              c.name?.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-stone-900 block">{c.name}</span>
                            <span className="text-stone-500 font-mono text-[11px]">{c.email}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 space-y-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.role === 'fest_coordinator' ? 'bg-purple-100 text-purple-800' : 'bg-indigo-100 text-indigo-800'
                        }`}>
                          {c.role === 'fest_coordinator' ? 'Fest Coordinator' : 'Event Coordinator'}
                        </span>
                        <div className="text-[11px] text-stone-500">
                          {festNames.length > 0 && <span className="block">Fest: <strong>{festNames.join(', ')}</strong></span>}
                          {eventNames.length > 0 ? (
                            <span className="block">Events: {eventNames.join(', ')}</span>
                          ) : (
                            festNames.length === 0 && <span className="text-stone-400">No assignments</span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          c.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {c.status}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-[11px] text-stone-500">
                        <span className="block">
                          Last login: {c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleDateString() : 'Never'}
                        </span>
                        <span className="text-stone-400 block">
                          Created: {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '-'}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setViewCoord(c)}
                            title="View Details"
                            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEdit(c)}
                            title="Edit & Assign Fest/Events"
                            className="p-1.5 rounded-lg hover:bg-stone-100 text-indigo-600 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setResetCoord(c);
                              setResetTempResult(null);
                              setResetError('');
                              setResetForm({ passwordMode: 'manual', password: '', confirmPassword: '', requireChangeOnNextLogin: true });
                            }}
                            title="Reset Password"
                            className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-600 cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleCoordinatorStatus(c.id, c.status === 'active' ? 'inactive' : 'active')}
                            title={c.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              c.status === 'active' ? 'hover:bg-rose-50 text-rose-600' : 'hover:bg-emerald-50 text-emerald-600'
                            }`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeCoordinator(c.id)}
                            title="Remove Coordinator"
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center space-y-2">
            <Users className="w-10 h-10 text-stone-300 mx-auto" />
            <h4 className="text-sm font-bold text-stone-800">No coordinators found</h4>
            <p className="text-xs text-stone-500">Add a coordinator or adjust your search filters.</p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-1.5">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-stone-200 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-stone-200 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Coordinator Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setAddModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-stone-100 text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-extrabold text-stone-900 font-display mb-4">Add Organization Coordinator</h3>
            <AddCoordinatorForm
              fests={fests}
              events={events}
              onCreated={() => setAddModalOpen(false)}
              onCancel={() => setAddModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* View Coordinator Details Modal */}
      {viewCoord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4 relative">
            <button
              onClick={() => setViewCoord(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-stone-100 text-stone-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-extrabold text-stone-900 font-display">{viewCoord.name}</h3>
            <div className="space-y-2 text-xs text-stone-600">
              <p><strong>Email:</strong> {viewCoord.email}</p>
              <p><strong>Phone:</strong> {viewCoord.phone || 'Not provided'}</p>
              <p><strong>Role:</strong> {viewCoord.role}</p>
              <p><strong>Status:</strong> {viewCoord.status}</p>
              <p><strong>Assigned Fests:</strong> {getCoordAssignments(viewCoord.id).festNames.join(', ') || 'None'}</p>
              <p><strong>Assigned Events:</strong> {getCoordAssignments(viewCoord.id).eventNames.join(', ') || 'None'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Edit & Assign Coordinator Modal */}
      {editCoord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setEditCoord(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-stone-100 text-stone-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-extrabold text-stone-900 font-display">Edit Coordinator &amp; Assignments</h3>
            <form onSubmit={handleEditSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  >
                    <option value="coordinator">Event Coordinator</option>
                    <option value="fest_coordinator">Fest Coordinator</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Assign Fest</label>
                <select
                  value={editForm.festId}
                  onChange={(e) => setEditForm({ ...editForm, festId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                >
                  <option value="">No fest assigned</option>
                  {fests.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Assign Events</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl bg-stone-50 border border-stone-200">
                  {events.map((ev) => (
                    <label key={ev.id} className="flex items-center gap-2 p-1.5 bg-white rounded-lg border border-stone-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editForm.eventIds.includes(ev.id)}
                        onChange={() =>
                          setEditForm((prev) => ({
                            ...prev,
                            eventIds: prev.eventIds.includes(ev.id)
                              ? prev.eventIds.filter((id) => id !== ev.id)
                              : [...prev.eventIds, ev.id]
                          }))
                        }
                        className="accent-[#7C2B3F]"
                      />
                      <span className="truncate">{ev.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#7C2B3F] text-white font-bold cursor-pointer">
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reset Coordinator Password Modal */}
      {resetCoord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4 relative">
            <button
              onClick={() => setResetCoord(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-stone-100 text-stone-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-extrabold text-stone-900 font-display">Reset Password: {resetCoord.name}</h3>

            {resetTempResult ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs">
                <p className="font-bold text-emerald-900">Temporary Password Generated (Shown Once):</p>
                <div className="p-3 rounded-xl bg-white border border-emerald-200 font-mono font-bold text-sm text-stone-900">
                  {resetTempResult}
                </div>
                <button
                  onClick={() => setResetCoord(null)}
                  className="w-full py-2 rounded-xl bg-stone-900 text-white font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4 text-xs">
                {resetError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                    {resetError}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetForm({ ...resetForm, passwordMode: 'manual' })}
                    className={`py-2 px-3 rounded-xl font-bold border cursor-pointer ${
                      resetForm.passwordMode === 'manual' ? 'bg-[#7C2B3F] text-white border-[#7C2B3F]' : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    Set Manually
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetForm({ ...resetForm, passwordMode: 'generate' })}
                    className={`py-2 px-3 rounded-xl font-bold border cursor-pointer ${
                      resetForm.passwordMode === 'generate' ? 'bg-[#7C2B3F] text-white border-[#7C2B3F]' : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    Generate Temp
                  </button>
                </div>

                {resetForm.passwordMode === 'manual' && (
                  <>
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">New Password (min 8 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={resetForm.password}
                        onChange={(e) => setResetForm({ ...resetForm, password: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={resetForm.confirmPassword}
                        onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                      />
                    </div>
                  </>
                )}

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetForm.requireChangeOnNextLogin}
                    onChange={(e) => setResetForm({ ...resetForm, requireChangeOnNextLogin: e.target.checked })}
                    className="accent-[#7C2B3F]"
                  />
                  <span>Require password change on next login</span>
                </label>

                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#7C2B3F] text-white font-bold cursor-pointer">
                  Reset Password &amp; Invalidate Sessions
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
