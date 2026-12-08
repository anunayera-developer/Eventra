import React, { useState } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import { Calendar, MapPin, Printer, ArrowLeft, ShieldCheck, Download, Loader2 } from 'lucide-react';
import QrCodeViewer from '../components/common/QrCodeViewer';

export default function PassView() {
  const { bookings, events, route, navigateTo, showToast } = useApp();
  const token = route.param;
  const [downloading, setDownloading] = useState(false);

  const booking = bookings.find((b) => b.qrToken === token || b.bookingReference === token) || bookings[0];
  const event = events.find((e) => e.id === booking.eventId) || events[0];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1100;
      canvas.height = 680;
      const ctx = canvas.getContext('2d');

      // White card background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Outer border
      ctx.strokeStyle = '#E8E8E4';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

      // Burgundy Header
      const grad = ctx.createLinearGradient(0, 0, canvas.width, 190);
      grad.addColorStop(0, '#7C2B3F');
      grad.addColorStop(1, '#5B1C2E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, 190);

      // Header Brand & Ticket Type
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText('EVENTRA', 48, 58);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(booking.ticketType.toUpperCase(), 48, 86);

      // Event Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(booking.eventName.substring(0, 44), 48, 134);

      // Pass ID
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '16px monospace';
      ctx.fillText(`Pass ID: ${booking.bookingReference}   •   Status: ${booking.paymentStatus.toUpperCase()}`, 48, 168);

      // Left Details Column
      ctx.fillStyle = '#697078';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('REGISTERED PARTICIPANT', 48, 248);

      ctx.fillStyle = '#252A2F';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText(booking.attendeeName, 48, 286);

      ctx.fillStyle = '#697078';
      ctx.font = '17px sans-serif';
      ctx.fillText(booking.attendeeEmail, 48, 316);

      if (booking.institution) {
        ctx.fillStyle = '#697078';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('INSTITUTION / UNIVERSITY', 48, 366);
        ctx.fillStyle = '#252A2F';
        ctx.font = '18px sans-serif';
        ctx.fillText(booking.institution, 48, 392);
      }

      if (booking.teamName) {
        ctx.fillStyle = '#697078';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('TEAM DESIGNATION', 48, 442);
        ctx.fillStyle = '#7C2B3F';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(booking.teamName, 48, 468);
      }

      // Schedule & Venue Box
      ctx.fillStyle = '#F8F8F6';
      ctx.fillRect(48, 505, 620, 105);
      ctx.strokeStyle = '#E8E8E4';
      ctx.lineWidth = 2;
      ctx.strokeRect(48, 505, 620, 105);

      ctx.fillStyle = '#7C2B3F';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('DATE & TIMING', 70, 535);
      ctx.fillText('CAMPUS VENUE', 350, 535);

      ctx.fillStyle = '#252A2F';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(event.date, 70, 562);
      ctx.fillText(event.venue.substring(0, 28), 350, 562);

      ctx.fillStyle = '#697078';
      ctx.font = '14px sans-serif';
      ctx.fillText(`${event.startTime} - ${event.endTime}`, 70, 588);
      ctx.fillText('Main Registration Gate', 350, 588);

      // Generate QR Canvas & Draw onto Pass
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, `EVENTRA_GATE_VERIFY:${booking.bookingReference}:${booking.qrToken}`, {
        width: 260,
        margin: 2,
        color: { dark: '#5B1C2E', light: '#FFFFFF' }
      });

      ctx.fillStyle = '#F8F8F6';
      ctx.fillRect(740, 230, 300, 340);
      ctx.strokeStyle = '#E8E8E4';
      ctx.strokeRect(740, 230, 300, 340);
      ctx.drawImage(qrCanvas, 760, 250, 260, 260);

      ctx.fillStyle = '#697078';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Official Gate Check-in QR', 890, 544);
      ctx.textAlign = 'left';

      // Footer bar
      ctx.fillStyle = '#F8F8F6';
      ctx.fillRect(0, 632, canvas.width, 48);
      ctx.fillStyle = '#697078';
      ctx.font = '13px monospace';
      ctx.fillText(`Security Token: ${booking.qrToken.substring(0, 32)}...`, 48, 661);
      ctx.textAlign = 'right';
      ctx.fillText('Verified by EVENTRA Platform', canvas.width - 48, 661);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `EVENTRA-Pass-${booking.bookingReference}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Pass downloaded as EVENTRA-Pass-${booking.bookingReference}.png`);
    } catch (err) {
      console.error('Pass download failed:', err);
      showToast('Could not generate pass image. Please try Print / Save PDF.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6 animate-fade-in">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          onClick={() => navigateTo('explore')}
          className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 hover:text-[#7C2B3F] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events Directory</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadPng}
            disabled={downloading}
            className="px-5 py-2.5 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold shadow-md shadow-[#7C2B3F]/20 flex items-center gap-2 cursor-pointer transition-all"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>Download Pass (PNG)</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-2xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-800 text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4 text-stone-500" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Official Event Pass Ticket Card */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-2xl overflow-hidden print:shadow-none print:border print:border-stone-400 relative">
        {/* Pass Top Branding */}
        <div
          className="text-white p-7 sm:p-9 relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #7C2B3F 0%, #5B1C2E 100%)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 p-1 flex items-center justify-center backdrop-blur-sm">
                <img src="/images/eventra-logo.png" alt="EVENTRA" className="w-full h-full object-contain" />
              </div>
              <span className="font-serif font-black text-2xl tracking-tight text-white">EVENTRA</span>
            </div>
            <span className="px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider text-white">
              {booking.ticketType}
            </span>
          </div>

          <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight font-serif mb-2 text-white">
            {booking.eventName}
          </h2>

          <div className="flex items-center gap-3 text-xs text-white/90 font-mono">
            <span>Pass ID: <strong className="text-white">{booking.bookingReference}</strong></span>
            <span>&bull;</span>
            <span>Status: <strong className="text-white uppercase">{booking.paymentStatus}</strong></span>
          </div>
        </div>

        {/* Pass Middle Body */}
        <div className="p-7 sm:p-9 space-y-7">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-7 border-b border-dashed border-stone-200">
            <div className="space-y-3.5 text-center sm:text-left flex-1">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-0.5">
                  Registered Participant
                </span>
                <h3 className="text-xl font-bold text-stone-900 font-serif">
                  {booking.attendeeName}
                </h3>
                <span className="text-xs text-stone-500 font-medium">{booking.attendeeEmail}</span>
              </div>

              {booking.institution && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-0.5">
                    Institution / University
                  </span>
                  <span className="text-xs font-semibold text-stone-700">{booking.institution}</span>
                </div>
              )}

              {booking.teamName && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-0.5">
                    Team Designation
                  </span>
                  <span className="text-xs font-bold text-[#7C2B3F] bg-[#F7EBEF] px-2.5 py-0.5 rounded-md inline-block">
                    {booking.teamName}
                  </span>
                </div>
              )}
            </div>

            <div className="text-center shrink-0 p-3 bg-stone-50 rounded-2xl border border-stone-200">
              <QrCodeViewer text={`EVENTRA_GATE_VERIFY:${booking.bookingReference}:${booking.qrToken}`} size={160} />
              <span className="text-[10px] font-mono font-bold text-stone-500 block mt-2">
                Official Gate Check-in QR
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1">
              <span className="text-stone-400 font-bold flex items-center gap-1.5 text-[11px]">
                <Calendar className="w-3.5 h-3.5 text-[#7C2B3F]" /> Date & Timing
              </span>
              <span className="font-bold text-stone-900 block text-sm">{event.date}</span>
              <span className="text-stone-500 block">{event.startTime} - {event.endTime}</span>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1">
              <span className="text-stone-400 font-bold flex items-center gap-1.5 text-[11px]">
                <MapPin className="w-3.5 h-3.5 text-[#7C2B3F]" /> Campus Venue
              </span>
              <span className="font-bold text-stone-900 block text-sm truncate">{event.venue}</span>
              <span className="text-stone-500 block">Main Registration Gate</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl text-xs flex items-center justify-between ${
            booking.checkedIn ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-stone-50 text-stone-700 border border-stone-200'
          }`}>
            <div className="flex items-center gap-2.5 font-semibold">
              <ShieldCheck className={`w-5 h-5 ${booking.checkedIn ? 'text-emerald-600' : 'text-stone-400'}`} />
              <div>
                <span className="block font-bold">{booking.checkedIn ? 'Attendance Verified at Gate' : 'Digital Pass Active & Verified'}</span>
                <span className="text-[11px] opacity-80 block">{booking.checkedIn ? `Checked in: ${booking.checkedInAt}` : 'Present QR code at gate upon arrival'}</span>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              booking.checkedIn ? 'bg-emerald-200 text-emerald-900' : 'bg-stone-200 text-stone-800'
            }`}>
              {booking.checkedIn ? 'Attended' : 'Confirmed'}
            </span>
          </div>
        </div>

        <div className="bg-stone-50 px-7 py-3.5 border-t border-stone-200 text-[11px] text-stone-400 flex flex-col sm:flex-row items-center justify-between gap-1">
          <span className="font-mono">Security Token: {booking.qrToken.substring(0, 24)}...</span>
          <span className="font-semibold text-stone-500">Official Entry Pass &bull; EVENTRA</span>
        </div>
      </div>
    </div>
  );
}
