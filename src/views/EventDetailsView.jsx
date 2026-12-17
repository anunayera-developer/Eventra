import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  ArrowLeft,
  Mail,
  Phone,
  X,
  Ticket,
  ArrowRight,
  CreditCard,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import QrCodeViewer from '../components/common/QrCodeViewer';
import { resolveBannerUrl, getFallbackBannerUrl } from '../utils/media';

export default function EventDetailsView() {
  const { events, fests, organizations, currentUser, route, navigateTo, bookEvent, senderEmail } = useApp();
  const eventId = Number(route.param);
  const event = events.find((e) => e.id === eventId) || events[0];
  const parentFest = event?.festId ? (fests || []).find((f) => Number(f.id) === Number(event.festId)) : null;
  const org = organizations.find((o) => o.id === event?.organizationId) || organizations[0];

  const minTeam = Math.max(1, Number(event?.minTeamSize || 2));
  const maxTeam = Math.max(minTeam, Number(event?.maxTeamSize || 4));

  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [step, setStep] = useState('details'); // 'details' | 'payment' | 'confirmed'
  const [attendeeName, setAttendeeName] = useState('');
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [attendeePhone, setAttendeePhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState(minTeam);
  const [teamMembersText, setTeamMembersText] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('sandbox_card');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const openRegistration = () => {
    setConfirmedBooking(null);
    if (currentUser) {
      setAttendeeName((prev) => prev || currentUser.name || '');
      setAttendeeEmail((prev) => prev || currentUser.email || '');
      setAttendeePhone((prev) => prev || currentUser.phone || '');
    }
    setTeamSize(minTeam);
    setStep('details');
    setRegisterModalOpen(true);
  };

  const buildTeamMembersList = () =>
    teamMembersText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();
    if (!attendeeName || !attendeeEmail || !attendeePhone) return;

    if (event.eventType === 'paid') {
      setStep('payment');
      return;
    }

    const booking = await bookEvent({
      eventId: event.id,
      attendeeName,
      attendeeEmail,
      attendeePhone,
      institution,
      teamName,
      teamSize: event.participationType === 'team' ? Number(teamSize || minTeam) : 1,
      teamMembers: event.participationType === 'team' ? buildTeamMembersList() : [],
      accountPassword: !currentUser && accountPassword.length >= 6 ? accountPassword : undefined,
      ticketType: 'Standard Pass (Free)'
    });
    if (booking) {
      setConfirmedBooking(booking);
      setStep('confirmed');
    }
  };

  const handleSandboxPayment = (payLater = false) => {
    setProcessingPayment(true);
    setTimeout(async () => {
      const booking = await bookEvent({
        eventId: event.id,
        attendeeName,
        attendeeEmail,
        attendeePhone,
        institution,
        teamName,
        teamSize: event.participationType === 'team' ? Number(teamSize || minTeam) : 1,
        teamMembers: event.participationType === 'team' ? buildTeamMembersList() : [],
        accountPassword: !currentUser && accountPassword.length >= 6 ? accountPassword : undefined,
        payLater,
        ticketType: `General Admission (Rs. ${event.ticketPrice})`
      });
      setProcessingPayment(false);
      if (booking) {
        setConfirmedBooking(booking);
        setStep('confirmed');
      }
    }, payLater ? 150 : 600);
  };

  const isRegistrationClosed = event.status === 'completed' || event.status === 'cancelled' || event.status === 'suspended' || event.status === 'registration_closed';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      {/* Breadcrumb & Back to Explore */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigateTo(parentFest ? 'explore' : 'explore', parentFest ? `fest:${parentFest.id}` : '')}
          className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 hover:text-[#7C2B3F] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{parentFest ? `Back to ${parentFest.name}` : 'Back to Events Directory'}</span>
        </button>

        {parentFest && (
          <nav className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
            <button onClick={() => navigateTo('home')} className="hover:text-[#7C2B3F] cursor-pointer">Home</button>
            <span>/</span>
            <button onClick={() => navigateTo('explore', `fest:${parentFest.id}`)} className="text-[#7C2B3F] font-bold hover:underline cursor-pointer">
              {parentFest.name}
            </button>
            <span>/</span>
            <span className="text-stone-900 font-bold">{event.name}</span>
          </nav>
        )}
      </div>

      {/* Main Event Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="relative h-72 sm:h-96 w-full bg-stone-900">
          <img
            src={resolveBannerUrl(event.banner, event.categorySlug || event.category)}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = getFallbackBannerUrl(event.categorySlug || event.category);
            }}
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>

          <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold uppercase tracking-wider">
                {event.category}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md ${
                event.eventType === 'free' ? 'bg-emerald-600' : 'bg-[#7C2B3F]'
              }`}>
                {event.eventType === 'free' ? 'Free Admission' : `Rs. ${event.ticketPrice}`}
              </span>
              <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-xs font-medium">
                {event.participationType === 'team' ? `Team Event (${minTeam === maxTeam ? `${maxTeam} participants` : `${minTeam}-${maxTeam} participants`})` : 'Individual Registration'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight font-serif">
              {event.name}
            </h1>
          </div>
        </div>

        {/* Content Grid */}
        <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left Details */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <h3 className="text-base font-bold text-stone-900 mb-3">About This Event</h3>
              <p className="text-stone-600 text-sm leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            {event.rules && (
              <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                  Event Rules & Guidelines
                </h4>
                <p className="text-stone-600 text-xs leading-relaxed whitespace-pre-line">
                  {event.rules}
                </p>
              </div>
            )}

            {/* Hosting Organization Profile */}
            <div className="p-5 rounded-2xl border border-stone-200/80 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 p-1 flex items-center justify-center shrink-0">
                <img src={org.logo} alt={org.name} className="w-full h-full object-contain rounded-lg" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-stone-900">{org.name}</h4>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    Verified Host
                  </span>
                </div>
                <p className="text-stone-500 text-xs mt-0.5">{org.institutionName}</p>
                <p className="text-stone-500 text-xs mt-2">{org.description}</p>
              </div>
            </div>
          </div>

          {/* Right Action Sidebar */}
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-stone-50 border border-stone-200/80 space-y-5">
              <div className="space-y-3 text-xs text-stone-700">
                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-[#7C2B3F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Event Date</span>
                    <span className="text-stone-500">{event.date}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#7C2B3F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Timing</span>
                    <span className="text-stone-500">{event.startTime} - {event.endTime}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#7C2B3F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Campus Venue</span>
                    <span className="text-stone-500">{event.venue}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="w-4 h-4 text-[#7C2B3F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Capacity & Slots</span>
                    <span className="text-stone-500">{event.currentParticipants} / {event.maxParticipants} Registered</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#7C2B3F] h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, ((event.currentParticipants || 1) / event.maxParticipants) * 100)}%` }}
                  ></div>
                </div>
              </div>

              <button
                onClick={openRegistration}
                disabled={isRegistrationClosed}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-lg shadow-[#7C2B3F]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Ticket className="w-4 h-4" />
                <span>{isRegistrationClosed ? `Status: ${event.status.replace('_', ' ')}` : 'Register for Pass'}</span>
                {!isRegistrationClosed && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-[11px] text-stone-400 text-center">
                Direct guest registration &bull; No login needed &bull; Pass emailed from {senderEmail}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-stone-200/80 text-xs space-y-2">
              <span className="text-stone-400 font-bold uppercase tracking-wider block text-[10px]">
                Event Coordinator
              </span>
              <span className="font-bold text-stone-900 block">{event.assignedCoordinator || 'Alex Rivera'}</span>
              <div className="flex items-center gap-1.5 text-stone-600">
                <Mail className="w-3.5 h-3.5 text-stone-400" />
                <span>{event.contactEmail}</span>
              </div>
              <div className="flex items-center gap-1.5 text-stone-600">
                <Phone className="w-3.5 h-3.5 text-stone-400" />
                <span>{event.contactPhone}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guest Registration & Sandbox Payment Modal */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setRegisterModalOpen(false)}
              className="absolute top-5 right-5 p-1 rounded-full text-stone-400 hover:text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {step === 'details' && (
              <form onSubmit={handleDetailsSubmit} className="space-y-4">
                <div className="mb-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C2B3F]">
                    Direct Guest Registration
                  </span>
                  <h3 className="text-xl font-extrabold text-stone-900">
                    Book Event Pass
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {event.name} &bull; {event.eventType === 'free' ? 'Free Admission' : `Rs. ${event.ticketPrice}`}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Email Address (Pass & Certificate sent here) *
                  </label>
                  <input
                    type="email"
                    required
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="e.g. attendee@college.edu"
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={attendeePhone}
                      onChange={(e) => setAttendeePhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">College / Institution</label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="e.g. IIT Delhi"
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
                    />
                  </div>
                </div>

                {event.participationType === 'team' && (
                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">Team Name *</label>
                        <input
                          type="text"
                          required
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="e.g. CyberTitans"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Participants in Team ({minTeam}–{maxTeam}) *
                        </label>
                        <input
                          type="number"
                          required
                          min={minTeam}
                          max={maxTeam}
                          value={teamSize}
                          onChange={(e) => setTeamSize(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Team Member Names (Comma separated, optional)
                      </label>
                      <input
                        type="text"
                        value={teamMembersText}
                        onChange={(e) => setTeamMembersText(e.target.value)}
                        placeholder="Member 1, Member 2, ..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F]"
                      />
                    </div>
                  </div>
                )}

                {!currentUser && (
                  <div className="p-3.5 rounded-2xl bg-[#7C2B3F]/5 border border-[#7C2B3F]/20 space-y-1.5">
                    <label className="block text-xs font-bold text-[#7C2B3F]">
                      Create Participant Hub Password (Optional)
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      placeholder="Min 6 chars — track status, pay later & download certificates"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                >
                  {event.eventType === 'paid' ? `Proceed to Sandbox Payment (Rs. ${event.ticketPrice})` : 'Confirm & Generate Pass'}
                </button>
              </form>
            )}

            {step === 'payment' && (
              <div className="space-y-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                    Sandbox Test Mode
                  </span>
                  <h3 className="text-xl font-extrabold text-stone-900 mt-2">
                    Complete Verified Payment
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Attendee: <strong>{attendeeName}</strong> &bull; Amount: <strong>Rs. {event.ticketPrice}.00</strong>
                  </p>
                </div>

                <div className="space-y-2.5">
                  <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer ${
                    paymentMethod === 'sandbox_card' ? 'border-[#7C2B3F] bg-[#F7EBEF]/50' : 'border-stone-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-[#7C2B3F]" />
                      <div className="text-xs">
                        <span className="font-bold text-stone-900 block">Test Visa / Mastercard</span>
                        <span className="text-stone-500 font-mono">4242 &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; 4242 (CVV 123)</span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      checked={paymentMethod === 'sandbox_card'}
                      onChange={() => setPaymentMethod('sandbox_card')}
                      className="accent-[#7C2B3F]"
                    />
                  </label>

                  <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer ${
                    paymentMethod === 'sandbox_upi' ? 'border-[#7C2B3F] bg-[#F7EBEF]/50' : 'border-stone-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" />
                      <div className="text-xs">
                        <span className="font-bold text-stone-900 block">Instant UPI Sandbox</span>
                        <span className="text-stone-500 font-mono">test@eventra.upi</span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      checked={paymentMethod === 'sandbox_upi'}
                      onChange={() => setPaymentMethod('sandbox_upi')}
                      className="accent-[#7C2B3F]"
                    />
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="px-4 py-3 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleSandboxPayment(false)}
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {processingPayment ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>Pay Rs. {event.ticketPrice} & Issue Pass</span>
                    )}
                  </button>
                </div>
                {(currentUser || accountPassword.length >= 6) && (
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleSandboxPayment(true)}
                    className="w-full py-2.5 px-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold text-xs cursor-pointer"
                  >
                    Save Registration & Pay Later from Participant Hub
                  </button>
                )}
              </div>
            )}

            {step === 'confirmed' && confirmedBooking && (
              <div className="text-center space-y-4 py-2">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <h3 className="text-xl font-extrabold text-stone-900">
                  {confirmedBooking.paymentStatus === 'pending' ? 'Registration Saved (Payment Pending)' : 'Registration Successful!'}
                </h3>
                <p className="text-xs text-stone-500">
                  {confirmedBooking.paymentStatus === 'pending' ? (
                    <>Complete your Rs. {confirmedBooking.amount} payment in your <strong>Participant Hub</strong> to unlock your QR gate pass.</>
                  ) : (
                    <>Direct pass email dispatched from <strong>{senderEmail}</strong> to <strong>{confirmedBooking.attendeeEmail}</strong>.</>
                  )}
                </p>

                {confirmedBooking.paymentStatus !== 'pending' && (
                  <div className="py-2">
                    <QrCodeViewer text={`EVENTRA:${confirmedBooking.bookingReference}:${confirmedBooking.qrToken}`} size={160} />
                    <span className="block text-xs font-mono font-bold text-stone-700 mt-2">
                      {confirmedBooking.bookingReference}
                    </span>
                    {confirmedBooking.transactionRef && (
                      <span className="block text-[11px] text-emerald-700 font-semibold mt-0.5">
                        Sandbox Payment Verified: {confirmedBooking.transactionRef}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setRegisterModalOpen(false);
                      if (confirmedBooking.paymentStatus === 'pending') {
                        navigateTo('my-certificates');
                      } else {
                        navigateTo('pass', confirmedBooking.qrToken);
                      }
                    }}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-xs shadow-md cursor-pointer"
                  >
                    {confirmedBooking.paymentStatus === 'pending' ? 'Open Participant Hub & Pay ->' : 'View Digital Pass ->'}
                  </button>
                  <button
                    onClick={() => setRegisterModalOpen(false)}
                    className="py-3 px-4 rounded-xl border border-stone-200 text-stone-700 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
