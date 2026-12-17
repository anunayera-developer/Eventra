import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Award,
  Eye,
  Download,
  Calendar,
  Building2,
  Sparkles,
  Lock,
  Ticket,
  CheckCircle2,
  Clock,
  CreditCard,
  QrCode,
  Users,
  X,
  AlertCircle,
  Loader2,
  MapPin,
  ArrowRight
} from 'lucide-react';
import CertificatePreviewModal from '../../components/common/CertificatePreviewModal';
import QrCodeViewer from '../../components/common/QrCodeViewer';
import { downloadCertificatePdf } from '../../utils/certificateRenderer';

export default function MyCertificatesView() {
  const {
    currentUser,
    certificates,
    bookings,
    events,
    fests,
    organizations,
    payBooking,
    cancelBooking,
    navigateTo
  } = useApp();

  const [activeTab, setActiveTab] = useState('registrations');
  const [previewCert, setPreviewCert] = useState(null);
  const [passModalBooking, setPassModalBooking] = useState(null);
  const [payModalBooking, setPayModalBooking] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paying, setPaying] = useState(false);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4 animate-fade-in">
        <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-extrabold text-stone-900 font-display">Participant Sign In Required</h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Sign in or create a participant account to track your event registrations, complete pending payments, view QR passes, and download achieved certificates.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={() => navigateTo('login')}
            className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer"
          >
            Sign In / Participant Sign Up
          </button>
          <button
            onClick={() => navigateTo('explore')}
            className="px-5 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 text-xs font-bold cursor-pointer"
          >
            Explore Events
          </button>
        </div>
      </div>
    );
  }

  const myEmail = (currentUser.email || '').toLowerCase();
  const myBookings = bookings.filter((b) => (b.attendeeEmail || '').toLowerCase() === myEmail);
  const myCerts = certificates.filter(
    (c) => (c.recipientEmail || '').toLowerCase() === myEmail && ['issued', 'sent'].includes(c.status)
  );

  const pendingPayments = myBookings.filter(
    (b) => b.paymentStatus === 'pending' && b.bookingStatus !== 'cancelled'
  );
  const pendingTotal = pendingPayments.reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const checkedInCount = myBookings.filter((b) => b.checkedIn).length;

  const handleCompletePayment = async (e) => {
    e.preventDefault();
    if (!payModalBooking) return;
    setPaying(true);
    const updated = await payBooking(payModalBooking.id);
    setPaying(false);
    if (updated) {
      setPayModalBooking(null);
      setPassModalBooking(updated);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-stone-200/80 shadow-sm">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#7C2B3F]">
            Participant Hub
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display mt-1">
            Welcome, {currentUser.name}
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Track registration status, complete pending payments, manage passes, and download achieved certificates for{' '}
            <strong className="text-stone-700">{currentUser.email}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigateTo('explore')}
            className="px-4 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#5E2030] cursor-pointer"
          >
            Browse Events <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Registrations</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{myBookings.length}</p>
          <p className="text-[11px] text-stone-500 mt-0.5">Active & past bookings</p>
        </div>
        <div className={`rounded-2xl p-4 border ${pendingPayments.length > 0 ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-stone-200/80'}`}>
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Pending Payment</p>
          <p className={`text-2xl font-extrabold mt-1 ${pendingPayments.length > 0 ? 'text-amber-700' : 'text-stone-900'}`}>
            {pendingPayments.length > 0 ? `Rs. ${pendingTotal}` : 'Rs. 0'}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{pendingPayments.length} awaiting payment</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Gate Check-Ins</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{checkedInCount}</p>
          <p className="text-[11px] text-stone-500 mt-0.5">Verified attendance</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Achieved Certificates</p>
          <p className="text-2xl font-extrabold text-[#7C2B3F] mt-1">{myCerts.length}</p>
          <p className="text-[11px] text-stone-500 mt-0.5">Verified PDF credentials</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
        <button
          onClick={() => setActiveTab('registrations')}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'registrations'
              ? 'bg-[#7C2B3F] text-white shadow-sm'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" />
          My Registrations & Status ({myBookings.length})
        </button>
        <button
          onClick={() => setActiveTab('certificates')}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'certificates'
              ? 'bg-[#7C2B3F] text-white shadow-sm'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Achieved Certificates ({myCerts.length})
        </button>
      </div>

      {/* Tab 1: Registrations & Status Tracker */}
      {activeTab === 'registrations' && (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-14 text-center space-y-3">
              <Ticket className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-lg font-extrabold text-stone-900">No Event Registrations Yet</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Register for any fest or standalone event using <strong>{currentUser.email}</strong> and your passes, payment status, and check-in progress will appear here automatically.
              </p>
              <button
                onClick={() => navigateTo('explore')}
                className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer mt-2"
              >
                Explore Events
              </button>
            </div>
          ) : (
            myBookings.map((b) => {
              const ev = events.find((e) => Number(e.id) === Number(b.eventId));
              const fest = ev?.festId ? fests.find((f) => Number(f.id) === Number(ev.festId)) : null;
              const org = ev ? organizations.find((o) => Number(o.id) === Number(ev.organizationId)) : null;
              const cert = myCerts.find((c) => Number(c.eventId) === Number(b.eventId));
              const isCancelled = b.bookingStatus === 'cancelled';
              const isPendingPay = b.paymentStatus === 'pending' && !isCancelled;

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-3xl border border-stone-200/80 p-5 sm:p-6 shadow-sm space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
                          {b.bookingReference}
                        </span>
                        {fest && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                            Fest: {fest.name}
                          </span>
                        )}
                        {isCancelled ? (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            Cancelled
                          </span>
                        ) : isPendingPay ? (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Payment Pending (Rs. {b.amount})
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> {b.paymentStatus === 'paid' ? `Paid (Rs. ${b.amount})` : 'Free Pass Confirmed'}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-extrabold text-stone-900 font-display">{b.eventName}</h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                        {org && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-stone-400" /> {org.name}
                          </span>
                        )}
                        {ev?.date && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" /> {ev.date}
                          </span>
                        )}
                        {ev?.venue && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-stone-400" /> {ev.venue}
                          </span>
                        )}
                        {b.teamName && (
                          <span className="inline-flex items-center gap-1 text-stone-700 font-semibold">
                            <Users className="w-3.5 h-3.5 text-[#7C2B3F]" /> Team: {b.teamName} ({b.teamSize || 1} members)
                          </span>
                        )}
                      </div>
                      {Array.isArray(b.teamMembers) && b.teamMembers.length > 0 && (
                        <p className="text-[11px] text-stone-500">
                          Team Members: <span className="text-stone-700 font-medium">{b.teamMembers.join(', ')}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isPendingPay && (
                        <button
                          onClick={() => setPayModalBooking(b)}
                          className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Pay Now (Rs. {b.amount})
                        </button>
                      )}
                      {!isCancelled && !isPendingPay && (
                        <button
                          onClick={() => setPassModalBooking(b)}
                          className="px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" /> View QR Pass
                        </button>
                      )}
                      {cert && (
                        <button
                          onClick={() => setPreviewCert(cert)}
                          className="px-4 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold hover:bg-[#5E2030] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5" /> View Certificate
                        </button>
                      )}
                      {!isCancelled && !b.checkedIn && (
                        <button
                          onClick={() => cancelBooking(b.id)}
                          className="px-3 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:text-rose-700 hover:border-rose-200 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4-Step Participant Status Tracker */}
                  {!isCancelled && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-stone-100">
                      <div className="flex items-center gap-2 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-bold text-stone-800">1. Registered</p>
                          <p className="text-[10px] text-stone-500">{b.createdAt || 'Confirmed'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {isPendingPay ? (
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <div>
                          <p className="font-bold text-stone-800">2. Payment</p>
                          <p className={`text-[10px] ${isPendingPay ? 'text-amber-700 font-semibold' : 'text-stone-500'}`}>
                            {isPendingPay ? 'Action required' : b.paymentStatus === 'paid' ? 'Paid' : 'Free Entry'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {b.checkedIn ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-stone-400 shrink-0" />
                        )}
                        <div>
                          <p className="font-bold text-stone-800">3. Gate Check-In</p>
                          <p className="text-[10px] text-stone-500">
                            {b.checkedIn ? b.checkedInAt || 'Checked in' : 'Awaiting gate scan'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {cert ? (
                          <CheckCircle2 className="w-4 h-4 text-[#7C2B3F] shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-stone-400 shrink-0" />
                        )}
                        <div>
                          <p className="font-bold text-stone-800">4. Certificate</p>
                          <p className="text-[10px] text-stone-500">
                            {cert ? `${cert.certificateType} Issued` : 'Pending issuance'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Achieved Certificates */}
      {activeTab === 'certificates' && (
        <div>
          {myCerts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-14 text-center space-y-3">
              <Award className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-lg font-extrabold text-stone-900">No Achieved Certificates Yet</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Certificates issued to <strong>{currentUser.email}</strong> will appear here for instant preview and PDF/PNG download.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {myCerts.map((cert) => (
                <div
                  key={cert.id}
                  className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                        <Sparkles className="w-3 h-3" /> {cert.certificateType}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-stone-400">
                        {cert.certificateCode}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-extrabold text-stone-900 font-display leading-snug">
                        {cert.eventName}
                      </h3>
                      {cert.festName && (
                        <p className="text-xs font-semibold text-[#7C2B3F] mt-0.5">{cert.festName}</p>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs text-stone-500 pt-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-stone-400" />
                        <span>{cert.organizationName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-stone-400" />
                        <span>Issued on {cert.issuedAt}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center gap-2">
                    <button
                      onClick={() => setPreviewCert(cert)}
                      className="flex-1 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold hover:bg-[#5E2030] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    <button
                      onClick={() => downloadCertificatePdf(cert)}
                      className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Download PDF"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pending Payment Modal */}
      {payModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-stone-200 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-stone-900 font-display">Complete Registration Payment</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {payModalBooking.eventName} · {payModalBooking.bookingReference}
                </p>
              </div>
              <button
                onClick={() => setPayModalBooking(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-600">Total Payable</span>
              <span className="text-xl font-extrabold text-[#7C2B3F]">Rs. {payModalBooking.amount}</span>
            </div>

            <form onSubmit={handleCompletePayment} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'upi', label: 'UPI / QR Pay' },
                  { id: 'card', label: 'Debit / Credit Card' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      paymentMethod === m.id
                        ? 'border-[#7C2B3F] bg-[#7C2B3F]/5 text-[#7C2B3F]'
                        : 'border-stone-200 text-stone-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={paying}
                className="w-full py-3 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold hover:bg-[#5E2030] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {paying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Processing Payment...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" /> Pay Rs. {payModalBooking.amount} & Unlock QR Pass
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* QR Pass Modal */}
      {passModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-stone-200 text-center space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#7C2B3F]">
                {passModalBooking.bookingReference}
              </span>
              <button
                onClick={() => setPassModalBooking(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-stone-900 font-display">{passModalBooking.eventName}</h3>
              <p className="text-xs text-stone-500">{passModalBooking.attendeeName}</p>
            </div>
            <div className="flex justify-center py-2">
              <QrCodeViewer
                text={`EVENTRA:${passModalBooking.bookingReference}:${passModalBooking.qrToken}`}
                size={180}
              />
            </div>
            <button
              onClick={() => {
                const token = passModalBooking.qrToken;
                setPassModalBooking(null);
                navigateTo('pass', token);
              }}
              className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 cursor-pointer"
            >
              Open Full Printable Pass
            </button>
          </div>
        </div>
      )}

      {previewCert && (
        <CertificatePreviewModal
          cert={previewCert}
          onClose={() => setPreviewCert(null)}
        />
      )}
    </div>
  );
}
