import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Printer,
  FileText,
  Image as ImageIcon,
  Loader2,
  Edit3
} from 'lucide-react';
import {
  renderCertificateToCanvas,
  downloadCertificatePdf,
  downloadCertificatePng
} from '../../utils/certificateRenderer';

export default function CertificatePreviewModal({
  isOpen,
  onClose,
  certificate,
  templateOverride = null,
  orgLogoOverride = null,
  onEdit = null
}) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [rendering, setRendering] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    if (!isOpen || !certificate) return;
    let active = true;
    setRendering(true);
    renderCertificateToCanvas(certificate, templateOverride, orgLogoOverride)
      .then((canvas) => {
        if (active) {
          setPreviewUrl(canvas.toDataURL('image/png', 1.0));
          setRendering(false);
        }
      })
      .catch((err) => {
        console.error('Certificate render failed:', err);
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, certificate, templateOverride, orgLogoOverride]);

  if (!isOpen || !certificate) return null;

  const handleDownloadPdf = async () => {
    setDownloading('pdf');
    await downloadCertificatePdf(certificate, templateOverride, orgLogoOverride);
    setDownloading('');
  };

  const handleDownloadPng = async () => {
    setDownloading('png');
    await downloadCertificatePng(certificate, templateOverride, orgLogoOverride);
    setDownloading('');
  };

  const handlePrint = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>${certificate.recipientName} - ${certificate.eventName}</title>
          <style>
            @page { size: landscape; margin: 0; }
            body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; background: #fff; }
            img { max-width: 100%; max-height: 100%; object-fit: contain; }
          </style>
        </head>
        <body>
          <img src="${previewUrl}" onload="window.print(); window.close();" />
        </body>
      </html>
    `);
    win.document.close();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6 animate-fade-in">
      <div
        className={`bg-white shadow-2xl border border-stone-200 flex flex-col overflow-hidden transition-all ${
          isFullscreen ? 'w-full h-full rounded-none' : 'w-full max-w-6xl max-h-[92vh] rounded-3xl'
        }`}
      >
        {/* Top Toolbar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-stone-900 truncate font-display">
              Certificate Preview &bull; {certificate.recipientName}
            </h3>
            <p className="text-[11px] text-stone-500 truncate">
              {certificate.eventName} &bull; {certificate.certificateNumber}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Zoom Controls */}
            <div className="inline-flex items-center bg-white border border-stone-200 rounded-xl px-1.5 py-1 gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 15))}
                className="p-1 text-stone-600 hover:text-stone-900 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold text-stone-700 w-10 text-center">{zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(200, z + 15))}
                className="p-1 text-stone-600 hover:text-stone-900 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(certificate)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Certificate</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={rendering || downloading === 'pdf'}
              className="px-3.5 py-2 rounded-xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              {downloading === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={rendering || downloading === 'png'}
              className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              {downloading === 'png' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
              <span>Download PNG</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={rendering}
              className="px-3 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-100 text-stone-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white border border-stone-200 text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Certificate Viewport */}
        <div className="flex-1 overflow-auto bg-stone-200/70 p-4 sm:p-8 flex items-center justify-center">
          {rendering ? (
            <div className="flex flex-col items-center gap-3 text-stone-600 py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C2B3F]" />
              <span className="text-xs font-semibold">Rendering high-resolution certificate...</span>
            </div>
          ) : (
            <div
              className="transition-transform duration-200 origin-center shadow-2xl rounded-lg overflow-hidden bg-white"
              style={{ width: `${zoom}%`, maxWidth: zoom <= 100 ? '960px' : 'none' }}
            >
              <img
                src={previewUrl}
                alt={`Certificate for ${certificate.recipientName}`}
                className="w-full h-auto block aspect-[1600/1130] object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
