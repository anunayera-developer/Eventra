import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
  Award,
  Building2,
  Mail,
  Plus,
  X,
  Clock,
  AlertCircle,
  Trash2,
  Sparkles,
  UserPlus,
  RefreshCw,
  Pencil,
  MapPin,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import DashboardShell from '../../components/common/DashboardShell';
import CoordinatorManager, { AddCoordinatorForm } from './CoordinatorManager';
import CertificateManager from './CertificateManager';
import { resolveBannerUrl, getFallbackBannerUrl } from '../../utils/media';

export default function OrgAdminDashboard() {
  const {
    currentUser,
    organizations,
    fests,
    events,
    bookings,
    users,
    certificates,
    certificateRequests,
    coordinatorAssignments,
    emailLogs,
    createFest,
    updateFest,
    deleteFest,
    createEvent,
    updateEvent,
    deleteEvent,
    cancelBooking,
    updateOrganization,
    navigateTo,
    authFetch,
    refreshFromDatabase,
    showToast
  } = useApp();

  const [retryingEmailId, setRetryingEmailId] = useState(null);

  const handleRetryEmail = async (logId) => {
    setRetryingEmailId(logId);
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
      setRetryingEmailId(null);
    }
  };

  const currentOrg = organizations.find((o) => Number(o.id) === Number(currentUser?.organizationId || 1)) || organizations[0];
  const orgFests = (fests || []).filter((f) => Number(f.organizationId) === Number(currentOrg.id));
  const orgEvents = events.filter((e) => Number(e.organizationId) === Number(currentOrg.id));
  const orgBookings = bookings.filter((b) => orgEvents.some((oe) => Number(oe.id) === Number(b.eventId)));
  const orgRequests = certificateRequests.filter((r) => Number(r.organizationId) === Number(currentOrg.id));
  const orgCoordinators = (users || []).filter(
    (u) => Number(u.organizationId) === Number(currentOrg.id) && ['coordinator', 'fest_coordinator'].includes(u.role)
  );
  const orgCerts = certificates.filter((c) => c.organizationName === currentOrg.name || orgEvents.some((e) => Number(e.id) === Number(c.eventId)));

  const [activeTab, setActiveTab] = useState('coordinators');
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [createFestOpen, setCreateFestOpen] = useState(false);
  const [inlineCoordMode, setInlineCoordMode] = useState(null); // 'event' | 'fest' | null

  // New Event State
  const [newEventName, setNewEventName] = useState('');
  const [newEventFestId, setNewEventFestId] = useState('');
  const [newEventCategory, setNewEventCategory] = useState('Technical');
  const [newEventType, setNewEventType] = useState('free');
  const [newEventPrice, setNewEventPrice] = useState(0);
  const [newEventDate, setNewEventDate] = useState('Dec 24, 2026');
  const [newEventStartTime, setNewEventStartTime] = useState('10:00 AM');
  const [newEventEndTime, setNewEventEndTime] = useState('05:00 PM');
  const [newEventVenue, setNewEventVenue] = useState('College Main Auditorium');
  const [newEventMaxParticipants, setNewEventMaxParticipants] = useState(200);
  const [newEventParticipationType, setNewEventParticipationType] = useState('individual');
  const [newEventMinTeamSize, setNewEventMinTeamSize] = useState(2);
  const [newEventMaxTeamSize, setNewEventMaxTeamSize] = useState(4);
  const [newEventBanner, setNewEventBanner] = useState('');
  const [newEventVisibility, setNewEventVisibility] = useState('public');
  const [newEventDescription, setNewEventDescription] = useState('');
  const [newEventCoordIds, setNewEventCoordIds] = useState([]);
  const [editingEvent, setEditingEvent] = useState(null);

  const handleImageUpload = (file, onSuccess, maxWidth = 900) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showToast('Image must be under 8 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const isPng = file.type === 'image/png';
        const compressed = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.84);
        onSuccess(compressed);
      };
      img.onerror = () => onSuccess(reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const openEditEvent = (evt) => {
    const assignedCoordIds = (coordinatorAssignments || [])
      .filter((a) => Number(a.event_id) === Number(evt.id))
      .map((a) => Number(a.user_id));
    setEditingEvent({
      id: evt.id,
      name: evt.name || '',
      festId: evt.festId ? String(evt.festId) : '',
      category: evt.category || 'Technical',
      eventType: evt.eventType || 'free',
      ticketPrice: evt.ticketPrice || 0,
      participationType: evt.participationType || 'individual',
      minTeamSize: evt.minTeamSize || 2,
      maxTeamSize: evt.maxTeamSize || 4,
      date: evt.date || '',
      startTime: evt.startTime || '10:00 AM',
      endTime: evt.endTime || '05:00 PM',
      venue: evt.venue || '',
      maxParticipants: evt.maxParticipants || 200,
      status: evt.status || 'registration_open',
      visibility: evt.visibility || 'public',
      banner: evt.banner || '',
      description: evt.description || '',
      coordinatorIds: assignedCoordIds
    });
  };

  const handleUpdateEventSubmit = async (e) => {
    e.preventDefault();
    if (!editingEvent?.name?.trim()) return;
    await updateEvent(editingEvent.id, {
      ...editingEvent,
      festId: editingEvent.festId ? Number(editingEvent.festId) : null,
      ticketPrice: editingEvent.eventType === 'free' ? 0 : Number(editingEvent.ticketPrice || 0),
      minTeamSize: editingEvent.participationType === 'team' ? Math.max(1, Number(editingEvent.minTeamSize || 2)) : 1,
      maxTeamSize: editingEvent.participationType === 'team' ? Math.max(Number(editingEvent.minTeamSize || 2), Number(editingEvent.maxTeamSize || 2)) : 1,
      maxParticipants: Number(editingEvent.maxParticipants || 200)
    });
    setEditingEvent(null);
    setInlineCoordMode(null);
  };

  // New Fest State
  const [newFest, setNewFest] = useState({ name: '', startDate: '', endDate: '', venue: '', banner: '', description: '', status: 'upcoming', coordinatorIds: [] });
  const [editingFest, setEditingFest] = useState(null);

  const openEditFest = (fest) => {
    const assignedCoordIds = (coordinatorAssignments || [])
      .filter((a) => Number(a.fest_id) === Number(fest.id))
      .map((a) => Number(a.user_id));
    setEditingFest({
      id: fest.id,
      name: fest.name || '',
      startDate: fest.startDate || '',
      endDate: fest.endDate || '',
      venue: fest.venue || '',
      banner: fest.banner || '',
      description: fest.description || '',
      status: fest.status || 'upcoming',
      coordinatorIds: assignedCoordIds
    });
  };

  const handleUpdateFestSubmit = async (e) => {
    e.preventDefault();
    if (!editingFest?.name?.trim()) return;
    await updateFest(editingFest.id, editingFest);
    setEditingFest(null);
    setInlineCoordMode(null);
  };

  // Org Profile Edit State
  const [profileForm, setProfileForm] = useState({
    name: currentOrg.name,
    institutionName: currentOrg.institutionName,
    description: currentOrg.description,
    contactPerson: currentOrg.contactPerson,
    phone: currentOrg.phone,
    address: currentOrg.address,
    logo: currentOrg.logo || ''
  });

  useEffect(() => {
    setProfileForm({
      name: currentOrg.name || '',
      institutionName: currentOrg.institutionName || '',
      description: currentOrg.description || '',
      contactPerson: currentOrg.contactPerson || '',
      phone: currentOrg.phone || '',
      address: currentOrg.address || '',
      logo: currentOrg.logo || ''
    });
  }, [currentOrg.id, currentOrg.logo, currentOrg.name, currentOrg.institutionName, currentOrg.description, currentOrg.contactPerson, currentOrg.phone, currentOrg.address]);

  if (currentOrg.status !== 'approved') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 animate-fade-in">
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xl p-8 sm:p-10 text-center space-y-5">
          <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
            currentOrg.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
          }`}>
            {currentOrg.status === 'pending' ? <Clock className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
          </div>
          <h2 className="text-2xl font-extrabold text-stone-900 font-display">
            Organization Status: <span className="uppercase">{currentOrg.status}</span>
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            {currentOrg.status === 'pending'
              ? `${currentOrg.name} is currently awaiting Super Admin review. Once approved, your full organization workspace will unlock automatically.`
              : `${currentOrg.name} is currently ${currentOrg.status}. Please contact the Super Admin to reactivate your workspace.`}
          </p>
          <button
            onClick={() => navigateTo('home')}
            className="px-6 py-3 rounded-2xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  const pendingCount = orgRequests.filter((r) => r.status === 'pending').length;

  const handleCreateEventSubmit = async (e) => {
    e.preventDefault();
    if (!newEventName) return;
    await createEvent({
      name: newEventName,
      festId: newEventFestId ? Number(newEventFestId) : null,
      category: newEventCategory,
      categorySlug: newEventCategory.toLowerCase(),
      eventType: newEventType,
      ticketPrice: newEventType === 'free' ? 0 : Number(newEventPrice),
      participationType: newEventParticipationType,
      minTeamSize: newEventParticipationType === 'team' ? Math.max(1, Number(newEventMinTeamSize || 2)) : 1,
      maxTeamSize: newEventParticipationType === 'team' ? Math.max(Number(newEventMinTeamSize || 2), Number(newEventMaxTeamSize || 2)) : 1,
      date: newEventDate,
      startTime: newEventStartTime || '10:00 AM',
      endTime: newEventEndTime || '05:00 PM',
      venue: newEventVenue,
      maxParticipants: Number(newEventMaxParticipants || 200),
      visibility: newEventVisibility || 'public',
      description: newEventDescription || 'Hands-on college event.',
      banner: newEventBanner.trim() || getFallbackBannerUrl(newEventCategory),
      coordinatorIds: newEventCoordIds
    });
    setCreateEventOpen(false);
    setNewEventName('');
    setNewEventBanner('');
    setNewEventDescription('');
    setNewEventCoordIds([]);
    setActiveTab('events');
  };

  const handleCreateFestSubmit = async (e) => {
    e.preventDefault();
    if (!newFest.name) return;
    await createFest(newFest);
    setCreateFestOpen(false);
    setNewFest({ name: '', startDate: '', endDate: '', venue: '', description: '', coordinatorIds: [] });
    setActiveTab('fests');
  };

  const navItems = [
    { id: 'overview', label: 'Org Dashboard', icon: LayoutDashboard },
    { id: 'fests', label: 'Fests', icon: Sparkles, badge: orgFests.length },
    { id: 'events', label: 'Events & Tickets', icon: Calendar, badge: orgEvents.length },
    { id: 'coordinators', label: 'Coordinators', icon: UserCheck, badge: orgCoordinators.length },
    { id: 'attendees', label: 'Attendees & Bookings', icon: Users },
    { id: 'certificates', label: 'Certificate Studio', icon: Award, badge: pendingCount > 0 ? pendingCount : null },
    { id: 'profile', label: 'Organization Profile', icon: Building2 },
    { id: 'emails', label: 'Email Outbox', icon: Mail }
  ];

  return (
    <>
      <DashboardShell
        roleLabel="Org Admin"
        roleColorClass="bg-emerald-100 text-emerald-800"
        title={currentOrg.name}
        subtitle={currentOrg.institutionName}
        avatar={currentOrg.logo}
        navItems={navItems}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        sidebarFooter={
          <div className="space-y-2">
            <button
              onClick={() => setCreateEventOpen(true)}
              className="w-full py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Event</span>
            </button>
            <button
              onClick={() => setCreateFestOpen(true)}
              className="w-full py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#7C2B3F]" />
              <span>Create Fest</span>
            </button>
          </div>
        }
        headerAction={
          <>
            <div>
              <h1 className="text-lg font-extrabold text-stone-900 font-display">{currentOrg.name} Workspace</h1>
              <p className="text-xs text-stone-500">Organization fests, events, coordinators &amp; certificates</p>
            </div>
            <button
              onClick={() => setCreateEventOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publish Event</span>
            </button>
          </>
        }
      >
        {activeTab === 'overview' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase block">Total Events</span>
              <span className="text-3xl font-black text-stone-900 font-display mt-1 block">{orgEvents.length}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase block">Fests</span>
              <span className="text-3xl font-black text-indigo-600 font-display mt-1 block">{orgFests.length}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase block">Coordinators</span>
              <span className="text-3xl font-black text-emerald-700 font-display mt-1 block">{orgCoordinators.length}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase block">Registrations</span>
              <span className="text-3xl font-black text-stone-900 font-display mt-1 block">{orgBookings.length}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase block">Certificates</span>
              <span className="text-3xl font-black text-amber-600 font-display mt-1 block">{orgCerts.length}</span>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-sm">
              <span className="text-[11px] font-bold text-stone-400 uppercase block">Pending Batches</span>
              <span className="text-3xl font-black text-[#7C2B3F] font-display mt-1 block">{pendingCount}</span>
            </div>
          </div>
        )}

        {activeTab === 'fests' && (
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-bold text-stone-900">Fests &amp; Multi-Event Festivals</h3>
                <p className="text-xs text-stone-500">Group events under a fest and assign fest coordinators</p>
              </div>
              <button
                onClick={() => setCreateFestOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer"
              >
                + Create Fest
              </button>
            </div>
            {orgFests.length > 0 ? (
              <div className="space-y-4">
                {orgFests.map((f) => {
                  const festEvents = orgEvents.filter((ev) => Number(ev.festId) === Number(f.id));
                  const linkableEvents = orgEvents
                    .filter((ev) => Number(ev.festId) !== Number(f.id))
                    .sort((a, b) => Number(Boolean(a.festId)) - Number(Boolean(b.festId)));
                  const festCoordIds = (coordinatorAssignments || [])
                    .filter((a) => Number(a.fest_id) === Number(f.id))
                    .map((a) => Number(a.user_id));
                  const festCoords = orgCoordinators.filter((c) => festCoordIds.includes(Number(c.id)));
                  const statusColors = {
                    upcoming: 'bg-amber-100 text-amber-800',
                    active: 'bg-emerald-100 text-emerald-800',
                    completed: 'bg-stone-200 text-stone-700',
                    cancelled: 'bg-rose-100 text-rose-800'
                  };
                  return (
                    <div key={f.id} className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-base font-bold text-stone-900">{f.name}</h4>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusColors[f.status] || statusColors.upcoming}`}>
                              {f.status || 'upcoming'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-stone-400" />
                              {f.startDate || 'TBD'} – {f.endDate || 'TBD'}
                            </span>
                            {f.venue && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-stone-400" />
                                {f.venue}
                              </span>
                            )}
                          </div>
                          {f.description && (
                            <p className="text-xs text-stone-600 pt-1">{f.description}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            onClick={() => openEditFest(f)}
                            className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 text-xs font-bold hover:bg-stone-100 cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit &amp; Manage
                          </button>
                          <button
                            onClick={() => {
                              setNewEventFestId(String(f.id));
                              setCreateEventOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold hover:bg-[#662233] cursor-pointer inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Event
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete fest "${f.name}"? Events under it will become standalone.`)) {
                                deleteFest(f.id);
                              }
                            }}
                            title="Delete Fest"
                            className="p-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-stone-200/70 text-xs">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1.5">
                            Fest Coordinators ({festCoords.length})
                          </span>
                          {festCoords.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {festCoords.map((c) => (
                                <span key={c.id} className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-700 font-semibold">
                                  {c.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-stone-400 italic">No fest coordinators assigned</span>
                          )}
                        </div>
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1.5">
                            Linked Events ({festEvents.length})
                          </span>
                          {festEvents.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {festEvents.map((ev) => (
                                <span
                                  key={ev.id}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7EBEF] text-[#7C2B3F] font-semibold"
                                >
                                  <span>{ev.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateEvent(ev.id, { festId: null })}
                                    title={`Unlink ${ev.name} from ${f.name}`}
                                    className="text-[#7C2B3F]/70 hover:text-[#7C2B3F] cursor-pointer leading-none"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-stone-400 italic block">No events linked to this fest yet</span>
                          )}
                          {linkableEvents.length > 0 && (
                            <div className="mt-2.5">
                              <select
                                value=""
                                onChange={(e) => {
                                  const selectedId = Number(e.target.value);
                                  if (selectedId) updateEvent(selectedId, { festId: f.id });
                                }}
                                aria-label={`Link existing event to ${f.name}`}
                                className="w-full sm:w-auto min-w-[220px] px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 focus:outline-none focus:border-[#7C2B3F] cursor-pointer"
                              >
                                <option value="">Link existing event...</option>
                                {linkableEvents.map((ev) => {
                                  const otherFest = orgFests.find((of) => Number(of.id) === Number(ev.festId));
                                  return (
                                    <option key={ev.id} value={ev.id}>
                                      {ev.name}{ev.date ? ` (${ev.date})` : ''}{otherFest ? ` - Currently in ${otherFest.name}` : ''}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-10 text-center text-xs text-stone-500">No fests created yet.</div>
            )}
          </div>
        )}

        {activeTab === 'events' && (
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="text-sm font-bold text-stone-900">Events Hosted by {currentOrg.name}</h3>
              <button
                onClick={() => setCreateEventOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer"
              >
                + Add Event
              </button>
            </div>

            <div className="space-y-3">
              {orgEvents.map((evt) => {
                const evtFest = orgFests.find((f) => Number(f.id) === Number(evt.festId));
                const evtCoordIds = (coordinatorAssignments || [])
                  .filter((a) => Number(a.event_id) === Number(evt.id))
                  .map((a) => Number(a.user_id));
                const evtCoords = orgCoordinators.filter((c) => evtCoordIds.includes(Number(c.id)));
                return (
                  <div key={evt.id} className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <img
                        src={resolveBannerUrl(evt.banner, evt.categorySlug || evt.category)}
                        alt={evt.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getFallbackBannerUrl(evt.categorySlug || evt.category);
                        }}
                        className="w-20 h-16 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-200"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-stone-900">{evt.name}</h4>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-bold text-stone-600">{evt.category}</span>
                          {evtFest && (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">Fest: {evtFest.name}</span>
                          )}
                        </div>
                        <span className="text-xs text-stone-500 block mt-0.5">
                          {evt.date} ({evt.startTime} – {evt.endTime}) &bull; {evt.venue}
                        </span>
                        <div className="text-[11px] font-semibold text-[#7C2B3F] mt-1 flex flex-wrap items-center gap-2">
                          <span>{evt.currentParticipants}/{evt.maxParticipants || 200} Registered</span>
                          <span>&bull;</span>
                          <span>{evt.eventType === 'free' ? 'Free' : `Rs. ${evt.ticketPrice}`}</span>
                          <span>&bull;</span>
                          <span className="capitalize">{evt.participationType === 'team' ? `Team (up to ${evt.maxTeamSize})` : 'Individual'}</span>
                          {evtCoords.length > 0 && (
                            <>
                              <span>&bull;</span>
                              <span className="text-stone-600">Coords: {evtCoords.map((c) => c.name).join(', ')}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <select
                        value={evt.visibility || 'public'}
                        onChange={(e) => updateEvent(evt.id, { visibility: e.target.value })}
                        title="Event Visibility"
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${
                          (evt.visibility || 'public') === 'public'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : (evt.visibility === 'unlisted' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-stone-200 border-stone-300 text-stone-700')
                        }`}
                      >
                        <option value="public">Public</option>
                        <option value="unlisted">Unlisted</option>
                        <option value="private">Hidden</option>
                      </select>

                      <select
                        value={evt.status}
                        onChange={(e) => updateEvent(evt.id, { status: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold"
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="registration_open">Registration Open</option>
                        <option value="registration_closed">Registration Closed</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>

                      <button
                        onClick={() => openEditEvent(evt)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>

                      <button
                        onClick={() => navigateTo('event', evt.id.toString())}
                        className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold hover:bg-stone-100 cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete "${evt.name}"? All registrations for this event will also be removed.`)) {
                            deleteEvent(evt.id);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'coordinators' && (
          <CoordinatorManager orgId={currentOrg.id} fests={orgFests} events={orgEvents} />
        )}

        {activeTab === 'attendees' && (
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-stone-900">Event Attendees &amp; Passes</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                  <tr>
                    <th className="py-3 px-4">Attendee</th>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Pass Ref</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-medium">
                  {orgBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <span className="font-bold text-stone-900 block">{b.attendeeName}</span>
                        <span className="text-stone-500 text-[11px]">{b.attendeeEmail}</span>
                      </td>
                      <td className="py-3 px-4 text-stone-800">{b.eventName}</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#7C2B3F]">{b.bookingReference}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                          b.bookingStatus === 'cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : b.checkedIn
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-stone-100 text-stone-600'
                        }`}>
                          {b.bookingStatus === 'cancelled' ? 'Cancelled' : b.checkedIn ? 'Checked In' : 'Confirmed'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {b.bookingStatus !== 'cancelled' && (
                          <button onClick={() => cancelBooking(b.id)} className="text-rose-600 hover:underline font-bold cursor-pointer">
                            Cancel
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

        {activeTab === 'certificates' && (
          <CertificateManager
            currentOrg={currentOrg}
            orgEvents={orgEvents}
            orgBookings={orgBookings}
            orgRequests={orgRequests}
            orgCerts={orgCerts}
          />
        )}

        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-5 max-w-2xl">
            <h3 className="text-base font-bold text-stone-900">Edit Organization Profile &amp; Branding</h3>
            <div className="space-y-4 text-xs">
              {/* University / College Logo Upload */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
                <label className="block font-bold text-stone-800">University / College / Organization Logo</label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-white border border-stone-200 flex items-center justify-center overflow-hidden shrink-0">
                    {profileForm.logo ? (
                      <img src={profileForm.logo} alt="Organization Logo" className="w-full h-full object-contain p-1.5" />
                    ) : (
                      <Building2 className="w-8 h-8 text-stone-300" />
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3.5 py-2 rounded-xl bg-[#7C2B3F] text-white font-bold cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#662233]">
                        <Upload className="w-3.5 h-3.5" /> Upload Logo Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setProfileForm((p) => ({ ...p, logo: url })))}
                        />
                      </label>
                      {profileForm.logo && (
                        <button
                          type="button"
                          onClick={() => setProfileForm((p) => ({ ...p, logo: '' }))}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-stone-600 font-bold hover:bg-stone-100 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={profileForm.logo}
                      onChange={(e) => setProfileForm({ ...profileForm, logo: e.target.value })}
                      placeholder="Or paste logo image URL (https://...)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">University / College / Institution</label>
                <input
                  type="text"
                  value={profileForm.institutionName}
                  onChange={(e) => setProfileForm({ ...profileForm, institutionName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Description</label>
                <textarea
                  rows="3"
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                ></textarea>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={profileForm.contactPerson}
                    onChange={(e) => setProfileForm({ ...profileForm, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Campus / Address</label>
                <input
                  type="text"
                  value={profileForm.address || ''}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>
              <button
                onClick={() => updateOrganization(currentOrg.id, profileForm)}
                className="px-6 py-2.5 rounded-xl bg-[#7C2B3F] text-white font-bold cursor-pointer"
              >
                Save Profile Changes
              </button>
            </div>
          </div>
        )}

        {activeTab === 'emails' && (
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-stone-900">Email Outbox</h3>
              <p className="text-xs text-stone-500">Live SMTP dispatch status for passes and certificates</p>
            </div>
            <div className="space-y-3">
              {(emailLogs || []).map((log) => {
                const isSent = log.status === 'sent' || log.status === 'delivered';
                const isNotConfigured = log.status === 'not_configured';
                return (
                  <div key={log.id} className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <span className="font-bold text-stone-900 block">{log.subject}</span>
                      <span className="text-stone-500 font-mono text-[11px] block">
                        From: {log.from} &rarr; To: <strong className="text-stone-800">{log.to}</strong>
                      </span>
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
                      {!isSent && (
                        <button
                          onClick={() => handleRetryEmail(log.id)}
                          disabled={retryingEmailId === log.id}
                          className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer flex items-center gap-1 disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${retryingEmailId === log.id ? 'animate-spin' : ''}`} />
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </DashboardShell>

      {/* Create Event Modal (with inline Coordinator Selection & Creation) */}
      {createEventOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setCreateEventOpen(false);
                setInlineCoordMode(null);
              }}
              className="absolute top-5 right-5 p-1 rounded-full text-stone-400 hover:text-stone-700 bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {inlineCoordMode === 'event' ? (
              <div className="space-y-4">
                <h3 className="text-lg font-extrabold text-stone-900 font-display">Create Coordinator for This Event</h3>
                <AddCoordinatorForm
                  fests={orgFests}
                  events={orgEvents}
                  onCreated={(newCoord) => {
                    if (newCoord) setNewEventCoordIds((prev) => [...prev, newCoord.id]);
                    setInlineCoordMode(null);
                  }}
                  onCancel={() => setInlineCoordMode(null)}
                />
              </div>
            ) : (
              <form onSubmit={handleCreateEventSubmit} className="space-y-4 text-xs">
                <h3 className="text-xl font-extrabold text-stone-900 font-display">Create &amp; Publish Event</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Event Name *</label>
                    <input
                      type="text"
                      required
                      value={newEventName}
                      onChange={(e) => setNewEventName(e.target.value)}
                      placeholder="Event title"
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Fest (Optional)</label>
                    <select
                      value={newEventFestId}
                      onChange={(e) => setNewEventFestId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="">Standalone Event</option>
                      {orgFests.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Category</label>
                    <select
                      value={newEventCategory}
                      onChange={(e) => setNewEventCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="Technical">Technical</option>
                      <option value="Cultural">Cultural</option>
                      <option value="Workshops">Workshops</option>
                      <option value="Competitions">Competitions</option>
                      <option value="Sports">Sports</option>
                      <option value="Seminars">Seminars</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Ticket Type</label>
                    <select
                      value={newEventType}
                      onChange={(e) => setNewEventType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="free">Free Admission</option>
                      <option value="paid">Paid Ticket</option>
                    </select>
                  </div>
                </div>

                {newEventType === 'paid' && (
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Ticket Price (INR)</label>
                    <input
                      type="number"
                      min="1"
                      value={newEventPrice}
                      onChange={(e) => setNewEventPrice(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Event Date</label>
                    <input
                      type="text"
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Venue</label>
                    <input
                      type="text"
                      value={newEventVenue}
                      onChange={(e) => setNewEventVenue(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Start Time</label>
                    <input
                      type="text"
                      value={newEventStartTime}
                      onChange={(e) => setNewEventStartTime(e.target.value)}
                      placeholder="10:00 AM"
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">End Time</label>
                    <input
                      type="text"
                      value={newEventEndTime}
                      onChange={(e) => setNewEventEndTime(e.target.value)}
                      placeholder="05:00 PM"
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Max Capacity</label>
                    <input
                      type="number"
                      min="1"
                      value={newEventMaxParticipants}
                      onChange={(e) => setNewEventMaxParticipants(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Participation Mode</label>
                    <select
                      value={newEventParticipationType}
                      onChange={(e) => setNewEventParticipationType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="individual">Individual Registration</option>
                      <option value="team">Team Registration</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Visibility</label>
                    <select
                      value={newEventVisibility}
                      onChange={(e) => setNewEventVisibility(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="public">Public (Visible on Explore &amp; Home)</option>
                      <option value="unlisted">Unlisted (Direct Link Only)</option>
                      <option value="private">Hidden / Private</option>
                    </select>
                  </div>
                  {newEventParticipationType === 'team' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-stone-700 mb-1">Min / Team</label>
                        <input
                          type="number"
                          min="1"
                          value={newEventMinTeamSize}
                          onChange={(e) => setNewEventMinTeamSize(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-stone-700 mb-1">Max / Team</label>
                        <input
                          type="number"
                          min={newEventMinTeamSize || 1}
                          value={newEventMaxTeamSize}
                          onChange={(e) => setNewEventMaxTeamSize(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                        />
                      </div>
                    </div>
                  ) : (
                    <div />
                  )}
                </div>

                {/* Event Thumbnail / Banner Upload */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#7C2B3F]" /> Event Thumbnail / Banner
                    </span>
                    <label className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 font-bold cursor-pointer inline-flex items-center gap-1.5 hover:bg-stone-100">
                      <Upload className="w-3 h-3" /> Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setNewEventBanner(url))}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={newEventBanner}
                    onChange={(e) => setNewEventBanner(e.target.value)}
                    placeholder="Or paste banner image URL (https://...)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                  />
                  {newEventBanner && (
                    <img src={resolveBannerUrl(newEventBanner, newEventCategory)} alt="Event Banner Preview" className="w-full h-28 object-cover rounded-xl border border-stone-200" />
                  )}
                </div>

                {/* Assign Coordinators + Create Inline */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700">Assign Coordinators</span>
                    <button
                      type="button"
                      onClick={() => setInlineCoordMode('event')}
                      className="text-[#7C2B3F] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Create New Coordinator
                    </button>
                  </div>
                  {orgCoordinators.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                      {orgCoordinators.map((c) => (
                        <label key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newEventCoordIds.includes(c.id)}
                            onChange={(e) =>
                              setNewEventCoordIds((prev) =>
                                e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                              )
                            }
                            className="accent-[#7C2B3F]"
                          />
                          <span className="truncate font-medium">{c.name}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-stone-400">No coordinators yet. Create one above.</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Description</label>
                  <textarea
                    rows="3"
                    value={newEventDescription}
                    onChange={(e) => setNewEventDescription(e.target.value)}
                    placeholder="Event schedule and overview..."
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  ></textarea>
                </div>

                <button type="submit" className="w-full py-3 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-sm shadow-md cursor-pointer">
                  Publish Event
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Create Fest Modal (with inline Coordinator Selection & Creation) */}
      {createFestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setCreateFestOpen(false);
                setInlineCoordMode(null);
              }}
              className="absolute top-5 right-5 p-1 rounded-full text-stone-400 hover:text-stone-700 bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {inlineCoordMode === 'fest' ? (
              <div className="space-y-4">
                <h3 className="text-lg font-extrabold text-stone-900 font-display">Create Coordinator for This Fest</h3>
                <AddCoordinatorForm
                  fests={orgFests}
                  events={orgEvents}
                  onCreated={(newCoord) => {
                    if (newCoord) setNewFest((prev) => ({ ...prev, coordinatorIds: [...prev.coordinatorIds, newCoord.id] }));
                    setInlineCoordMode(null);
                  }}
                  onCancel={() => setInlineCoordMode(null)}
                />
              </div>
            ) : (
              <form onSubmit={handleCreateFestSubmit} className="space-y-4 text-xs">
                <h3 className="text-xl font-extrabold text-stone-900 font-display">Create Fest</h3>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Fest Name *</label>
                  <input
                    type="text"
                    required
                    value={newFest.name}
                    onChange={(e) => setNewFest({ ...newFest, name: e.target.value })}
                    placeholder="Annual Tech & Cultural Fest"
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Start Date</label>
                    <input
                      type="text"
                      value={newFest.startDate}
                      onChange={(e) => setNewFest({ ...newFest, startDate: e.target.value })}
                      placeholder="Dec 10, 2026"
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">End Date</label>
                    <input
                      type="text"
                      value={newFest.endDate}
                      onChange={(e) => setNewFest({ ...newFest, endDate: e.target.value })}
                      placeholder="Dec 12, 2026"
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Venue</label>
                  <input
                    type="text"
                    value={newFest.venue}
                    onChange={(e) => setNewFest({ ...newFest, venue: e.target.value })}
                    placeholder="Main Campus"
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#7C2B3F]" /> Fest Main Thumbnail / Banner
                    </span>
                    <label className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 font-bold cursor-pointer inline-flex items-center gap-1.5 hover:bg-stone-100">
                      <Upload className="w-3 h-3" /> Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setNewFest((p) => ({ ...p, banner: url })))}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={newFest.banner}
                    onChange={(e) => setNewFest({ ...newFest, banner: e.target.value })}
                    placeholder="Or paste fest thumbnail URL (https://...)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                  />
                  {newFest.banner && (
                    <img src={newFest.banner} alt="Fest Thumbnail Preview" className="w-full h-28 object-cover rounded-xl border border-stone-200" />
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700">Assign Fest Coordinators</span>
                    <button
                      type="button"
                      onClick={() => setInlineCoordMode('fest')}
                      className="text-[#7C2B3F] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Create New Coordinator
                    </button>
                  </div>
                  {orgCoordinators.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                      {orgCoordinators.map((c) => (
                        <label key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newFest.coordinatorIds.includes(c.id)}
                            onChange={(e) =>
                              setNewFest((prev) => ({
                                ...prev,
                                coordinatorIds: e.target.checked
                                  ? [...prev.coordinatorIds, c.id]
                                  : prev.coordinatorIds.filter((id) => id !== c.id)
                              }))
                            }
                            className="accent-[#7C2B3F]"
                          />
                          <span className="truncate font-medium">{c.name}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-stone-400">No coordinators yet.</p>
                  )}
                </div>

                <button type="submit" className="w-full py-3 rounded-xl bg-[#7C2B3F] text-white font-bold text-sm cursor-pointer">
                  Create Fest
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit & Manage Fest Modal */}
      {editingFest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setEditingFest(null);
                setInlineCoordMode(null);
              }}
              className="absolute top-5 right-5 p-1 rounded-full text-stone-400 hover:text-stone-700 bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {inlineCoordMode === 'edit_fest' ? (
              <div className="space-y-4">
                <h3 className="text-lg font-extrabold text-stone-900 font-display">Create Coordinator for {editingFest.name}</h3>
                <AddCoordinatorForm
                  fests={orgFests}
                  events={orgEvents}
                  onCreated={(newCoord) => {
                    if (newCoord) {
                      setEditingFest((prev) => ({
                        ...prev,
                        coordinatorIds: [...(prev.coordinatorIds || []), Number(newCoord.id)]
                      }));
                    }
                    setInlineCoordMode(null);
                  }}
                  onCancel={() => setInlineCoordMode(null)}
                />
              </div>
            ) : (
              <form onSubmit={handleUpdateFestSubmit} className="space-y-4 text-xs">
                <h3 className="text-xl font-extrabold text-stone-900 font-display">Edit &amp; Manage Fest</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-stone-700 mb-1">Fest Name *</label>
                    <input
                      type="text"
                      required
                      value={editingFest.name}
                      onChange={(e) => setEditingFest({ ...editingFest, name: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Status</label>
                    <select
                      value={editingFest.status}
                      onChange={(e) => setEditingFest({ ...editingFest, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Start Date</label>
                    <input
                      type="text"
                      value={editingFest.startDate}
                      onChange={(e) => setEditingFest({ ...editingFest, startDate: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">End Date</label>
                    <input
                      type="text"
                      value={editingFest.endDate}
                      onChange={(e) => setEditingFest({ ...editingFest, endDate: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Venue</label>
                  <input
                    type="text"
                    value={editingFest.venue}
                    onChange={(e) => setEditingFest({ ...editingFest, venue: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#7C2B3F]" /> Fest Main Thumbnail / Banner
                    </span>
                    <label className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 font-bold cursor-pointer inline-flex items-center gap-1.5 hover:bg-stone-100">
                      <Upload className="w-3 h-3" /> Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setEditingFest((p) => ({ ...p, banner: url })))}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={editingFest.banner || ''}
                    onChange={(e) => setEditingFest({ ...editingFest, banner: e.target.value })}
                    placeholder="Or paste fest thumbnail URL (https://...)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                  />
                  {editingFest.banner && (
                    <img src={editingFest.banner} alt="Fest Thumbnail Preview" className="w-full h-28 object-cover rounded-xl border border-stone-200" />
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editingFest.description}
                    onChange={(e) => setEditingFest({ ...editingFest, description: e.target.value })}
                    placeholder="Brief fest overview..."
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700">Assigned Fest Coordinators</span>
                    <button
                      type="button"
                      onClick={() => setInlineCoordMode('edit_fest')}
                      className="text-[#7C2B3F] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Create New Coordinator
                    </button>
                  </div>
                  {orgCoordinators.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                      {orgCoordinators.map((c) => (
                        <label key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(editingFest.coordinatorIds || []).includes(Number(c.id))}
                            onChange={(e) =>
                              setEditingFest((prev) => ({
                                ...prev,
                                coordinatorIds: e.target.checked
                                  ? [...(prev.coordinatorIds || []), Number(c.id)]
                                  : (prev.coordinatorIds || []).filter((id) => Number(id) !== Number(c.id))
                              }))
                            }
                            className="accent-[#7C2B3F]"
                          />
                          <span className="truncate font-medium">{c.name}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-stone-400">No coordinators yet.</p>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                  <span className="font-bold text-stone-700 block">Linked Events</span>
                  {(() => {
                    const modalLinked = orgEvents.filter((ev) => Number(ev.festId) === Number(editingFest.id));
                    const modalLinkable = orgEvents
                      .filter((ev) => Number(ev.festId) !== Number(editingFest.id))
                      .sort((a, b) => Number(Boolean(a.festId)) - Number(Boolean(b.festId)));
                    return (
                      <>
                        {modalLinked.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {modalLinked.map((ev) => (
                              <span
                                key={ev.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7EBEF] text-[#7C2B3F] font-semibold"
                              >
                                <span>{ev.name}</span>
                                <button
                                  type="button"
                                  onClick={() => updateEvent(ev.id, { festId: null })}
                                  title={`Unlink ${ev.name}`}
                                  className="text-[#7C2B3F]/70 hover:text-[#7C2B3F] cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-stone-400">No events linked yet.</p>
                        )}
                        {modalLinkable.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => {
                              const selectedId = Number(e.target.value);
                              if (selectedId) updateEvent(selectedId, { festId: editingFest.id });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 focus:outline-none focus:border-[#7C2B3F] cursor-pointer"
                          >
                            <option value="">Link existing event to {editingFest.name}...</option>
                            {modalLinkable.map((ev) => {
                              const otherFest = orgFests.find((of) => Number(of.id) === Number(ev.festId));
                              return (
                                <option key={ev.id} value={ev.id}>
                                  {ev.name}{ev.date ? ` (${ev.date})` : ''}{otherFest ? ` - Currently in ${otherFest.name}` : ''}
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </>
                    );
                  })()}
                </div>

                <button type="submit" className="w-full py-3 rounded-xl bg-[#7C2B3F] text-white font-bold text-sm cursor-pointer">
                  Save Fest Changes
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit & Manage Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setEditingEvent(null);
                setInlineCoordMode(null);
              }}
              className="absolute top-5 right-5 p-1 rounded-full text-stone-400 hover:text-stone-700 bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {inlineCoordMode === 'edit_event' ? (
              <div className="space-y-4">
                <h3 className="text-lg font-extrabold text-stone-900 font-display">Create Coordinator for {editingEvent.name}</h3>
                <AddCoordinatorForm
                  fests={orgFests}
                  events={orgEvents}
                  onCreated={(newCoord) => {
                    if (newCoord) {
                      setEditingEvent((prev) => ({
                        ...prev,
                        coordinatorIds: [...(prev.coordinatorIds || []), Number(newCoord.id)]
                      }));
                    }
                    setInlineCoordMode(null);
                  }}
                  onCancel={() => setInlineCoordMode(null)}
                />
              </div>
            ) : (
              <form onSubmit={handleUpdateEventSubmit} className="space-y-4 text-xs">
                <h3 className="text-xl font-extrabold text-stone-900 font-display">Edit &amp; Manage Event</h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-stone-700 mb-1">Event Name *</label>
                    <input
                      type="text"
                      required
                      value={editingEvent.name}
                      onChange={(e) => setEditingEvent({ ...editingEvent, name: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Status</label>
                    <select
                      value={editingEvent.status}
                      onChange={(e) => setEditingEvent({ ...editingEvent, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="registration_open">Registration Open</option>
                      <option value="registration_closed">Registration Closed</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Event Visibility</label>
                  <select
                    value={editingEvent.visibility || 'public'}
                    onChange={(e) => setEditingEvent({ ...editingEvent, visibility: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                  >
                    <option value="public">Public (Listed in Explore &amp; Home)</option>
                    <option value="unlisted">Unlisted (Accessible via Direct Link Only)</option>
                    <option value="private">Hidden / Private (Only Visible to Staff)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Fest</label>
                    <select
                      value={editingEvent.festId}
                      onChange={(e) => setEditingEvent({ ...editingEvent, festId: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="">Standalone Event</option>
                      {orgFests.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Category</label>
                    <select
                      value={editingEvent.category}
                      onChange={(e) => setEditingEvent({ ...editingEvent, category: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="Technical">Technical</option>
                      <option value="Cultural">Cultural</option>
                      <option value="Workshops">Workshops</option>
                      <option value="Competitions">Competitions</option>
                      <option value="Sports">Sports</option>
                      <option value="Seminars">Seminars</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Ticket Type</label>
                    <select
                      value={editingEvent.eventType}
                      onChange={(e) => setEditingEvent({ ...editingEvent, eventType: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="free">Free Admission</option>
                      <option value="paid">Paid Ticket</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {editingEvent.eventType === 'paid' && (
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Ticket Price (INR)</label>
                      <input
                        type="number"
                        min="1"
                        value={editingEvent.ticketPrice}
                        onChange={(e) => setEditingEvent({ ...editingEvent, ticketPrice: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Participation Mode</label>
                    <select
                      value={editingEvent.participationType}
                      onChange={(e) => setEditingEvent({ ...editingEvent, participationType: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    >
                      <option value="individual">Individual</option>
                      <option value="team">Team</option>
                    </select>
                  </div>
                  {editingEvent.participationType === 'team' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-stone-700 mb-1">Min / Team</label>
                        <input
                          type="number"
                          min="1"
                          value={editingEvent.minTeamSize || 2}
                          onChange={(e) => setEditingEvent({ ...editingEvent, minTeamSize: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-stone-700 mb-1">Max / Team</label>
                        <input
                          type="number"
                          min={editingEvent.minTeamSize || 1}
                          value={editingEvent.maxTeamSize}
                          onChange={(e) => setEditingEvent({ ...editingEvent, maxTeamSize: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Date</label>
                    <input
                      type="text"
                      value={editingEvent.date}
                      onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Start Time</label>
                    <input
                      type="text"
                      value={editingEvent.startTime}
                      onChange={(e) => setEditingEvent({ ...editingEvent, startTime: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">End Time</label>
                    <input
                      type="text"
                      value={editingEvent.endTime}
                      onChange={(e) => setEditingEvent({ ...editingEvent, endTime: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Max Capacity</label>
                    <input
                      type="number"
                      min="1"
                      value={editingEvent.maxParticipants}
                      onChange={(e) => setEditingEvent({ ...editingEvent, maxParticipants: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Venue</label>
                  <input
                    type="text"
                    value={editingEvent.venue}
                    onChange={(e) => setEditingEvent({ ...editingEvent, venue: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>

                {/* Event Thumbnail / Banner Upload */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#7C2B3F]" /> Event Thumbnail / Banner
                    </span>
                    <label className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 font-bold cursor-pointer inline-flex items-center gap-1.5 hover:bg-stone-100">
                      <Upload className="w-3 h-3" /> Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setEditingEvent((prev) => ({ ...prev, banner: url })))}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={editingEvent.banner}
                    onChange={(e) => setEditingEvent({ ...editingEvent, banner: e.target.value })}
                    placeholder="Or paste banner image URL (https://...)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                  />
                  {editingEvent.banner && (
                    <img src={resolveBannerUrl(editingEvent.banner, editingEvent.category)} alt="Event Banner Preview" className="w-full h-32 object-cover rounded-xl border border-stone-200" />
                  )}
                </div>

                {/* Assigned Event Coordinators */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700">Assigned Event Coordinators</span>
                    <button
                      type="button"
                      onClick={() => setInlineCoordMode('edit_event')}
                      className="text-[#7C2B3F] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Create New Coordinator
                    </button>
                  </div>
                  {orgCoordinators.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                      {orgCoordinators.map((c) => (
                        <label key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(editingEvent.coordinatorIds || []).includes(Number(c.id))}
                            onChange={(e) =>
                              setEditingEvent((prev) => ({
                                ...prev,
                                coordinatorIds: e.target.checked
                                  ? [...(prev.coordinatorIds || []), Number(c.id)]
                                  : (prev.coordinatorIds || []).filter((id) => Number(id) !== Number(c.id))
                              }))
                            }
                            className="accent-[#7C2B3F]"
                          />
                          <span className="truncate font-medium">{c.name}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-stone-400">No coordinators yet.</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Description</label>
                  <textarea
                    rows="3"
                    value={editingEvent.description}
                    onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  ></textarea>
                </div>

                <button type="submit" className="w-full py-3 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-sm shadow-md cursor-pointer">
                  Save Event Changes
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
