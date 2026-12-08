import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  QrCode,
  Search,
  CheckCircle2,
  XCircle,
  Award,
  Users,
  Send,
  Plus,
  Trash2,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Calendar
} from 'lucide-react';
import QrScannerBox from '../../components/common/QrScannerBox';
import DashboardShell from '../../components/common/DashboardShell';
import CertificatePreviewModal from '../../components/common/CertificatePreviewModal';
import { downloadCertificatePdf, downloadCertificatePng } from '../../utils/certificateRenderer';

export default function CoordinatorDashboard() {
  const {
    currentUser,
    events,
    fests,
    bookings,
    certificates,
    certificateRequests,
    coordinatorAssignments,
    checkInAttendee,
    submitCertificateRequest
  } = useApp();

  const [activeTab, setActiveTab] = useState('scanner');
  const [bookingCode, setBookingCode] = useState('');
  const [searchedAttendee, setSearchedAttendee] = useState(null);
  const [scanMessage, setScanMessage] = useState(null);
  const [previewCert, setPreviewCert] = useState(null);

  // Strictly scope events to coordinator's assigned fests & events
  const assignedEvents = useMemo(() => {
    if (!currentUser) return [];
    const myAssigns = (coordinatorAssignments || []).filter((a) => Number(a.user_id) === Number(currentUser.id));
    const festIds = myAssigns.map((a) => a.fest_id).filter(Boolean).map(Number);
    const eventIds = myAssigns.map((a) => a.event_id).filter(Boolean).map(Number);
    return events.filter(
      (ev) => eventIds.includes(Number(ev.id)) || (ev.festId && festIds.includes(Number(ev.festId)))
    );
  }, [currentUser, coordinatorAssignments, events]);

  const [selectedEventId, setSelectedEventId] = useState(() => assignedEvents[0]?.id || '');
  const [recipients, setRecipients] = useState([
    { name: '', email: '', award: 'First Place Winner', rank: 'Rank #1', rankPosition: 1 }
  ]);

  const targetEvent =
    assignedEvents.find((e) => Number(e.id) === Number(selectedEventId)) || assignedEvents[0] || null;

  const eventBookings = targetEvent
    ? bookings.filter((b) => Number(b.eventId) === Number(targetEvent.id) && b.bookingStatus !== 'cancelled')
    : [];
  const checkedInCount = eventBookings.filter((b) => b.checkedIn).length;
  const attendancePercentage =
    eventBookings.length > 0 ? Math.round((checkedInCount / eventBookings.length) * 100) : 0;

  const eventCerts = targetEvent
    ? certificates.filter((c) => Number(c.eventId) === Number(targetEvent.id) && ['issued', 'sent'].includes(c.status))
    : [];

  const performLookup = (rawInput) => {
    const term = (rawInput ?? bookingCode).trim().toUpperCase();
    if (!term) return;

    const found = eventBookings.find(
      (b) =>
        b.bookingReference.toUpperCase() === term ||
        term.includes(b.bookingReference.toUpperCase()) ||
        term.includes(b.qrToken.toUpperCase()) ||
        b.qrToken.toUpperCase().includes(term) ||
        b.attendeeEmail.toUpperCase() === term
    );

    if (found) {
      setSearchedAttendee(found);
      setScanMessage(null);
    } else {
      setSearchedAttendee(null);
      setScanMessage({ type: 'error', text: 'Pass reference not found for your assigned event.' });
    }
  };

  const handleLookup = (e) => {
    e?.preventDefault();
    performLookup(bookingCode);
  };

  const handleConfirmCheckin = async () => {
    if (!searchedAttendee) return;
    const ok = await checkInAttendee(searchedAttendee.id);
    if (ok) {
      setSearchedAttendee((prev) => ({ ...prev, checkedIn: true, checkedInAt: 'Just now' }));
      setScanMessage({ type: 'success', text: `Verified! ${searchedAttendee.attendeeName} checked in successfully.` });
    } else {
      setScanMessage({ type: 'error', text: 'Duplicate check-in blocked: Attendee was already checked in.' });
    }
  };

  const handleExportCsv = () => {
    if (!targetEvent) return;
    const headers = ['Booking Reference', 'Attendee Name', 'Email', 'Institution', 'Status', 'Checked In At'];
    const rows = eventBookings.map((b) => [
      b.bookingReference,
      `"${b.attendeeName}"`,
      b.attendeeEmail,
      `"${b.institution || ''}"`,
      b.checkedIn ? 'Checked In' : 'Not Attended',
      `"${b.checkedInAt || '-'}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${targetEvent.slug || 'attendance'}-roster.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleWinnerSubmit = async (e) => {
    e.preventDefault();
    if (!targetEvent) return;
    const validRecipients = recipients.filter((r) => r.name.trim() && r.email.trim());
    if (validRecipients.length === 0) return;

    await submitCertificateRequest({
      eventId: targetEvent.id,
      eventName: targetEvent.name,
      organizationId: targetEvent.organizationId,
      recipients: validRecipients
    });

    setRecipients([{ name: '', email: '', award: 'First Place Winner', rank: 'Rank #1', rankPosition: 1 }]);
  };

  const navItems = [
    { id: 'scanner', label: 'Live QR Scanner', icon: QrCode },
    { id: 'attendance', label: 'Attendance Sheet', icon: Users, badge: `${checkedInCount}/${eventBookings.length}` },
    { id: 'submit_cert', label: 'Results & Submissions', icon: Award },
    { id: 'issued_certs', label: 'Authorized Certificates', icon: FileText, badge: eventCerts.length }
  ];

  return (
    <DashboardShell
      roleLabel={currentUser?.role === 'fest_coordinator' ? 'Fest Coordinator' : 'Coordinator'}
      roleColorClass="bg-indigo-100 text-indigo-800"
      title={currentUser?.name || 'Coordinator'}
      subtitle={`${assignedEvents.length} assigned event(s)`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      sidebarFooter={
        assignedEvents.length > 0 ? (
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
              Assigned Event
            </label>
            <select
              value={targetEvent?.id || ''}
              onChange={(e) => {
                setSelectedEventId(Number(e.target.value));
                setSearchedAttendee(null);
                setScanMessage(null);
              }}
              className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold"
            >
              {assignedEvents.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.name}
                </option>
              ))}
            </select>
          </div>
        ) : null
      }
      headerAction={
        <>
          <div>
            <h1 className="text-lg font-extrabold text-stone-900 font-display">Coordinator Operations Hub</h1>
            <p className="text-xs text-stone-500">
              {targetEvent ? (
                <>Managing: <strong>{targetEvent.name}</strong></>
              ) : (
                'No fests or events assigned to your account yet.'
              )}
            </p>
          </div>
          {targetEvent && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              Turnout: {checkedInCount}/{eventBookings.length} ({attendancePercentage}%)
            </span>
          )}
        </>
      }
    >
      {!targetEvent ? (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-12 text-center space-y-2">
          <Calendar className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="text-base font-bold text-stone-800">No Assigned Events</h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Your Organization Admin has not assigned any fests or events to your coordinator account yet.
          </p>
        </div>
      ) : (
        <>
          {activeTab === 'scanner' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-stone-900">Pass Verification &amp; Admission</h3>
                  <p className="text-xs text-stone-500">Scan QR pass with camera, upload a pass image, or enter booking reference code</p>
                </div>

                <QrScannerBox
                  onScanSuccess={(decodedText) => {
                    setBookingCode(decodedText);
                    performLookup(decodedText);
                  }}
                />

                <form onSubmit={handleLookup} className="flex gap-2 pt-2 border-t border-stone-100">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-4 top-3.5 text-stone-400" />
                    <input
                      type="text"
                      value={bookingCode}
                      onChange={(e) => setBookingCode(e.target.value)}
                      placeholder="Enter Booking ID, QR Payload, or Email"
                      className="w-full pl-11 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-xs shadow-md cursor-pointer"
                  >
                    Lookup Pass
                  </button>
                </form>

                {scanMessage && (
                  <div className={`p-4 rounded-2xl text-xs flex items-center gap-2 ${scanMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}>
                    {scanMessage.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    )}
                    <span className="font-semibold">{scanMessage.text}</span>
                  </div>
                )}

                {searchedAttendee && (
                  <div className="p-6 rounded-3xl bg-stone-50 border border-stone-200/80 space-y-4 animate-fade-in">
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200/60">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Attendee Name</span>
                        <h4 className="text-base font-bold text-stone-900">{searchedAttendee.attendeeName}</h4>
                        <span className="text-xs text-stone-500">{searchedAttendee.attendeeEmail}</span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${searchedAttendee.checkedIn
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                        {searchedAttendee.checkedIn ? 'Already Checked In' : 'Ready to Check In'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-stone-400 block">Event</span>
                        <span className="font-semibold text-stone-800">{searchedAttendee.eventName}</span>
                      </div>
                      <div>
                        <span className="text-stone-400 block">Ticket Type</span>
                        <span className="font-semibold text-[#7C2B3F]">{searchedAttendee.ticketType}</span>
                      </div>
                    </div>

                    {!searchedAttendee.checkedIn ? (
                      <button
                        onClick={handleConfirmCheckin}
                        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirm Live Admission Check-In</span>
                      </button>
                    ) : (
                      <div className="text-center text-xs text-emerald-700 font-semibold py-1">
                        &#10003; Verified at gate ({searchedAttendee.checkedInAt})
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-6">
                <h3 className="text-sm font-bold text-stone-900 pb-3 border-b border-stone-100">Live Attendance Stats</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Total Registered</span>
                    <span className="font-bold text-stone-900">{eventBookings.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Checked In</span>
                    <span className="font-bold text-emerald-600">{checkedInCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Not Attended</span>
                    <span className="font-bold text-stone-700">{eventBookings.length - checkedInCount}</span>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span>Attendance %</span>
                      <span className="text-[#7C2B3F]">{attendancePercentage}%</span>
                    </div>
                    <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-[#7C2B3F] h-full rounded-full transition-all" style={{ width: `${attendancePercentage}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-stone-900">Attendance Roster &bull; {targetEvent.name}</h3>
                <button
                  onClick={handleExportCsv}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                    <tr>
                      <th className="py-3 px-4">Attendee</th>
                      <th className="py-3 px-4">Pass Reference</th>
                      <th className="py-3 px-4">Check-In Status</th>
                      <th className="py-3 px-4 text-right">Manual Check-In</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-medium">
                    {eventBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4">
                          <span className="font-bold text-stone-900 block">{b.attendeeName}</span>
                          <span className="text-stone-500 text-[11px]">{b.attendeeEmail}</span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#7C2B3F]">{b.bookingReference}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${b.checkedIn ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'
                            }`}>
                            {b.checkedIn ? `Checked In (${b.checkedInAt})` : 'Not Checked In'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {!b.checkedIn ? (
                            <button
                              onClick={() => checkInAttendee(b.id)}
                              className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 cursor-pointer"
                            >
                              Mark Attended
                            </button>
                          ) : (
                            <span className="text-emerald-700 font-bold text-xs">&#10003; Checked In</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'submit_cert' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">
                      Submit Winners for Administrative Certificate Approval
                    </h3>
                    <p className="text-xs text-stone-500">
                      Enter winners for <strong>{targetEvent.name}</strong> or fetch directly from registered participants ({eventBookings.length} registered, {checkedInCount} checked in).
                    </p>
                  </div>
                  {eventBookings.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {checkedInCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const checkedInList = eventBookings.filter((b) => b.checkedIn);
                            setRecipients(
                              checkedInList.map((b, i) => ({
                                name: b.attendeeName,
                                email: b.attendeeEmail,
                                award: 'Certificate of Participation',
                                rank: `Participant #${i + 1}`,
                                rankPosition: i + 1
                              }))
                            );
                          }}
                          className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          <Users className="w-3.5 h-3.5" />
                          Load Checked-In ({checkedInCount})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRecipients(
                            eventBookings.map((b, i) => ({
                              name: b.attendeeName,
                              email: b.attendeeEmail,
                              award: 'Certificate of Participation',
                              rank: `Participant #${i + 1}`,
                              rankPosition: i + 1
                            }))
                          );
                        }}
                        className="px-3 py-2 rounded-xl bg-stone-100 border border-stone-200 text-stone-700 text-xs font-bold hover:bg-stone-200 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Load All Participants ({eventBookings.length})
                      </button>
                    </div>
                  )}
                </div>

                <form onSubmit={handleWinnerSubmit} className="space-y-4">
                  {recipients.map((rec, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#7C2B3F] uppercase tracking-wider">Recipient #{idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <select
                            value=""
                            onChange={(e) => {
                              const selected = eventBookings.find((b) => String(b.id) === e.target.value);
                              if (!selected) return;
                              setRecipients((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, name: selected.attendeeName, email: selected.attendeeEmail }
                                    : item
                                )
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-white border border-stone-200 text-[11px] font-semibold text-stone-700 cursor-pointer max-w-[240px]"
                          >
                            <option value="">
                              {eventBookings.length > 0
                                ? 'Fetch from Participants...'
                                : 'No registered participants yet'}
                            </option>
                            {eventBookings.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.attendeeName} ({b.attendeeEmail}){b.checkedIn ? ' - Checked In' : ''}
                              </option>
                            ))}
                          </select>
                          {recipients.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setRecipients(recipients.filter((_, i) => i !== idx))}
                              className="text-rose-600 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">Recipient Name *</label>
                          <input
                            type="text"
                            required
                            value={rec.name}
                            onChange={(e) => {
                              const copy = [...recipients];
                              copy[idx].name = e.target.value;
                              setRecipients(copy);
                            }}
                            placeholder="Recipient full name"
                            className="w-full px-3 py-2 bg-white rounded-xl border border-stone-200 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">Email Address *</label>
                          <input
                            type="email"
                            required
                            value={rec.email}
                            onChange={(e) => {
                              const copy = [...recipients];
                              copy[idx].email = e.target.value;
                              setRecipients(copy);
                            }}
                            placeholder="recipient@example.com"
                            className="w-full px-3 py-2 bg-white rounded-xl border border-stone-200 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">Award / Title</label>
                          <input
                            type="text"
                            value={rec.award}
                            onChange={(e) => {
                              const copy = [...recipients];
                              copy[idx].award = e.target.value;
                              setRecipients(copy);
                            }}
                            className="w-full px-3 py-2 bg-white rounded-xl border border-stone-200 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">Rank Badge</label>
                          <input
                            type="text"
                            value={rec.rank}
                            onChange={(e) => {
                              const copy = [...recipients];
                              copy[idx].rank = e.target.value;
                              setRecipients(copy);
                            }}
                            className="w-full px-3 py-2 bg-white rounded-xl border border-stone-200 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextRank = recipients.length + 1;
                        setRecipients([
                          ...recipients,
                          {
                            name: '',
                            email: '',
                            award: nextRank === 2 ? 'Second Place Winner' : nextRank === 3 ? 'Third Place Winner' : 'Certificate of Merit',
                            rank: `Rank #${nextRank}`,
                            rankPosition: nextRank
                          }
                        ]);
                      }}
                      className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Another Winner</span>
                    </button>

                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit to Org Admin</span>
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-3">
                <h3 className="text-sm font-bold text-stone-900">Submitted Certificate Batches</h3>
                {certificateRequests.map((req) => (
                  <div key={req.id} className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-stone-900 block">{req.eventName}</span>
                      <span className="text-stone-500">{req.recipients.length} recipient(s) &bull; Submitted {req.submittedAt}</span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : req.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'issued_certs' && (
            <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
              <h3 className="text-sm font-bold text-stone-900">Authorized Event Certificates ({eventCerts.length})</h3>
              {eventCerts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                      <tr>
                        <th className="py-3 px-4">Recipient</th>
                        <th className="py-3 px-4">Achievement</th>
                        <th className="py-3 px-4">Certificate ID</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {eventCerts.map((c) => (
                        <tr key={c.id} className="hover:bg-stone-50/70">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-stone-900 block">{c.recipientName}</span>
                            <span className="text-stone-500 text-[11px]">{c.recipientEmail}</span>
                          </td>
                          <td className="py-3.5 px-4 text-stone-700">{c.achievement}</td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-stone-500">{c.certificateNumber}</td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setPreviewCert(c)}
                                className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> Preview Certificate
                              </button>
                              <button
                                onClick={() => downloadCertificatePdf(c)}
                                title="Download PDF"
                                className="p-1.5 rounded-lg bg-[#F7EBEF] text-[#7C2B3F] hover:bg-[#7C2B3F] hover:text-white cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => downloadCertificatePng(c)}
                                title="Download PNG"
                                className="p-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-900 hover:text-white cursor-pointer"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-stone-500 py-6 text-center">No issued certificates for this event yet.</p>
              )}
            </div>
          )}
        </>
      )}

      <CertificatePreviewModal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        certificate={previewCert}
      />
    </DashboardShell>
  );
}
