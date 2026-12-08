import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Award,
  CheckCircle2,
  AlertCircle,
  Palette,
  Eye,
  FileText,
  Image as ImageIcon,
  Archive,
  Plus,
  X,
  Loader2,
  Edit3,
  Mail,
  Send
} from 'lucide-react';
import { createPortal } from 'react-dom';
import CertificatePreviewModal from '../../components/common/CertificatePreviewModal';
import {
  downloadCertificatePdf,
  downloadCertificatePng,
  downloadCertificatesZip
} from '../../utils/certificateRenderer';

export default function CertificateManager({ currentOrg, orgEvents, orgBookings, orgRequests, orgCerts }) {
  const {
    approveCertificateRequest,
    rejectCertificateRequest,
    updateCertificateTemplate,
    generateCertificates,
    updateCertificateStatus,
    updateCertificate,
    sendCertificateEmail,
    sendBulkCertificateEmails
  } = useApp();

  const [subTab, setSubTab] = useState('review'); // 'review' | 'issued' | 'template'
  const [selectedRequestId, setSelectedRequestId] = useState(orgRequests[0]?.id || null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  // Preview Modal state
  const [previewCert, setPreviewCert] = useState(null);
  const [previewTemplateOverride, setPreviewTemplateOverride] = useState(null);

  // Edit Certificate Modal state
  const [editCertModal, setEditCertModal] = useState(null);
  const [editCertForm, setEditCertForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Bulk ZIP & Email selection
  const [selectedCertIds, setSelectedCertIds] = useState([]);
  const [zipping, setZipping] = useState(false);
  const [sendingCertId, setSendingCertId] = useState(null);
  const [bulkMailing, setBulkMailing] = useState(false);

  // Generate Certificates Modal
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [genEventId, setGenEventId] = useState(orgEvents[0]?.id || '');
  const [genStatus, setGenStatus] = useState('issued');
  const [genType, setGenType] = useState('Participation');
  const [genSelectedEmails, setGenSelectedEmails] = useState([]);
  const [genWinnerOverrides, setGenWinnerOverrides] = useState({});

  // Template Designer state
  const tmpl = currentOrg.certificateTemplate || {
    name: 'Official Template',
    title: 'Certificate of Achievement',
    subtitle: 'This credential is proud to certify and honor',
    bodyText: 'For outstanding achievement as {{achievement}} in {{event_name}} organized by {{organization_name}} on {{event_date}}.',
    signatoryName: currentOrg.contactPerson,
    signatoryTitle: 'Director',
    secondSignatoryName: 'Dean of Student Affairs',
    secondSignatoryTitle: currentOrg.institutionName,
    primaryColor: '#7C2B3F'
  };
  const [templateForm, setTemplateForm] = useState(tmpl);

  const selectedRequest = orgRequests.find((r) => r.id === selectedRequestId) || orgRequests[0] || null;
  const eligibleBookings = orgBookings.filter((b) => Number(b.eventId) === Number(genEventId) && b.bookingStatus !== 'cancelled');

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (selectedRequest) {
      await rejectCertificateRequest(selectedRequest.id, rejectReason || 'Please verify recipient details');
    }
    setRejectModalOpen(false);
    setRejectReason('');
  };

  const handleBulkZip = async () => {
    const targets = selectedCertIds.length > 0 ? orgCerts.filter((c) => selectedCertIds.includes(c.id)) : orgCerts;
    if (targets.length === 0) return;
    setZipping(true);
    await downloadCertificatesZip(targets, currentOrg.name, null, currentOrg.logo);
    setZipping(false);
  };

  const handleBulkEmailPdfs = async () => {
    const targets = selectedCertIds.length > 0
      ? orgCerts.filter((c) => selectedCertIds.includes(c.id) && c.status !== 'revoked')
      : orgCerts.filter((c) => c.status !== 'revoked');
    if (targets.length === 0) return;
    setBulkMailing(true);
    await sendBulkCertificateEmails(targets.map((c) => c.id));
    setBulkMailing(false);
  };

  const handleSingleEmailPdf = async (certId) => {
    setSendingCertId(certId);
    await sendCertificateEmail(certId);
    setSendingCertId(null);
  };

  const handleGenerateSubmit = async (e) => {
    e.preventDefault();
    const eventWinnerReqs = (orgRequests || []).filter((r) => Number(r.eventId) === Number(genEventId));
    const winnerList = eventWinnerReqs.flatMap((r) => r.recipients || []);
    const allCandidates = [...eligibleBookings];
    for (const w of winnerList) {
      if (!allCandidates.some((b) => b.attendeeEmail.toLowerCase() === String(w.email || '').toLowerCase())) {
        allCandidates.push({ attendeeName: w.name, attendeeEmail: w.email });
      }
    }

    const chosen = allCandidates.filter((b) => genSelectedEmails.includes(b.attendeeEmail));
    if (chosen.length === 0) return;

    const defaultAchievementMap = {
      'First Prize': { achievement: 'First Place Winner', certificateType: 'Achievement', rankPosition: 1 },
      'Second Prize': { achievement: 'Second Place Winner', certificateType: 'Achievement', rankPosition: 2 },
      'Third Prize': { achievement: 'Third Place Winner', certificateType: 'Achievement', rankPosition: 3 },
      Participation: { achievement: 'Certificate of Participation', certificateType: 'Participation', rankPosition: 0 },
      Achievement: { achievement: 'Certificate of Achievement', certificateType: 'Achievement', rankPosition: 1 },
      Completion: { achievement: 'Certificate of Completion', certificateType: 'Completion', rankPosition: 0 }
    };
    const fallbackMeta = defaultAchievementMap[genType] || defaultAchievementMap.Participation;

    await generateCertificates({
      eventId: Number(genEventId),
      status: genStatus,
      recipients: chosen.map((b) => {
        const override = genWinnerOverrides[b.attendeeEmail];
        return {
          name: b.attendeeName,
          email: b.attendeeEmail,
          achievement: override?.award || fallbackMeta.achievement,
          certificateType: override?.certificateType || fallbackMeta.certificateType,
          rankPosition: override?.rankPosition ?? fallbackMeta.rankPosition
        };
      })
    });
    setGenerateModalOpen(false);
    setGenSelectedEmails([]);
    setGenWinnerOverrides({});
    setSubTab('issued');
  };

  const openTemplatePreview = () => {
    setPreviewTemplateOverride(templateForm);
    setPreviewCert({
      certificateNumber: 'PREVIEW-TEMPLATE-001',
      recipientName: 'Participant Full Name',
      eventName: orgEvents[0]?.name || 'Campus Event',
      organizationName: currentOrg.name,
      orgLogo: currentOrg.logo,
      achievement: 'First Place Winner',
      certificateType: 'Achievement',
      issueDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      eventDate: orgEvents[0]?.date || '2026',
      signatoryName: templateForm.signatoryName,
      signatoryTitle: templateForm.signatoryTitle,
      secondSignatoryName: templateForm.secondSignatoryName,
      secondSignatoryTitle: templateForm.secondSignatoryTitle
    });
  };

  const openRecipientBatchPreview = (rec) => {
    setPreviewTemplateOverride(currentOrg.certificateTemplate);
    setPreviewCert({
      certificateNumber: 'DRAFT-PREVIEW',
      recipientName: rec.name,
      eventName: selectedRequest.eventName,
      organizationName: currentOrg.name,
      orgLogo: currentOrg.logo,
      achievement: rec.award,
      certificateType: 'Achievement',
      issueDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      eventDate: '2026',
      signatoryName: templateForm.signatoryName,
      signatoryTitle: templateForm.signatoryTitle,
      secondSignatoryName: templateForm.secondSignatoryName,
      secondSignatoryTitle: templateForm.secondSignatoryTitle
    });
  };

  const openEditCertificate = (cert) => {
    const t = cert.templateJson || currentOrg.certificateTemplate || {};
    setPreviewCert(null);
    setEditCertModal(cert);
    setEditCertForm({
      recipientName: cert.recipientName || '',
      recipientEmail: cert.recipientEmail || '',
      eventName: cert.eventName || '',
      festName: cert.festName || '',
      achievement: cert.achievement || '',
      certificateType: cert.certificateType || 'Achievement',
      issueDate: cert.issueDate || '',
      eventDate: cert.eventDate || '',
      signatoryName: cert.signatoryName || '',
      signatoryTitle: cert.signatoryTitle || '',
      secondSignatoryName: cert.secondSignatoryName || '',
      secondSignatoryTitle: cert.secondSignatoryTitle || '',
      title: t.title || 'Certificate of Achievement',
      subtitle: t.subtitle || 'This credential is proud to certify and honor',
      bodyText:
        t.bodyText ||
        'For outstanding achievement as {{achievement}} in {{event_name}} organized by {{organization_name}} on {{event_date}}.',
      primaryColor: t.primaryColor || '#7C2B3F'
    });
  };

  const handleSaveEditCertificate = async (e) => {
    e.preventDefault();
    if (!editCertModal || !editCertForm) return;
    setSavingEdit(true);
    const updated = await updateCertificate(editCertModal.id, {
      recipientName: editCertForm.recipientName,
      recipientEmail: editCertForm.recipientEmail,
      eventName: editCertForm.eventName,
      festName: editCertForm.festName,
      achievement: editCertForm.achievement,
      certificateType: editCertForm.certificateType,
      issueDate: editCertForm.issueDate,
      eventDate: editCertForm.eventDate,
      signatoryName: editCertForm.signatoryName,
      signatoryTitle: editCertForm.signatoryTitle,
      secondSignatoryName: editCertForm.secondSignatoryName,
      secondSignatoryTitle: editCertForm.secondSignatoryTitle,
      templateJson: {
        ...(editCertModal.templateJson || currentOrg.certificateTemplate || {}),
        title: editCertForm.title,
        subtitle: editCertForm.subtitle,
        bodyText: editCertForm.bodyText,
        primaryColor: editCertForm.primaryColor
      }
    });
    setSavingEdit(false);
    if (updated) {
      setEditCertModal(null);
      setPreviewTemplateOverride(null);
      setPreviewCert(updated);
    }
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'issued':
      case 'sent':
        return 'bg-emerald-100 text-emerald-800';
      case 'generated':
        return 'bg-sky-100 text-sky-800';
      case 'draft':
        return 'bg-amber-100 text-amber-800';
      case 'revoked':
        return 'bg-rose-100 text-rose-800';
      default:
        return 'bg-stone-100 text-stone-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900 font-display">Certificate Studio &amp; Management</h2>
          <p className="text-xs text-stone-500">
            Preview, generate, approve, issue, and export certificates in PDF, PNG, or ZIP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab('review')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              subTab === 'review' ? 'bg-[#7C2B3F] text-white' : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            Batch Review ({orgRequests.length})
          </button>
          <button
            onClick={() => setSubTab('issued')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              subTab === 'issued' ? 'bg-[#7C2B3F] text-white' : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            All Certificates ({orgCerts.length})
          </button>
          <button
            onClick={() => setSubTab('template')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
              subTab === 'template' ? 'bg-[#7C2B3F] text-white' : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Template Designer</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: Batch Review */}
      {subTab === 'review' && (
        <>
          {orgRequests.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {orgRequests.map((req) => (
                <button
                  key={req.id}
                  onClick={() => setSelectedRequestId(req.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    selectedRequest?.id === req.id
                      ? 'border-[#7C2B3F] bg-[#F7EBEF] text-[#7C2B3F]'
                      : 'border-stone-200 bg-white text-stone-600'
                  }`}
                >
                  #{req.id} &bull; {req.eventName} ({req.status})
                </button>
              ))}
            </div>
          )}

          {selectedRequest ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Awardees &amp; Recipients ({selectedRequest.recipients.length})
                  </h3>
                  <p className="text-xs text-stone-500">Preview individual certificates before issuing</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                      <tr>
                        <th className="py-3 px-4">Recipient</th>
                        <th className="py-3 px-4">Award</th>
                        <th className="py-3 px-4">Rank</th>
                        <th className="py-3 px-4 text-right">Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium">
                      {selectedRequest.recipients.map((rec, idx) => (
                        <tr key={idx} className="hover:bg-stone-50/70">
                          <td className="py-4 px-4">
                            <span className="font-bold text-stone-900 block">{rec.name}</span>
                            <span className="text-stone-500 font-mono text-[11px]">{rec.email}</span>
                          </td>
                          <td className="py-4 px-4 text-stone-800">{rec.award}</td>
                          <td className="py-4 px-4">
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                              {rec.rank}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openRecipientBatchPreview(rec)}
                              className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview Certificate
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selectedRequest.status === 'approved' && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Approved! Certificates have been issued and emailed.</span>
                  </div>
                )}

                {selectedRequest.status === 'rejected' && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Returned for revision: {selectedRequest.rejectionReason}</span>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-6">
                <h3 className="text-sm font-bold text-stone-900 pb-3 border-b border-stone-100">Batch Metadata</h3>
                <div className="space-y-4 text-xs">
                  <div>
                    <span className="text-stone-400 font-bold block mb-0.5">Target Event:</span>
                    <span className="font-bold text-stone-900 block">{selectedRequest.eventName}</span>
                  </div>
                  <div>
                    <span className="text-stone-400 font-bold block mb-0.5">Submitted By Coordinator:</span>
                    <span className="font-bold text-stone-900 block">{selectedRequest.submittedByCoordinator}</span>
                  </div>
                  <div>
                    <span className="text-stone-400 font-bold block mb-0.5">Submitted On:</span>
                    <span className="text-stone-700 block">{selectedRequest.submittedAt}</span>
                  </div>
                  <div>
                    <span className="text-stone-400 font-bold block mb-0.5">Applied Template:</span>
                    <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 font-semibold inline-block">
                      {selectedRequest.templateName}
                    </span>
                  </div>
                </div>

                {selectedRequest.status === 'pending' ? (
                  <div className="space-y-2 pt-4 border-t border-stone-100">
                    <button
                      onClick={() => approveCertificateRequest(selectedRequest.id)}
                      className="w-full py-3 px-4 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve &amp; Distribute</span>
                    </button>
                    <button
                      onClick={() => setRejectModalOpen(true)}
                      className="w-full py-2.5 px-4 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-xs cursor-pointer"
                    >
                      Reject / Request Changes
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setSubTab('issued')}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white font-bold text-xs cursor-pointer"
                  >
                    Manage Issued Certificates &rarr;
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-stone-200">
              <Award className="w-12 h-12 text-stone-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-stone-700">No pending certificate batches</p>
            </div>
          )}
        </>
      )}

      {/* SUBTAB 2: All Generated & Issued Certificates + Bulk ZIP */}
      {subTab === 'issued' && (
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Generated &amp; Issued Certificates</h3>
              <p className="text-xs text-stone-500">Preview, download PDF/PNG, update status, or export multiple as ZIP</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setGenerateModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Generate Certificates</span>
              </button>

              <button
                onClick={handleBulkEmailPdfs}
                disabled={bulkMailing || orgCerts.length === 0}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {bulkMailing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{selectedCertIds.length > 0 ? `Email Selected (${selectedCertIds.length}) PDFs` : 'Email All PDFs'}</span>
              </button>

              <button
                onClick={handleBulkZip}
                disabled={zipping || orgCerts.length === 0}
                className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {zipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                <span>{selectedCertIds.length > 0 ? `Download Selected (${selectedCertIds.length}) ZIP` : 'Download All ZIP'}</span>
              </button>
            </div>
          </div>

          {orgCerts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-400 font-bold uppercase tracking-wider border-y border-stone-100">
                  <tr>
                    <th className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={selectedCertIds.length === orgCerts.length && orgCerts.length > 0}
                        onChange={(e) => setSelectedCertIds(e.target.checked ? orgCerts.map((c) => c.id) : [])}
                        className="accent-[#7C2B3F]"
                      />
                    </th>
                    <th className="py-3 px-3">Recipient</th>
                    <th className="py-3 px-3">Event &amp; Award</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orgCerts.map((c) => (
                    <tr key={c.id} className="hover:bg-stone-50/70">
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={selectedCertIds.includes(c.id)}
                          onChange={(e) =>
                            setSelectedCertIds((prev) =>
                              e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                            )
                          }
                          className="accent-[#7C2B3F]"
                        />
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-bold text-stone-900 block">{c.recipientName}</span>
                        <span className="text-stone-500 font-mono text-[11px]">{c.recipientEmail}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-semibold text-stone-800 block">{c.eventName}</span>
                        <span className="text-[#7C2B3F] text-[11px]">{c.achievement} &bull; {c.certificateNumber}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <select
                          value={c.status}
                          onChange={(e) => updateCertificateStatus(c.id, e.target.value)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold uppercase border border-stone-200 ${statusBadge(c.status)}`}
                        >
                          <option value="draft">Draft</option>
                          <option value="generated">Generated</option>
                          <option value="issued">Issued</option>
                          <option value="sent">Sent (Emailed)</option>
                          <option value="revoked">Revoked</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setPreviewTemplateOverride(null);
                              setPreviewCert(c);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Preview
                          </button>
                          <button
                            onClick={() => handleSingleEmailPdf(c.id)}
                            disabled={sendingCertId === c.id || c.status === 'revoked'}
                            title="Send Congratulatory Email with PDF Attachment"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white disabled:opacity-40 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            {sendingCertId === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                            <span>Mail PDF</span>
                          </button>
                          <button
                            onClick={() => openEditCertificate(c)}
                            title="Edit Certificate"
                            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => downloadCertificatePdf(c, null, currentOrg.logo)}
                            title="Download PDF"
                            className="p-1.5 rounded-lg bg-[#F7EBEF] text-[#7C2B3F] hover:bg-[#7C2B3F] hover:text-white cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => downloadCertificatePng(c, null, currentOrg.logo)}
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
            <div className="p-10 text-center text-xs text-stone-500">
              No certificates generated yet. Click "Generate Certificates" or approve a coordinator batch.
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: Template Designer */}
      {subTab === 'template' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-stone-900">Customize Certificate Template</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Certificate Title</label>
                <input
                  type="text"
                  value={templateForm.title}
                  onChange={(e) => setTemplateForm({ ...templateForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={templateForm.subtitle}
                  onChange={(e) => setTemplateForm({ ...templateForm, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Body Text (Supports Placeholders)</label>
                <textarea
                  rows="3"
                  value={templateForm.bodyText}
                  onChange={(e) => setTemplateForm({ ...templateForm, bodyText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                ></textarea>
                <span className="text-[10px] text-stone-400 block mt-1">
                  Placeholders: {'{{participant_name}}'}, {'{{event_name}}'}, {'{{organization_name}}'}, {'{{achievement}}'}, {'{{event_date}}'}, {'{{certificate_id}}'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Signatory 1</label>
                  <input
                    type="text"
                    value={templateForm.signatoryName}
                    onChange={(e) => setTemplateForm({ ...templateForm, signatoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Signatory 2</label>
                  <input
                    type="text"
                    value={templateForm.secondSignatoryName}
                    onChange={(e) => setTemplateForm({ ...templateForm, secondSignatoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={openTemplatePreview}
                  className="flex-1 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4" /> Preview Certificate
                </button>
                <button
                  type="button"
                  onClick={() => updateCertificateTemplate(currentOrg.id, templateForm)}
                  className="flex-1 py-2.5 rounded-xl bg-[#7C2B3F] text-white font-bold cursor-pointer"
                >
                  Save Template
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 flex flex-col items-center justify-center text-center space-y-4">
            <Award className="w-12 h-12 text-[#7C2B3F]" />
            <h4 className="text-base font-bold text-stone-900 font-display">High-Resolution Template Preview</h4>
            <p className="text-xs text-stone-500 max-w-sm">
              Click "Preview Certificate" to inspect the exact 1600&times;1130 output with your organization logo, QR verification seal, zoom controls, and PDF/PNG export.
            </p>
            <button
              type="button"
              onClick={openTemplatePreview}
              className="px-5 py-2.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Certificate</span>
            </button>
          </div>
        </div>
      )}

      {/* Generate Certificates Modal */}
      {generateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setGenerateModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-stone-100 text-stone-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-extrabold text-stone-900 font-display">Generate Certificates for Participants</h3>

            <form onSubmit={handleGenerateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Select Event</label>
                <select
                  value={genEventId}
                  onChange={(e) => {
                    setGenEventId(e.target.value);
                    setGenSelectedEmails([]);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                >
                  {orgEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Certificate Type</label>
                  <select
                    value={genType}
                    onChange={(e) => {
                      setGenType(e.target.value);
                      setGenWinnerOverrides({});
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  >
                    <option value="Participation">Participation Certificate</option>
                    <option value="First Prize">First Prize Winner</option>
                    <option value="Second Prize">Second Prize Winner</option>
                    <option value="Third Prize">Third Prize Winner</option>
                    <option value="Achievement">Achievement</option>
                    <option value="Completion">Completion</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Initial Status</label>
                  <select
                    value={genStatus}
                    onChange={(e) => setGenStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  >
                    <option value="draft">Draft</option>
                    <option value="generated">Generated</option>
                    <option value="issued">Issued</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="block font-semibold text-stone-700">Select Recipients</label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(() => {
                      const eventWinners = (orgRequests || [])
                        .filter((r) => Number(r.eventId) === Number(genEventId))
                        .flatMap((r) => r.recipients || []);
                      return eventWinners.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const overrides = {};
                            const emails = [];
                            eventWinners.forEach((w, idx) => {
                              if (w.email) {
                                emails.push(w.email);
                                overrides[w.email] = {
                                  award: w.award || 'First Place Winner',
                                  certificateType: 'Achievement',
                                  rankPosition: w.rankPosition || idx + 1
                                };
                              }
                            });
                            setGenWinnerOverrides(overrides);
                            setGenSelectedEmails(emails);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#F7EBEF] text-[#7C2B3F] font-bold text-[11px] hover:bg-[#efdae1] cursor-pointer"
                        >
                          Fetch Winner Data ({eventWinners.length})
                        </button>
                      ) : null;
                    })()}
                    {eligibleBookings.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setGenWinnerOverrides({});
                            setGenSelectedEmails(eligibleBookings.filter((b) => b.checkedIn).map((b) => b.attendeeEmail));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-[11px] hover:bg-emerald-100 cursor-pointer"
                        >
                          Checked-In
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGenWinnerOverrides({});
                            setGenSelectedEmails(eligibleBookings.map((b) => b.attendeeEmail));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 font-bold text-[11px] hover:bg-stone-200 cursor-pointer"
                        >
                          Select All
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {(() => {
                  const eventWinners = (orgRequests || [])
                    .filter((r) => Number(r.eventId) === Number(genEventId))
                    .flatMap((r) => r.recipients || []);
                  const combined = [...eligibleBookings];
                  for (const w of eventWinners) {
                    if (w.email && !combined.some((b) => b.attendeeEmail.toLowerCase() === w.email.toLowerCase())) {
                      combined.push({ id: `w-${w.email}`, attendeeName: w.name, attendeeEmail: w.email, award: w.award });
                    }
                  }
                  return combined.length > 0 ? (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto p-2 rounded-xl bg-stone-50 border border-stone-200">
                      {combined.map((b) => {
                        const winMeta = genWinnerOverrides[b.attendeeEmail] || eventWinners.find((w) => w.email === b.attendeeEmail);
                        return (
                          <label key={b.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={genSelectedEmails.includes(b.attendeeEmail)}
                                onChange={(e) =>
                                  setGenSelectedEmails((prev) =>
                                    e.target.checked ? [...prev, b.attendeeEmail] : prev.filter((em) => em !== b.attendeeEmail)
                                  )
                                }
                                className="accent-[#7C2B3F]"
                              />
                              <span className="font-bold text-stone-800 truncate">{b.attendeeName}</span>
                              {winMeta?.award && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                                  {winMeta.award}
                                </span>
                              )}
                            </span>
                            <span className="text-stone-400 font-mono truncate">{b.attendeeEmail}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-stone-400">No eligible registrations or winner submissions for this event.</p>
                  );
                })()}
              </div>

              <button
                type="submit"
                disabled={genSelectedEmails.length === 0}
                className="w-full py-2.5 rounded-xl bg-[#7C2B3F] disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                Generate ({genSelectedEmails.length}) Certificate(s)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <h3 className="text-lg font-extrabold text-stone-900">Return Batch to Coordinator</h3>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <textarea
                rows="3"
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain what needs to be corrected..."
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs"
              ></textarea>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">
                  Confirm Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shared High-Res Certificate Preview & Download Modal */}
      <CertificatePreviewModal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        certificate={previewCert}
        templateOverride={previewTemplateOverride}
        orgLogoOverride={currentOrg.logo}
        onEdit={previewCert?.id ? openEditCertificate : null}
      />

      {/* Manual Edit Certificate Modal */}
      {editCertModal && editCertForm && createPortal(
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setEditCertModal(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-stone-100 text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-extrabold text-stone-900 font-display mb-1">Edit Certificate Manually</h3>
            <p className="text-xs text-stone-500 mb-5">
              Certificate ID: <span className="font-mono font-bold">{editCertModal.certificateNumber}</span>
            </p>

            <form onSubmit={handleSaveEditCertificate} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Recipient Name *</label>
                  <input
                    type="text"
                    required
                    value={editCertForm.recipientName}
                    onChange={(e) => setEditCertForm({ ...editCertForm, recipientName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Recipient Email *</label>
                  <input
                    type="email"
                    required
                    value={editCertForm.recipientEmail}
                    onChange={(e) => setEditCertForm({ ...editCertForm, recipientEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Event Name *</label>
                  <input
                    type="text"
                    required
                    value={editCertForm.eventName}
                    onChange={(e) => setEditCertForm({ ...editCertForm, eventName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Fest Name (Optional)</label>
                  <input
                    type="text"
                    value={editCertForm.festName}
                    onChange={(e) => setEditCertForm({ ...editCertForm, festName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Achievement / Award *</label>
                  <input
                    type="text"
                    required
                    value={editCertForm.achievement}
                    onChange={(e) => setEditCertForm({ ...editCertForm, achievement: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Certificate Type</label>
                  <input
                    type="text"
                    value={editCertForm.certificateType}
                    onChange={(e) => setEditCertForm({ ...editCertForm, certificateType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Accent Color</label>
                  <input
                    type="color"
                    value={editCertForm.primaryColor}
                    onChange={(e) => setEditCertForm({ ...editCertForm, primaryColor: e.target.value })}
                    className="w-full h-9 px-1 py-1 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Issue Date</label>
                  <input
                    type="text"
                    value={editCertForm.issueDate}
                    onChange={(e) => setEditCertForm({ ...editCertForm, issueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Event Date</label>
                  <input
                    type="text"
                    value={editCertForm.eventDate}
                    onChange={(e) => setEditCertForm({ ...editCertForm, eventDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Certificate Title</label>
                  <input
                    type="text"
                    value={editCertForm.title}
                    onChange={(e) => setEditCertForm({ ...editCertForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={editCertForm.subtitle}
                    onChange={(e) => setEditCertForm({ ...editCertForm, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Body Text</label>
                <textarea
                  rows="2"
                  value={editCertForm.bodyText}
                  onChange={(e) => setEditCertForm({ ...editCertForm, bodyText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Signatory 1 Name</label>
                  <input
                    type="text"
                    value={editCertForm.signatoryName}
                    onChange={(e) => setEditCertForm({ ...editCertForm, signatoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Signatory 1 Title</label>
                  <input
                    type="text"
                    value={editCertForm.signatoryTitle}
                    onChange={(e) => setEditCertForm({ ...editCertForm, signatoryTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Signatory 2 Name</label>
                  <input
                    type="text"
                    value={editCertForm.secondSignatoryName}
                    onChange={(e) => setEditCertForm({ ...editCertForm, secondSignatoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Signatory 2 Title</label>
                  <input
                    type="text"
                    value={editCertForm.secondSignatoryTitle}
                    onChange={(e) => setEditCertForm({ ...editCertForm, secondSignatoryTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditCertModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-6 py-2.5 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold shadow-md cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save & Preview Updated Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
