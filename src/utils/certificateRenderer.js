import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

function sanitizeFilename(str) {
  return (str || 'Certificate')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

export function buildCertificateFilename(cert, ext = 'pdf') {
  const name = sanitizeFilename(cert.recipientName);
  const event = sanitizeFilename(cert.eventName);
  return `${name}_${event}_Certificate.${ext}`;
}

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = (text || '').split(/\s+/);
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
  }
  return currentY;
}

function getCategoryCertificateContent(cert, tmpl = {}) {
  const ach = String(cert.achievement || '').toLowerCase();
  const cType = String(cert.certificateType || '').toLowerCase();
  const rank = Number(cert.rankPosition || 0);

  let mainHeading = 'CERTIFICATE';
  let subHeading = 'OF ACHIEVEMENT';
  let sealTop = new Date().getFullYear().toString();
  let sealBottom = 'AWARD';
  let defaultBody =
    'For distinguished achievement as {{achievement}} in {{event_name}} organized by {{organization_name}} on {{event_date}}.';

  if (ach.includes('first') || ach.includes('1st') || ach.includes('winner') && !ach.includes('runner') || rank === 1 && !ach.includes('particip')) {
    subHeading = 'OF EXCELLENCE — FIRST PRIZE';
    sealTop = '1ST';
    sealBottom = 'PRIZE';
    defaultBody =
      'In recognition of outstanding performance, creativity, and dedication in securing First Prize in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  } else if (ach.includes('second') || ach.includes('2nd') || ach.includes('runner') || rank === 2) {
    subHeading = 'OF MERIT — SECOND PRIZE';
    sealTop = '2ND';
    sealBottom = 'PRIZE';
    defaultBody =
      'In recognition of commendable skill, effort, and achievement in securing Second Prize in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  } else if (ach.includes('third') || ach.includes('3rd') || rank === 3) {
    subHeading = 'OF MERIT — THIRD PRIZE';
    sealTop = '3RD';
    sealBottom = 'PRIZE';
    defaultBody =
      'In recognition of notable performance and securing Third Prize in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  } else if (ach.includes('particip') || cType.includes('particip') || ach.includes('attend') || ach.includes('delegate')) {
    subHeading = 'OF PARTICIPATION';
    sealTop = new Date().getFullYear().toString();
    sealBottom = 'PARTICIPANT';
    defaultBody =
      'For active participation and valuable engagement in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  }

  const isGenericTemplateBody =
    !tmpl.bodyText ||
    tmpl.bodyText.includes('demonstrated extraordinary proficiency') ||
    tmpl.bodyText.includes('outstanding achievement as {{achievement}}');

  const rawBody = isGenericTemplateBody ? defaultBody : tmpl.bodyText;
  const resolvedTitle = tmpl.title && tmpl.title !== 'Certificate of Achievement' ? tmpl.title : null;

  return {
    mainHeading,
    subHeading: resolvedTitle ? resolvedTitle.replace(/^certificate\s*/i, '').toUpperCase() || subHeading : subHeading,
    sealTop,
    sealBottom,
    rawBody
  };
}

export async function renderCertificateToCanvas(cert, templateOverride = null, orgLogoOverride = null) {
  const tmpl = templateOverride || cert.templateJson || {};
  const primaryColor = tmpl.primaryColor || '#7C2B3F';
  const cat = getCategoryCertificateContent(cert, tmpl);
  const subtitle = tmpl.subtitle || 'THIS CERTIFICATE IS PROUDLY PRESENTED TO';

  const resolvedBody = cat.rawBody
    .replace(/\{\{participant_name\}\}/gi, cert.recipientName || '')
    .replace(/\{\{recipient_name\}\}/gi, cert.recipientName || '')
    .replace(/\{\{event_name\}\}/gi, cert.eventName || '')
    .replace(/\{\{organization_name\}\}/gi, cert.organizationName || '')
    .replace(/\{\{achievement\}\}/gi, cert.achievement || '')
    .replace(/\{\{event_date\}\}/gi, cert.eventDate || cert.issueDate || '')
    .replace(/\{\{certificate_id\}\}/gi, cert.certificateNumber || '');

  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1130;
  const ctx = canvas.getContext('2d');

  // Crisp White Paper Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle radial warmth on right side
  const bgGrad = ctx.createRadialGradient(920, 565, 80, 920, 565, 900);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(1, '#FAF7F5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Left Flowing Maroon Wave Ribbon
  ctx.save();
  const waveGrad = ctx.createLinearGradient(0, 0, 290, 1130);
  waveGrad.addColorStop(0, '#5A102A');
  waveGrad.addColorStop(0.5, primaryColor);
  waveGrad.addColorStop(1, '#4A0D22');
  ctx.fillStyle = waveGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(255, 0);
  ctx.bezierCurveTo(305, 220, 175, 420, 225, 650);
  ctx.bezierCurveTo(265, 840, 295, 980, 245, 1130);
  ctx.lineTo(0, 1130);
  ctx.closePath();
  ctx.fill();

  // Secondary overlapping wave curve for depth
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(185, 0);
  ctx.bezierCurveTo(240, 260, 110, 520, 170, 780);
  ctx.bezierCurveTo(210, 940, 220, 1050, 180, 1130);
  ctx.lineTo(0, 1130);
  ctx.closePath();
  ctx.fill();

  // Gold Dotted Wave Pattern along the left maroon ribbon
  for (let row = 0; row < 54; row++) {
    const y = 20 + row * 20.5;
    const baseWaveX = 165 + Math.sin(row * 0.17) * 42;
    for (let col = 0; col < 5; col++) {
      const x = baseWaveX + col * 13;
      const alpha = 0.72 - col * 0.11;
      ctx.fillStyle = `rgba(243, 210, 122, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.4 - col * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Metallic Gold Inner Frame with soft inner shadow
  const goldGrad = ctx.createLinearGradient(40, 40, 1560, 1090);
  goldGrad.addColorStop(0, '#9E7422');
  goldGrad.addColorStop(0.25, '#F3D27A');
  goldGrad.addColorStop(0.5, '#C89B3C');
  goldGrad.addColorStop(0.75, '#F5DC93');
  goldGrad.addColorStop(1, '#8D651B');

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);
  ctx.restore();

  ctx.strokeStyle = 'rgba(200, 155, 60, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, canvas.width - 112, canvas.height - 112);

  const contentCenterX = 875;

  // Organization Logo (subtle watermark + centered white badge with shadow)
  const logoImg = await loadImageSafe(orgLogoOverride || cert.orgLogo || '/images/eventra-logo.png');
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.04;
    ctx.drawImage(logoImg, contentCenterX - 240, 320, 480, 480);
    ctx.restore();

    // Top Center White Logo Badge with soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(contentCenterX - 45, 86, 90, 90, 18);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(contentCenterX - 45, 86, 90, 90, 18);
    ctx.stroke();
    ctx.restore();

    const maxLogoSize = 70;
    const ratio = Math.min(maxLogoSize / (logoImg.width || maxLogoSize), maxLogoSize / (logoImg.height || maxLogoSize));
    const drawW = (logoImg.width || maxLogoSize) * ratio;
    const drawH = (logoImg.height || maxLogoSize) * ratio;
    ctx.drawImage(logoImg, contentCenterX - drawW / 2, 131 - drawH / 2, drawW, drawH);
  }

  ctx.textAlign = 'center';

  // Organization & Fest Name
  ctx.fillStyle = primaryColor;
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((cert.organizationName || '').toUpperCase(), contentCenterX, 208);

  if (cert.festName) {
    ctx.fillStyle = '#697078';
    ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(cert.festName.toUpperCase(), contentCenterX, 234);
  }

  // Main Certificate Heading ("CERTIFICATE" + "OF EXCELLENCE — FIRST PRIZE")
  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.fillText(cat.mainHeading, contentCenterX, cert.festName ? 316 : 302);

  ctx.fillStyle = '#3F3F46';
  ctx.font = '600 28px Georgia, serif';
  ctx.fillText(cat.subHeading, contentCenterX, cert.festName ? 358 : 344);

  // Subtitle
  ctx.fillStyle = '#52525B';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.toUpperCase(), contentCenterX, 418);

  // Recipient Name (classic cursive/italic serif)
  ctx.fillStyle = '#18181B';
  ctx.font = 'italic bold 76px Georgia, serif';
  ctx.fillText(cert.recipientName || 'Participant', contentCenterX, 515);

  // Metallic Gold Divider Line under Recipient Name
  const lineGrad = ctx.createLinearGradient(contentCenterX - 310, 540, contentCenterX + 310, 540);
  lineGrad.addColorStop(0, 'rgba(200, 155, 60, 0.15)');
  lineGrad.addColorStop(0.5, '#C89B3C');
  lineGrad.addColorStop(1, 'rgba(200, 155, 60, 0.15)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(contentCenterX - 310, 540);
  ctx.lineTo(contentCenterX + 310, 540);
  ctx.stroke();

  // Body Text (category-specific)
  ctx.fillStyle = '#3F444A';
  ctx.font = 'italic 23px Georgia, serif';
  wrapText(ctx, resolvedBody, contentCenterX, 594, 860, 36);

  // Gold & Maroon Award Medallion Seal with Ribbon Tails (Right Side)
  const sealX = 1410;
  const sealY = 468;
  ctx.save();
  // Ribbon tails
  const tailGrad = ctx.createLinearGradient(sealX - 40, sealY + 40, sealX + 40, sealY + 145);
  tailGrad.addColorStop(0, '#D4A548');
  tailGrad.addColorStop(1, '#F3D27A');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(sealX - 28, sealY + 42);
  ctx.lineTo(sealX - 46, sealY + 142);
  ctx.lineTo(sealX - 18, sealY + 124);
  ctx.lineTo(sealX - 4, sealY + 144);
  ctx.lineTo(sealX - 2, sealY + 45);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sealX + 28, sealY + 42);
  ctx.lineTo(sealX + 46, sealY + 142);
  ctx.lineTo(sealX + 18, sealY + 124);
  ctx.lineTo(sealX + 4, sealY + 144);
  ctx.lineTo(sealX + 2, sealY + 45);
  ctx.closePath();
  ctx.fill();

  // Scalloped gold outer rosette
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#D4A548';
  ctx.beginPath();
  const spikes = 24;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 68 : 60;
    const angle = (i * Math.PI) / spikes;
    const px = sealX + Math.cos(angle) * r;
    const py = sealY + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Maroon inner medallion
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F3D27A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#F8E3A3';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(cat.sealTop, sealX, sealY - 2);
  ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(cat.sealBottom, sealX, sealY + 18);

  // Bottom Section: Signatory 1 (Left), QR Code (Center), Signatory 2 & Date (Right)
  // Signatory 1
  ctx.textAlign = 'center';
  ctx.fillStyle = '#18181B';
  ctx.font = 'italic bold 26px Georgia, serif';
  ctx.fillText(cert.signatoryName || 'Director', 480, 888);
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(350, 904);
  ctx.lineTo(610, 904);
  ctx.stroke();
  ctx.fillStyle = '#27272A';
  ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SIGNATURE', 480, 932);
  ctx.fillStyle = '#697078';
  ctx.font = '14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${cert.signatoryName || ''}${cert.signatoryTitle ? ` • ${cert.signatoryTitle}` : ''}`, 480, 956);

  // QR Verification Seal (Center)
  const qrCanvas = document.createElement('canvas');
  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://eventra-alpha-nine.vercel.app';
  await QRCode.toCanvas(qrCanvas, `${origin}/#/verify-cert/${cert.certificateNumber}`, {
    width: 140,
    margin: 1,
    color: { dark: primaryColor, light: '#FFFFFF' }
  });
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(contentCenterX - 74, 818, 148, 148, 14);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(qrCanvas, contentCenterX - 64, 828, 128, 128);

  ctx.fillStyle = '#697078';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(cert.certificateNumber || '', contentCenterX, 990);
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('VERIFIED CREDENTIAL', contentCenterX, 1012);

  // Date & Second Signatory (Right)
  ctx.fillStyle = '#18181B';
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.fillText(cert.issueDate || cert.eventDate || '', 1270, 888);
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1140, 904);
  ctx.lineTo(1400, 904);
  ctx.stroke();
  ctx.fillStyle = '#27272A';
  ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DATE', 1270, 932);
  ctx.fillStyle = '#697078';
  ctx.font = '14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(cert.secondSignatoryName ? `${cert.secondSignatoryName}` : (cert.eventName || ''), 1270, 956);

  return canvas;
}

export async function downloadCertificatePng(cert, templateOverride = null, orgLogoOverride = null) {
  const canvas = await renderCertificateToCanvas(cert, templateOverride, orgLogoOverride);
  const url = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  link.download = buildCertificateFilename(cert, 'png');
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function createPdfFromCanvas(canvas) {
  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
    compress: true
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'PNG', 0, 0, pageW, pageH, undefined, 'FAST');
  return pdf;
}

export async function downloadCertificatePdf(cert, templateOverride = null, orgLogoOverride = null) {
  const canvas = await renderCertificateToCanvas(cert, templateOverride, orgLogoOverride);
  const pdf = createPdfFromCanvas(canvas);
  pdf.save(buildCertificateFilename(cert, 'pdf'));
}

export async function downloadCertificatesZip(certs, orgName = 'Eventra', templateOverride = null, orgLogoOverride = null) {
  const zip = new JSZip();
  for (const cert of certs) {
    const canvas = await renderCertificateToCanvas(cert, templateOverride, orgLogoOverride);
    const pdf = createPdfFromCanvas(canvas);
    const pdfBlob = pdf.output('blob');
    zip.file(buildCertificateFilename(cert, 'pdf'), pdfBlob);
  }
  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(orgName)}_Certificates.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
