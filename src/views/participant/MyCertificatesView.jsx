import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Award, Eye, Download, Calendar, Building2, Sparkles, Lock } from 'lucide-react';
import CertificatePreviewModal from '../../components/common/CertificatePreviewModal';
import { downloadCertificatePdf } from '../../utils/certificateRenderer';

export default function MyCertificatesView() {
  const { currentUser, certificates, navigateTo } = useApp();
  const [previewCert, setPreviewCert] = useState(null);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4 animate-fade-in">
        <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-extrabold text-stone-900 font-display">Sign In Required</h2>
        <p className="text-xs text-stone-500">
          Please sign in to access your issued certificates, or use Public Certificate Verification with your Certificate ID.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={() => navigateTo('login')}
            className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer"
          >
            Sign In
          </button>
          <button
            onClick={() => navigateTo('verify-cert')}
            className="px-5 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 text-xs font-bold cursor-pointer"
          >
            Verify Certificate
          </button>
        </div>
      </div>
    );
  }

  // Backend already scopes certificates to req.user.email, and we enforce matching email here too
  const myCerts = certificates.filter(
    (c) =>
      c.recipientEmail?.toLowerCase() === currentUser.email?.toLowerCase() &&
      ['issued', 'sent'].includes(c.status)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7EBEF] text-[#7C2B3F] text-xs font-bold mb-2">
          <Award className="w-3.5 h-3.5" />
          <span>Participant Workspace</span>
        </div>
        <h1 className="text-3xl font-extrabold text-stone-900 font-display">My Certificates</h1>
        <p className="text-xs text-stone-500 mt-1">
          Preview and download official certificates issued to <strong>{currentUser.email}</strong>
        </p>
      </div>

      {myCerts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myCerts.map((cert) => (
            <div
              key={cert.id}
              className="bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl transition-all p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wider">
                    {cert.certificateType || 'Achievement'}
                  </span>
                  <span className="font-mono text-[10px] text-stone-400">{cert.certificateNumber}</span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-stone-900 font-display">{cert.eventName}</h3>
                  {cert.festName && (
                    <span className="text-xs font-semibold text-indigo-600 block mt-0.5">
                      <Sparkles className="w-3 h-3 inline mr-1" />
                      {cert.festName}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-stone-600 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-[#7C2B3F]" />
                    <span className="font-semibold">{cert.organizationName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    <span>Issued: {cert.issueDate}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setPreviewCert(cert)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  onClick={() => downloadCertificatePdf(cert)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-12 text-center space-y-2 max-w-md mx-auto">
          <Award className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="text-base font-bold text-stone-800">No Certificates Issued Yet</h3>
          <p className="text-xs text-stone-500">
            Certificates issued to {currentUser.email} by event organizations will appear here automatically.
          </p>
        </div>
      )}

      <CertificatePreviewModal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        certificate={previewCert}
      />
    </div>
  );
}
