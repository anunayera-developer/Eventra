import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Search, CheckCircle2, XCircle, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import QrScannerBox from '../components/common/QrScannerBox';

export default function VerifyTicketView() {
  const { navigateTo } = useApp();
  const [searchRef, setSearchRef] = useState('');
  const [searchedBooking, setSearchedBooking] = useState(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const performVerify = async (rawInput) => {
    const term = (rawInput || searchRef).trim();
    if (!term) return;

    // Auto-detect Certificate QR / ID and route directly to Certificate Verification
    const upper = term.toUpperCase();
    if (
      upper.startsWith('CERT-') ||
      upper.startsWith('EVENTRA_CERT:') ||
      upper.startsWith('EVENTRA-CERT|') ||
      /verify-cert\//i.test(term)
    ) {
      let certCode = term;
      const urlMatch = term.match(/verify-cert\/([^/?#\s]+)/i);
      if (urlMatch) certCode = decodeURIComponent(urlMatch[1]);
      else if (upper.startsWith('EVENTRA_CERT:')) certCode = term.slice('EVENTRA_CERT:'.length).trim();
      else if (upper.startsWith('EVENTRA-CERT|')) certCode = (term.split('|')[1] || '').trim();
      navigateTo('verify-cert', certCode);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/public/verify-pass?q=${encodeURIComponent(term)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchedBooking(data.booking || null);
      } else {
        // Fallback: check if it matches an issued certificate
        const certRes = await fetch(`/api/public/verify-certificate?code=${encodeURIComponent(term)}`);
        if (certRes.ok) {
          const certData = await certRes.json();
          if (certData.certificate?.certificateNumber) {
            navigateTo('verify-cert', certData.certificate.certificateNumber);
            return;
          }
        }
        setSearchedBooking(null);
      }
    } catch {
      setSearchedBooking(null);
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  const handleVerify = (e) => {
    e?.preventDefault();
    performVerify(searchRef);
  };

  const handleQrScan = (decodedText) => {
    setSearchRef(decodedText);
    performVerify(decodedText);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8 animate-fade-in">
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={() => navigateTo('verify-pass')}
          className="px-4 py-2 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          Verify Event Pass
        </button>
        <button
          type="button"
          onClick={() => navigateTo('verify-cert')}
          className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-bold shadow-sm cursor-pointer"
        >
          Verify Certificate
        </button>
      </div>

      <div className="text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-2xl bg-[#7C2B3F] text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-[#7C2B3F]/20">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-stone-900 font-display">
          Public Pass Verification
        </h1>
        <p className="text-stone-500 text-xs mt-1">
          Scan a pass QR code with your camera, upload a pass image, or enter a Booking ID to verify authenticity.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-5">
        <QrScannerBox onScanSuccess={handleQrScan} />

        <div className="border-t border-stone-100 pt-4">
          <form onSubmit={handleVerify} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-4 top-3.5 text-stone-400" />
              <input
                type="text"
                value={searchRef}
                onChange={(e) => setSearchRef(e.target.value)}
                placeholder="Enter Booking ID or QR Payload"
                className="w-full pl-11 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white transition-all font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify Pass'}
            </button>
          </form>
        </div>
      </div>

      {searched && !loading &&
        (searchedBooking ? (
          <div className="bg-white rounded-3xl border-2 border-emerald-500/80 p-6 sm:p-8 shadow-xl space-y-6 animate-fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">Valid Authentic Pass</h3>
                  <span className="text-xs text-emerald-700 font-semibold">Registered Pass</span>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-stone-400">{searchedBooking.bookingReference}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-stone-50 space-y-1">
                <span className="text-stone-400 font-bold block">Attendee Name</span>
                <span className="text-sm font-bold text-stone-900 block">{searchedBooking.attendeeName}</span>
                <span className="text-stone-500 block">{searchedBooking.attendeeEmail}</span>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 space-y-1">
                <span className="text-stone-400 font-bold block">Event Details</span>
                <span className="text-sm font-bold text-stone-900 block">{searchedBooking.eventName}</span>
                <span className="text-[#7C2B3F] font-semibold block">{searchedBooking.ticketType}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  searchedBooking.checkedIn ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'
                }`}
              >
                {searchedBooking.checkedIn
                  ? `Checked In (${searchedBooking.checkedInAt})`
                  : 'Confirmed & Valid for Gate Entry'}
              </span>

              <button
                onClick={() => navigateTo('pass', searchedBooking.qrToken)}
                className="px-4 py-2 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold hover:bg-[#5B1C2E] flex items-center gap-1.5 cursor-pointer"
              >
                <span>Open Digital Pass</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-2">
            <XCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
            <h4 className="text-base font-bold text-stone-900">Pass Reference Not Found</h4>
            <p className="text-xs text-stone-500">
              The scanned QR code or booking reference does not match any confirmed registration.
            </p>
          </div>
        ))}
    </div>
  );
}
