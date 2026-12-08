import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Award, Search, XCircle, Eye, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import CertificatePreviewModal from '../components/common/CertificatePreviewModal';
import {
  renderCertificateToCanvas,
  downloadCertificatePdf,
  downloadCertificatePng
} from '../utils/certificateRenderer';

export default function VerifyCertificateView() {
  const { route } = useApp();
  const certNumberFromParam = route.param;

  const [searchCode, setSearchCode] = useState(certNumberFromParam || '');
  const [searchedCert, setSearchedCert] = useState(null);
  const [previewImgUrl, setPreviewImgUrl] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const performLookup = async (code) => {
    if (!code.trim()) return;
    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/public/verify-certificate?code=${encodeURIComponent(code.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setSearchedCert(data.certificate || null);
        if (data.certificate) {
          const canvas = await renderCertificateToCanvas(data.certificate);
          setPreviewImgUrl(canvas.toDataURL('image/png', 1.0));
        } else {
          setPreviewImgUrl('');
        }
      } else {
        setSearchedCert(null);
        setPreviewImgUrl('');
      }
    } catch {
      setSearchedCert(null);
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8 animate-fade-in">
      <div className="text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-3">
          <Award className="w-4 h-4 text-amber-700" />
          <span>Official Credential Registry</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 font-display">
          Public Certificate Verification
        </h1>
        <p className="text-stone-500 text-xs mt-1.5">
          Enter an exact Certificate Number to verify authenticity, preview the credential, or download a copy.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-3.5 text-stone-400" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Enter Certificate Number"
              className="w-full pl-11 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify'}
          </button>
        </form>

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
          <div className="bg-white rounded-3xl border border-stone-200/80 p-4 sm:p-6 shadow-xl">
            <img
              src={previewImgUrl}
              alt={`Certificate for ${searchedCert.recipientName}`}
              className="w-full h-auto rounded-2xl aspect-[1600/1130] object-contain border border-stone-100"
            />
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-rose-200 p-10 text-center space-y-3">
            <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h4 className="text-base font-bold text-stone-900">Certificate Not Found</h4>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              No issued certificate matches that reference number.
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
