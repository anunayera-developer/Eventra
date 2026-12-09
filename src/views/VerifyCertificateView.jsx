import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Award,
  Search,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Calendar,
  Building2,
  User
} from 'lucide-react';
import CertificatePreviewModal from '../components/common/CertificatePreviewModal';
import QrScannerBox from '../components/common/QrScannerBox';
import {
  renderCertificateToCanvas,
  downloadCertificatePdf,
  downloadCertificatePng
} from '../utils/certificateRenderer';

function extractCertificateCode(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return '';
  const urlMatch = raw.match(/verify-cert\/([^/?#\s]+)/i);
  if (urlMatch) {
    try {
      return decodeURIComponent(urlMatch[1]).trim();
    } catch {
      return urlMatch[1].trim();
    }
  }
  if (raw.toUpperCase().startsWith('EVENTRA_CERT:')) {
    return raw.slice('EVENTRA_CERT:'.length).trim();
  }
  if (raw.toUpperCase().startsWith('EVENTRA-CERT|')) {
    return (raw.split('|')[1] || '').trim();
  }
  return raw;
}

export default function VerifyCertificateView() {
  const { route, navigateTo } = useApp();
  const certNumberFromParam = route.param;

  const [searchCode, setSearchCode] = useState(certNumberFromParam || '');
  const [searchedCert, setSearchedCert] = useState(null);
  const [isGenuine, setIsGenuine] = useState(false);
  const [isRevoked, setIsRevoked] = useState(false);
  const [previewImgUrl, setPreviewImgUrl] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const performLookup = async (rawCode) => {
    const code = extractCertificateCode(rawCode);
    if (!code) return;
    setSearchCode(code);
    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/public/verify-certificate?code=${encodeURIComponent(code)}`);
      if (res.ok) {
        const data = await res.json();
        const cert = data.certificate || null;
        setSearchedCert(cert);
        setIsGenuine(Boolean(data.genuine));
        setIsRevoked(Boolean(data.revoked));
        if (cert) {
          const canvas = await renderCertificateToCanvas(cert);
          setPreviewImgUrl(canvas.toDataURL('image/png', 1.0));
        } else {
          setPreviewImgUrl('');
        }
      } else {
        setSearchedCert(null);
        setIsGenuine(false);
        setIsRevoked(false);
        setPreviewImgUrl('');
      }
    } catch {
      setSearchedCert(null);
      setIsGenuine(false);
      setIsRevoked(false);
      setPreviewImgUrl('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (certNumberFromParam) {
      performLookup(certNumberFromParam);
    }
  }, [certNumberFromParam]);

  const handleSearch = (e) => {
    e?.preventDefault();
    performLookup(searchCode);
  };

  const handleQrScan = (decodedText) => {
    performLookup(decodedText);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8 animate-fade-in">
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={() => navigateTo('verify-pass')}
          className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-bold shadow-sm cursor-pointer"
        >
          Verify Event Pass
        </button>
        <button
          type="button"
          onClick={() => navigateTo('verify-cert')}
          className="px-4 py-2 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          Verify Certificate
        </button>
      </div>

      <div className="text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-3">
          <Award className="w-4 h-4 text-amber-700" />
          <span>Official Credential Registry</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
          Certificate Verification
        </h1>
        <p className="text-stone-500 text-xs mt-1.5">
          Scan the certificate QR code using your camera or upload the certificate image, or enter the Certificate ID to confirm authenticity.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 p-5 sm:p-6 shadow-sm space-y-5">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-3.5 text-stone-400" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Enter Certificate ID (e.g. CERT-EVT-2026-...)"
              className="w-full pl-11 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify Certificate'}
          </button>
        </form>

        <div className="pt-4 border-t border-stone-100">
          <p className="text-xs font-bold text-stone-600 mb-2.5">
            Scan Certificate QR Code (Camera or Certificate Image)
          </p>
          <QrScannerBox onScanSuccess={handleQrScan} />
        </div>

        {searchedCert && (
          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setPreviewModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Full Preview</span>
            </button>
            <button
              type="button"
              onClick={() => downloadCertificatePdf(searchedCert)}
              className="px-4 py-2 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={() => downloadCertificatePng(searchedCert)}
              className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Download PNG</span>
            </button>
          </div>
        )}
      </div>

      {hasSearched && !loading && (
        searchedCert ? (
          <div className="space-y-6">
            {/* Genuine / Revoked Credential Summary Card */}
            <div
              className={`rounded-3xl border p-6 shadow-md space-y-5 ${
                isGenuine
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-rose-50/80 border-rose-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isGenuine ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {isGenuine ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                  </div>
                  <div>
                    <span
                      className={`text-[11px] font-extrabold uppercase tracking-wider block ${
                        isGenuine ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isGenuine ? 'Genuine Verified Credential' : isRevoked ? 'Credential Revoked' : 'Not Issued'}
                    </span>
                    <h3 className="text-lg font-extrabold text-stone-900 font-display">
                      {isGenuine
                        ? 'This certificate is authentic and issued by the organization.'
                        : 'This certificate has been revoked and is no longer valid.'}
                    </h3>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 font-mono text-xs font-bold text-stone-800 self-start sm:self-auto">
                  {searchedCert.certificateNumber}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
                    <User className="w-3 h-3" /> Recipient
                  </span>
                  <span className="font-bold text-stone-900 block text-sm">{searchedCert.recipientName}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
                    <Award className="w-3 h-3" /> Award / Category
                  </span>
                  <span className="font-bold text-[#7C2B3F] block text-sm">{searchedCert.achievement}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> Organization
                  </span>
                  <span className="font-bold text-stone-900 block text-sm">{searchedCert.organizationName}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Event</span>
                  <span className="font-bold text-stone-900 block">
                    {searchedCert.eventName}
                    {searchedCert.festName ? ` (${searchedCert.festName})` : ''}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Issue Date
                  </span>
                  <span className="font-bold text-stone-900 block">{searchedCert.issueDate}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Status</span>
                  <span className={`font-bold uppercase inline-flex items-center gap-1 ${isGenuine ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {isGenuine ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    {searchedCert.status}
                  </span>
                </div>
              </div>
            </div>

            {previewImgUrl && (
              <div className="bg-white rounded-3xl border border-stone-200/80 p-4 sm:p-6 shadow-xl">
                <img
                  src={previewImgUrl}
                  alt={`Certificate for ${searchedCert.recipientName}`}
                  className="w-full h-auto rounded-2xl aspect-[1600/1130] object-contain border border-stone-100"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-rose-200 p-10 text-center space-y-3">
            <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h4 className="text-base font-bold text-stone-900">Certificate Not Found</h4>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              No issued certificate matches that reference number or QR code. It may be invalid or not yet issued.
            </p>
          </div>
        )
      )}

      <CertificatePreviewModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        certificate={searchedCert}
      />
    </div>
  );
}
