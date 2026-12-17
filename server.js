import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getPool, initDatabase, hashPassword, verifyPassword, checkDatabaseConnection } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.API_PORT || 5000;
const SENDER_EMAIL = process.env.MAIL_FROM_ADDRESS || process.env.MAIL_USERNAME || 'noreply@eventra.app';

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Security headers & anti-scraping protection
const rateLimitStore = new Map();
function createRateLimiter(windowMs, maxRequests, keyPrefix) {
  return (req, res, next) => {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').toString().split(',')[0].trim();
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const entry = rateLimitStore.get(key);
    if (!entry || now > entry.resetAt) {
      rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    return next();
  };
}

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  if (req.path.startsWith('/api')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cache-Control', 'no-store');
    const ua = String(req.headers['user-agent'] || '').toLowerCase();
    if (/scrapy|httrack|ahrefsbot|semrushbot|mj12bot|dotbot|bytespider|gptbot|claudebot|ccbot/.test(ua)) {
      return res.status(403).json({ error: 'Automated scraping is not permitted.' });
    }
  }
  next();
});

app.use('/api/auth/login', createRateLimiter(15 * 60 * 1000, 15, 'login'));
app.use('/api', createRateLimiter(60 * 1000, 200, 'api'));

// Mappers (never expose password!)
const mapOrg = (r) => ({
  id: r.id,
  name: r.name,
  slug: r.slug,
  orgType: r.org_type,
  institutionName: r.institution_name,
  description: r.description,
  contactPerson: r.contact_person,
  email: r.email,
  phone: r.phone,
  address: r.address,
  logo: r.logo || '/images/eventra-logo.png',
  status: r.status,
  features: typeof r.features_json === 'string' ? JSON.parse(r.features_json) : (r.features_json || {}),
  certificateTemplate: typeof r.certificate_template_json === 'string' ? JSON.parse(r.certificate_template_json) : (r.certificate_template_json || {})
});

const mapUser = (r) => ({
  id: r.id,
  name: r.name,
  username: r.username,
  email: r.email,
  role: r.role,
  phone: r.phone,
  organizationId: r.organization_id,
  status: r.status,
  title: r.title,
  avatar: r.avatar,
  mustChangePassword: Boolean(r.must_change_password),
  lastLoginAt: r.last_login_at,
  createdAt: r.created_at
});

const mapFest = (r) => ({
  id: r.id,
  organizationId: r.organization_id,
  name: r.name,
  slug: r.slug,
  description: r.description,
  startDate: r.start_date,
  endDate: r.end_date,
  venue: r.venue,
  banner: r.banner || '',
  status: r.status,
  createdAt: r.created_at
});

const mapEvent = (r) => ({
  id: r.id,
  organizationId: r.organization_id,
  festId: r.fest_id,
  name: r.name,
  slug: r.slug,
  category: r.category,
  categorySlug: r.category_slug,
  description: r.description,
  eventType: r.event_type,
  ticketPrice: Number(r.ticket_price || 0),
  participationType: r.participation_type,
  minTeamSize: Number(r.min_team_size || 1),
  maxTeamSize: Number(r.max_team_size || 1),
  date: r.event_date,
  startTime: r.start_time,
  endTime: r.end_time,
  venue: r.venue,
  maxParticipants: r.max_participants,
  currentParticipants: r.current_participants,
  rules: r.rules,
  contactEmail: r.contact_email,
  contactPhone: r.contact_phone,
  status: r.status,
  visibility: r.visibility || 'public',
  isFeatured: Boolean(r.is_featured),
  banner: r.banner,
  assignedCoordinator: r.assigned_coordinator
});

const mapBooking = (r) => ({
  id: r.id,
  bookingReference: r.booking_reference,
  eventId: r.event_id,
  eventName: r.event_name,
  attendeeName: r.attendee_name,
  attendeeEmail: r.attendee_email,
  attendeePhone: r.attendee_phone,
  institution: r.institution,
  ticketType: r.ticket_type,
  amount: Number(r.amount || 0),
  paymentStatus: r.payment_status,
  transactionRef: r.transaction_ref,
  bookingStatus: r.booking_status,
  qrToken: r.qr_token,
  teamName: r.team_name,
  teamSize: Number(r.team_size || 1),
  teamMembers: (() => {
    if (!r.team_members) return [];
    try { return JSON.parse(r.team_members); } catch { return []; }
  })(),
  checkedIn: Boolean(r.checked_in),
  checkedInAt: r.checked_in_at,
  createdAt: r.created_at_label
});

const mapRequest = (r) => ({
  id: r.id,
  eventId: r.event_id,
  eventName: r.event_name,
  organizationId: r.organization_id,
  submittedByCoordinator: r.submitted_by_coordinator,
  submittedAt: r.submitted_at_label,
  templateName: r.template_name,
  status: r.status,
  notes: r.notes,
  rejectionReason: r.rejection_reason,
  recipients: typeof r.recipients_json === 'string' ? JSON.parse(r.recipients_json) : (r.recipients_json || [])
});

const mapCert = (r) => ({
  id: r.id,
  certificateNumber: r.certificate_number,
  eventId: r.event_id,
  eventName: r.event_name,
  festName: r.fest_name,
  organizationName: r.organization_name,
  orgLogo: r.org_logo || '/images/eventra-logo.png',
  recipientName: r.recipient_name,
  recipientEmail: r.recipient_email,
  achievement: r.achievement,
  certificateType: r.certificate_type || 'Achievement',
  rankPosition: r.rank_position,
  issueDate: r.issue_date,
  eventDate: r.event_date,
  signatoryName: r.signatory_name,
  signatoryTitle: r.signatory_title,
  secondSignatoryName: r.second_signatory_name,
  secondSignatoryTitle: r.second_signatory_title,
  templateJson: typeof r.template_json === 'string' ? JSON.parse(r.template_json) : (r.template_json || null),
  status: r.status
});

const mapEmail = (r) => ({
  id: r.id,
  from: r.from_email,
  to: r.to_email,
  subject: r.subject,
  type: r.type,
  attachment: r.attachment,
  sentAt: r.sent_at_label,
  status: r.status,
  messageId: r.message_id,
  errorMessage: r.error_message
});

function sanitizeFilename(str) {
  return String(str || 'Certificate')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 50) || 'Certificate';
}

function buildCertificateAttachmentName(cert) {
  const certNum = cert.certificateNumber || cert.certificate_number || 'CERT';
  const name = sanitizeFilename(cert.recipientName || cert.recipient_name || 'Winner');
  const event = sanitizeFilename(cert.eventName || cert.event_name || 'Event');
  return `${name}_${event}_${certNum}.pdf`;
}

function buildCertificateEmailHtml(cert, customOrgName = null) {
  const recipientName = cert.recipientName || cert.recipient_name || 'Participant';
  const eventName = cert.eventName || cert.event_name || 'Campus Event';
  const orgName = customOrgName || cert.organizationName || cert.organization_name || 'EVENTRA';
  const achievement = cert.achievement || 'Achievement';
  const certNum = cert.certificateNumber || cert.certificate_number || '';
  const issueDate = cert.issueDate || cert.issue_date || '';
  const achLower = String(achievement).toLowerCase();
  const isWinner =
    achLower.includes('first') ||
    achLower.includes('1st') ||
    achLower.includes('second') ||
    achLower.includes('2nd') ||
    achLower.includes('third') ||
    achLower.includes('3rd') ||
    achLower.includes('winner') ||
    achLower.includes('prize');

  const headline = isWinner
    ? `Congratulations on Your Win, ${recipientName}!`
    : `Congratulations, ${recipientName}!`;

  return `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#7C2B3F 0%,#5B1C2E 100%);padding:28px 24px;text-align:center;color:#ffffff;">
      <div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#f3d27a;margin-bottom:6px;">EVENTRA OFFICIAL CREDENTIAL</div>
      <h1 style="margin:0;font-size:22px;font-weight:800;line-height:1.3;">${headline}</h1>
    </div>
    <div style="padding:24px;color:#252a2f;font-size:14px;line-height:1.6;">
      <p style="margin-top:0;">We are thrilled to celebrate your achievement at <strong>${eventName}</strong> hosted by <strong>${orgName}</strong>.</p>
      <div style="background:#fcf6f8;border:1px solid #f2dbe3;border-radius:12px;padding:16px;margin:18px 0;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#7C2B3F;margin-bottom:4px;">Award / Recognition</div>
        <div style="font-size:18px;font-weight:800;color:#18181b;">${achievement}</div>
        <div style="margin-top:10px;font-size:12px;color:#52525b;">
          <strong>Certificate ID:</strong> <span style="font-family:monospace;color:#7C2B3F;">${certNum}</span><br/>
          ${issueDate ? `<strong>Issued On:</strong> ${issueDate}` : ''}
        </div>
      </div>
      <p style="margin-bottom:8px;"><strong>Your official verified certificate PDF is attached directly to this email</strong> so you can download, print, or share it right away.</p>
      <p style="margin:0;font-size:12px;color:#697078;">Anyone can verify the authenticity of this credential anytime on EVENTRA using Certificate ID <strong>${certNum}</strong>.</p>
    </div>
    <div style="background:#f8f8f6;padding:14px 24px;border-top:1px solid #e7e5e4;font-size:11px;color:#78716c;text-align:center;">
      Sent directly by ${orgName} via EVENTRA Multi-Organization Event Platform
    </div>
  </div>`;
}

async function getSmtpConfig(db) {
  const [rows] = await db.query('SELECT * FROM smtp_settings WHERE id = 1 LIMIT 1');
  if (rows.length && rows[0].password) {
    return {
      host: rows[0].host || 'smtp.gmail.com',
      port: Number(rows[0].port || 587),
      secure: Boolean(rows[0].secure),
      user: rows[0].username || SENDER_EMAIL,
      pass: rows[0].password,
      fromEmail: rows[0].from_email || SENDER_EMAIL,
      fromName: rows[0].from_name || 'EVENTRA'
    };
  }
  const envUser = process.env.MAIL_USERNAME && process.env.MAIL_USERNAME !== 'null' ? process.env.MAIL_USERNAME : SENDER_EMAIL;
  const envPass = process.env.MAIL_PASSWORD && process.env.MAIL_PASSWORD !== 'null' ? process.env.MAIL_PASSWORD : '';
  const envHost = process.env.MAIL_HOST && process.env.MAIL_HOST !== '127.0.0.1' ? process.env.MAIL_HOST : 'smtp.gmail.com';
  const envPort = Number(process.env.MAIL_PORT && process.env.MAIL_PORT !== '2525' ? process.env.MAIL_PORT : 587);
  return {
    host: envHost,
    port: envPort,
    secure: envPort === 465,
    user: envUser,
    pass: envPass,
    fromEmail: SENDER_EMAIL,
    fromName: 'EVENTRA'
  };
}

function resolveLogoForPdf(orgLogo) {
  try {
    let rawBuf = null;
    if (orgLogo && orgLogo.startsWith('data:image/')) {
      const base64Part = orgLogo.split(',')[1];
      if (base64Part) rawBuf = Buffer.from(base64Part, 'base64');
    } else if (orgLogo && orgLogo.startsWith('/')) {
      const localPath = path.join(__dirname, 'public', orgLogo);
      if (fs.existsSync(localPath)) rawBuf = fs.readFileSync(localPath);
    }
    if (!rawBuf || rawBuf.length < 4) {
      const fallbackPath = path.join(__dirname, 'public', 'images', 'eventra-logo.png');
      if (fs.existsSync(fallbackPath)) rawBuf = fs.readFileSync(fallbackPath);
    }
    if (!rawBuf || rawBuf.length < 4) return null;

    // Detect real image format by magic bytes (handles JPEG files saved with .png extension)
    const isPng = rawBuf[0] === 0x89 && rawBuf[1] === 0x50 && rawBuf[2] === 0x4e && rawBuf[3] === 0x47;
    const isJpeg = rawBuf[0] === 0xff && rawBuf[1] === 0xd8;
    if (!isPng && !isJpeg) return null;

    const fmt = isPng ? 'PNG' : 'JPEG';
    const dataUri = `data:image/${fmt.toLowerCase()};base64,${rawBuf.toString('base64')}`;
    return { fmt, dataUri };
  } catch {
    return null;
  }
}

async function generateCertificatePdfBuffer(cert) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth(); // ~841.89
  const h = doc.internal.pageSize.getHeight(); // ~595.28
  const sx = w / 1600;
  const sy = h / 1130;
  const s = Math.min(sx, sy);

  const tmpl = typeof cert.templateJson === 'string'
    ? JSON.parse(cert.templateJson || '{}')
    : (cert.templateJson || (cert.template_json && (typeof cert.template_json === 'string' ? JSON.parse(cert.template_json) : cert.template_json)) || {});
  const primaryColor = tmpl.primaryColor || '#7C2B3F';
  const hexToRgb = (hex) => {
    const clean = String(hex).replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    return Number.isNaN(n) ? [124, 43, 63] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [pr, pg, pb] = hexToRgb(primaryColor);

  const certNumber = cert.certificateNumber || cert.certificate_number || '';
  const recipientName = cert.recipientName || cert.recipient_name || 'Participant';
  const eventName = cert.eventName || cert.event_name || '';
  const festName = cert.festName || cert.fest_name || '';
  const orgName = cert.organizationName || cert.organization_name || '';
  const achievement = cert.achievement || 'Participant';
  const issueDate = cert.issueDate || cert.issue_date || new Date().toLocaleDateString();
  const eventDate = cert.eventDate || cert.event_date || issueDate;
  const certType = cert.certificateType || cert.certificate_type || 'Achievement';
  const sig1 = cert.signatoryName || cert.signatory_name || 'Director';
  const sig1Title = cert.signatoryTitle || cert.signatory_title || '';
  const sig2 = cert.secondSignatoryName || cert.second_signatory_name || '';
  const orgLogo = cert.orgLogo || cert.org_logo || '/images/eventra-logo.png';
  const subtitle = tmpl.subtitle || 'THIS CERTIFICATE IS PROUDLY PRESENTED TO';
  const achLower = String(achievement || '').toLowerCase();
  const typeLower = String(certType || '').toLowerCase();
  const rankNum = Number(cert.rankPosition || cert.rank_position || 0);

  let subHeading = 'OF ACHIEVEMENT';
  let sealTop = String(new Date().getFullYear());
  let sealBottom = 'AWARD';
  let categoryBody =
    'For distinguished achievement as {{achievement}} in {{event_name}} organized by {{organization_name}} on {{event_date}}.';

  if (achLower.includes('first') || achLower.includes('1st') || (achLower.includes('winner') && !achLower.includes('runner')) || (rankNum === 1 && !achLower.includes('particip'))) {
    subHeading = 'OF EXCELLENCE — FIRST PRIZE';
    sealTop = '1ST';
    sealBottom = 'PRIZE';
    categoryBody =
      'In recognition of outstanding performance, creativity, and dedication in securing First Prize in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  } else if (achLower.includes('second') || achLower.includes('2nd') || achLower.includes('runner') || rankNum === 2) {
    subHeading = 'OF MERIT — SECOND PRIZE';
    sealTop = '2ND';
    sealBottom = 'PRIZE';
    categoryBody =
      'In recognition of commendable skill, effort, and achievement in securing Second Prize in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  } else if (achLower.includes('third') || achLower.includes('3rd') || rankNum === 3) {
    subHeading = 'OF MERIT — THIRD PRIZE';
    sealTop = '3RD';
    sealBottom = 'PRIZE';
    categoryBody =
      'In recognition of notable performance and securing Third Prize in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  } else if (achLower.includes('particip') || typeLower.includes('particip') || achLower.includes('attend') || achLower.includes('delegate')) {
    subHeading = 'OF PARTICIPATION';
    sealTop = String(new Date().getFullYear());
    sealBottom = 'PARTICIPANT';
    categoryBody =
      'For active participation and valuable engagement in {{event_name}}, organized by {{organization_name}} on {{event_date}}.';
  }

  const isGenericBody =
    !tmpl.bodyText ||
    tmpl.bodyText.includes('demonstrated extraordinary proficiency') ||
    tmpl.bodyText.includes('outstanding achievement as {{achievement}}');
  const rawBody = isGenericBody ? categoryBody : tmpl.bodyText;
  const resolvedTitle = tmpl.title && tmpl.title !== 'Certificate of Achievement' ? tmpl.title : null;
  const finalSubHeading = resolvedTitle
    ? resolvedTitle.replace(/^certificate\s*/i, '').toUpperCase() || subHeading
    : subHeading;

  const bodyText = rawBody
    .replace(/\{\{participant_name\}\}/gi, recipientName)
    .replace(/\{\{recipient_name\}\}/gi, recipientName)
    .replace(/\{\{achievement\}\}/gi, achievement)
    .replace(/\{\{event_name\}\}/gi, eventName)
    .replace(/\{\{organization_name\}\}/gi, orgName)
    .replace(/\{\{event_date\}\}/gi, eventDate)
    .replace(/\{\{certificate_id\}\}/gi, certNumber);

  // Warm White Paper Background (matching Preview radial warmth)
  doc.setFillColor(253, 251, 250);
  doc.rect(0, 0, w, h, 'F');

  // Left Flowing Maroon Wave Ribbon (exact cubic bezier from Preview)
  doc.setFillColor(pr, pg, pb);
  doc
    .moveTo(0, 0)
    .lineTo(255 * sx, 0)
    .curveTo(305 * sx, 220 * sy, 175 * sx, 420 * sy, 225 * sx, 650 * sy)
    .curveTo(265 * sx, 840 * sy, 295 * sx, 980 * sy, 245 * sx, 1130 * sy)
    .lineTo(0, 1130 * sy)
    .fill();

  // Secondary overlapping wave curve for depth
  doc.setGState(new doc.GState({ opacity: 0.08 }));
  doc.setFillColor(255, 255, 255);
  doc
    .moveTo(0, 0)
    .lineTo(185 * sx, 0)
    .curveTo(240 * sx, 260 * sy, 110 * sx, 520 * sy, 170 * sx, 780 * sy)
    .curveTo(210 * sx, 940 * sy, 220 * sx, 1050 * sy, 180 * sx, 1130 * sy)
    .lineTo(0, 1130 * sy)
    .fill();

  // Gold Dotted Wave Pattern along the left maroon ribbon (54 rows x 5 cols)
  doc.setFillColor(243, 210, 122);
  for (let row = 0; row < 54; row++) {
    const yy = (20 + row * 20.5) * sy;
    const baseWaveX = 165 + Math.sin(row * 0.17) * 42;
    for (let col = 0; col < 5; col++) {
      const xx = (baseWaveX + col * 13) * sx;
      const alpha = 0.72 - col * 0.11;
      doc.setGState(new doc.GState({ opacity: alpha }));
      doc.circle(xx, yy, (2.4 - col * 0.25) * s, 'F');
    }
  }
  doc.setGState(new doc.GState({ opacity: 1 }));

  // Metallic Gold Inner Frame (drawn over ribbon just like Preview)
  doc.setDrawColor(200, 155, 60);
  doc.setLineWidth(10 * s);
  doc.rect(42 * sx, 42 * sy, (1600 - 84) * sx, (1130 - 84) * sy);

  doc.setGState(new doc.GState({ opacity: 0.45 }));
  doc.setDrawColor(200, 155, 60);
  doc.setLineWidth(2 * s);
  doc.rect(56 * sx, 56 * sy, (1600 - 112) * sx, (1130 - 112) * sy);
  doc.setGState(new doc.GState({ opacity: 1 }));

  const cx = 875 * sx;

  // Organization Logo (subtle 4% watermark + centered white badge)
  const logoInfo = resolveLogoForPdf(orgLogo);
  if (logoInfo) {
    try {
      const props = doc.getImageProperties(logoInfo.dataUri);
      const imgW = props.width || 480;
      const imgH = props.height || 480;

      // Watermark
      const wmRatio = Math.min((480 * s) / imgW, (480 * s) / imgH);
      const wmW = imgW * wmRatio;
      const wmH = imgH * wmRatio;
      doc.setGState(new doc.GState({ opacity: 0.04 }));
      doc.addImage(logoInfo.dataUri, logoInfo.fmt, cx - wmW / 2, 560 * sy - wmH / 2, wmW, wmH, undefined, 'FAST');
      doc.setGState(new doc.GState({ opacity: 1 }));

      // Soft drop shadow behind logo badge
      doc.setGState(new doc.GState({ opacity: 0.08 }));
      doc.setFillColor(15, 23, 42);
      doc.roundedRect(cx - 46 * sx, 88 * sy, 92 * sx, 92 * sy, 18 * s, 18 * s, 'F');
      doc.setGState(new doc.GState({ opacity: 1 }));

      // Top Center White Logo Badge
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(232, 230, 228);
      doc.setLineWidth(1.5 * s);
      doc.roundedRect(cx - 45 * sx, 86 * sy, 90 * sx, 90 * sy, 18 * s, 18 * s, 'FD');

      const maxLogo = 70 * s;
      const logoRatio = Math.min(maxLogo / imgW, maxLogo / imgH);
      const drawW = imgW * logoRatio;
      const drawH = imgH * logoRatio;
      doc.addImage(logoInfo.dataUri, logoInfo.fmt, cx - drawW / 2, 131 * sy - drawH / 2, drawW, drawH, undefined, 'FAST');
    } catch {
      // Skip logo if unsupported
    }
  }

  // Organization & Fest Name
  doc.setTextColor(pr, pg, pb);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20 * s);
  doc.text((orgName || '').toUpperCase(), cx, 208 * sy, { align: 'center' });

  if (festName) {
    doc.setTextColor(105, 112, 120);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16 * s);
    doc.text(festName.toUpperCase(), cx, 234 * sy, { align: 'center' });
  }

  // Main Certificate Heading ("CERTIFICATE" + Subheading)
  doc.setTextColor(24, 24, 27);
  doc.setFont('times', 'bold');
  doc.setFontSize(74 * s);
  doc.text('CERTIFICATE', cx, (festName ? 316 : 302) * sy, { align: 'center' });

  doc.setTextColor(63, 63, 70);
  doc.setFont('times', 'bold');
  doc.setFontSize(28 * s);
  doc.text(finalSubHeading, cx, (festName ? 358 : 344) * sy, { align: 'center' });

  // Subtitle
  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18 * s);
  doc.text(subtitle.toUpperCase(), cx, 418 * sy, { align: 'center' });

  // Recipient Name
  doc.setTextColor(24, 24, 27);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(76 * s);
  doc.text(recipientName || 'Participant', cx, 515 * sy, { align: 'center' });

  // Metallic Gold Divider Line under Recipient Name
  doc.setDrawColor(200, 155, 60);
  doc.setLineWidth(3 * s);
  doc.line(cx - 310 * sx, 540 * sy, cx + 310 * sx, 540 * sy);

  // Body Text
  doc.setTextColor(63, 68, 74);
  doc.setFont('times', 'italic');
  doc.setFontSize(23 * s);
  const bodyLines = doc.splitTextToSize(bodyText, 860 * sx);
  doc.text(bodyLines, cx, 594 * sy, { align: 'center', lineHeightFactor: 1.4 });

  // Gold & Maroon Scalloped Award Medallion Seal with Ribbon Tails (Right Side)
  const sealX = 1410 * sx;
  const sealY = 468 * sy;

  // Ribbon tails (notched just like Preview)
  doc.setFillColor(212, 165, 72);
  doc
    .moveTo((1410 - 28) * sx, (468 + 42) * sy)
    .lineTo((1410 - 46) * sx, (468 + 142) * sy)
    .lineTo((1410 - 18) * sx, (468 + 124) * sy)
    .lineTo((1410 - 4) * sx, (468 + 144) * sy)
    .lineTo((1410 - 2) * sx, (468 + 45) * sy)
    .fill();
  doc
    .moveTo((1410 + 28) * sx, (468 + 42) * sy)
    .lineTo((1410 + 46) * sx, (468 + 142) * sy)
    .lineTo((1410 + 18) * sx, (468 + 124) * sy)
    .lineTo((1410 + 4) * sx, (468 + 144) * sy)
    .lineTo((1410 + 2) * sx, (468 + 45) * sy)
    .fill();

  // Scalloped gold outer rosette (24 spikes)
  doc.setFillColor(212, 165, 72);
  const spikes = 24;
  for (let i = 0; i < spikes * 2; i++) {
    const r = (i % 2 === 0 ? 68 : 60) * s;
    const angle = (i * Math.PI) / spikes;
    const px = sealX + Math.cos(angle) * r;
    const py = sealY + Math.sin(angle) * r;
    if (i === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  }
  doc.fill();

  // Maroon inner medallion + gold inner ring
  doc.setFillColor(pr, pg, pb);
  doc.circle(sealX, sealY, 50 * s, 'F');
  doc.setDrawColor(243, 210, 122);
  doc.setLineWidth(2.5 * s);
  doc.circle(sealX, sealY, 44 * s, 'S');

  doc.setTextColor(248, 227, 163);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20 * s);
  doc.text(sealTop, sealX, sealY - 2 * sy, { align: 'center' });
  doc.setFontSize(11 * s);
  doc.text(sealBottom, sealX, sealY + 18 * sy, { align: 'center' });

  // Bottom Left: Signatory 1
  const sigX = 480 * sx;
  doc.setTextColor(24, 24, 27);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(26 * s);
  doc.text(sig1, sigX, 888 * sy, { align: 'center' });
  doc.setDrawColor(200, 155, 60);
  doc.setLineWidth(2 * s);
  doc.line(350 * sx, 904 * sy, 610 * sx, 904 * sy);
  doc.setTextColor(39, 39, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16 * s);
  doc.text('SIGNATURE', sigX, 932 * sy, { align: 'center' });
  doc.setTextColor(105, 112, 120);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14 * s);
  doc.text(`${sig1}${sig1Title ? ` • ${sig1Title}` : ''}`, sigX, 956 * sy, { align: 'center' });

  // Bottom Center: QR Verification Seal (aligned with cx)
  try {
    const baseUrl = (
      process.env.PUBLIC_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://eventra-alpha-nine.vercel.app')
    ).replace(/\/$/, '');
    const qrPayload = `${baseUrl}/#/verify-cert/${certNumber}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 140,
      margin: 1,
      color: { dark: primaryColor, light: '#FFFFFF' }
    });
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(231, 229, 228);
    doc.setLineWidth(2 * s);
    doc.roundedRect(cx - 74 * sx, 818 * sy, 148 * sx, 148 * sy, 14 * s, 14 * s, 'FD');
    doc.addImage(qrDataUrl, 'PNG', cx - 64 * sx, 828 * sy, 128 * sx, 128 * sy);
    doc.setTextColor(105, 112, 120);
    doc.setFont('courier', 'bold');
    doc.setFontSize(12 * s);
    doc.text(certNumber, cx, 990 * sy, { align: 'center' });
    doc.setTextColor(5, 150, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12 * s);
    doc.text('VERIFIED CREDENTIAL', cx, 1012 * sy, { align: 'center' });
  } catch {
    // Skip QR if error
  }

  // Bottom Right: Date & Second Signatory
  const dateX = 1270 * sx;
  doc.setTextColor(24, 24, 27);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(24 * s);
  doc.text(issueDate || eventDate, dateX, 888 * sy, { align: 'center' });
  doc.setDrawColor(200, 155, 60);
  doc.setLineWidth(2 * s);
  doc.line(1140 * sx, 904 * sy, 1400 * sx, 904 * sy);
  doc.setTextColor(39, 39, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16 * s);
  doc.text('DATE', dateX, 932 * sy, { align: 'center' });
  doc.setTextColor(105, 112, 120);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14 * s);
  doc.text(sig2 ? `${sig2}` : (eventName || ''), dateX, 956 * sy, { align: 'center' });

  return Buffer.from(doc.output('arraybuffer'));
}

function createSmtpTransporter(cfg, pooled = false) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    pool: pooled,
    maxConnections: pooled ? 3 : 1,
    maxMessages: pooled ? 100 : 1,
    auth: { user: cfg.user, pass: cfg.pass }
  });
}

async function sendDirectEmail(db, { to, subject, type, attachment = null, attachments = [], html, text, transporter = null, cfg: cfgOverride = null }) {
  const nowStr = new Date().toLocaleString();
  const cfg = cfgOverride || await getSmtpConfig(db);

  if (!cfg.user || !cfg.pass) {
    const errMsg = 'SMTP not configured: Add Gmail App Password in Super Admin → Direct Email Logs → SMTP Settings.';
    await db.query(
      `INSERT INTO email_logs (from_email, to_email, subject, type, attachment, sent_at_label, status, error_message)
       VALUES (?, ?, ?, ?, ?, ?, 'not_configured', ?)`,
      [cfg.fromEmail, to, subject, type, attachment, nowStr, errMsg]
    );
    return { sent: false, status: 'not_configured', error: errMsg };
  }

  try {
    const activeTransporter = transporter || createSmtpTransporter(cfg, false);

    const info = await activeTransporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
      to,
      subject,
      text: text || subject,
      html: html || `<div style="font-family:sans-serif;padding:20px;"><h2 style="color:#7C2B3F;">EVENTRA</h2><p>${text || subject}</p></div>`,
      attachments: Array.isArray(attachments) && attachments.length > 0 ? attachments : undefined
    });

    await db.query(
      `INSERT INTO email_logs (from_email, to_email, subject, type, attachment, sent_at_label, status, message_id)
       VALUES (?, ?, ?, ?, ?, ?, 'sent', ?)`,
      [cfg.fromEmail, to, subject, type, attachment, nowStr, info.messageId || null]
    );
    return { sent: true, status: 'sent', messageId: info.messageId };
  } catch (err) {
    await db.query(
      `INSERT INTO email_logs (from_email, to_email, subject, type, attachment, sent_at_label, status, error_message)
       VALUES (?, ?, ?, ?, ?, ?, 'failed', ?)`,
      [cfg.fromEmail, to, subject, type, attachment, nowStr, err.message]
    );
    return { sent: false, status: 'failed', error: err.message };
  }
}

async function sendCertificateEmailWithPdf(db, certObj, { transporter = null, cfg = null } = {}) {
  const certNum = certObj.certificateNumber || certObj.certificate_number;
  const recipientName = certObj.recipientName || certObj.recipient_name;
  const recipientEmail = certObj.recipientEmail || certObj.recipient_email;
  const eventName = certObj.eventName || certObj.event_name;
  const achievement = certObj.achievement || 'Achievement';
  const orgName = certObj.organizationName || certObj.organization_name || 'EVENTRA';
  const pdfFilename = buildCertificateAttachmentName(certObj);

  let pdfAttachments = [];
  try {
    const pdfBuffer = await generateCertificatePdfBuffer(certObj);
    pdfAttachments = [{
      filename: pdfFilename,
      content: pdfBuffer,
      contentType: 'application/pdf'
    }];
  } catch (pdfErr) {
    console.error(`Certificate PDF generation failed for ${certNum}:`, pdfErr.message);
  }

  const subject = `Congratulations ${recipientName}! Your ${achievement} Certificate for ${eventName} (${certNum})`;
  const text = `Congratulations ${recipientName}! You have been awarded "${achievement}" at ${eventName} (${orgName}). Your official verified PDF certificate (${certNum}) is attached to this email.`;

  const result = await sendDirectEmail(db, {
    to: recipientEmail,
    subject,
    type: 'Certificate Delivery',
    attachment: pdfFilename,
    attachments: pdfAttachments,
    html: buildCertificateEmailHtml(certObj, orgName),
    text,
    transporter,
    cfg
  });

  if (result.sent && certObj.id) {
    await db.query("UPDATE certificates SET status = 'sent' WHERE id = ?", [certObj.id]);
    certObj.status = 'sent';
  }

  return result;
}

async function dispatchCertificateBatchEmails(db, certs) {
  if (!Array.isArray(certs) || certs.length === 0) {
    return { total: 0, sent: 0, failed: 0, notConfigured: 0, results: [] };
  }
  const cfg = await getSmtpConfig(db);
  const hasSmtp = Boolean(cfg.user && cfg.pass);
  const pooledTransporter = hasSmtp ? createSmtpTransporter(cfg, true) : null;

  const results = [];
  try {
    // Generate PDFs & dispatch in fast parallel chunks of 3 over a single pooled SMTP connection
    const CHUNK_SIZE = 3;
    for (let i = 0; i < certs.length; i += CHUNK_SIZE) {
      const chunk = certs.slice(i, i + CHUNK_SIZE);
      const chunkResults = await Promise.all(
        chunk.map((certObj) =>
          sendCertificateEmailWithPdf(db, certObj, { transporter: pooledTransporter, cfg })
        )
      );
      results.push(...chunkResults);
    }
  } finally {
    if (pooledTransporter && typeof pooledTransporter.close === 'function') {
      pooledTransporter.close();
    }
  }

  return {
    total: certs.length,
    sent: results.filter((r) => r.sent).length,
    failed: results.filter((r) => r.status === 'failed').length,
    notConfigured: results.filter((r) => r.status === 'not_configured').length,
    results
  };
}

async function writeAuditLog(db, actorUserId, organizationId, action, targetType, targetId, details) {
  await db.query(
    'INSERT INTO audit_logs (actor_user_id, organization_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?, ?)',
    [actorUserId || null, organizationId || null, action, targetType || null, targetId || null, details || null]
  );
}

// Optional auth attachment
async function attachUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      req.user = null;
      return next();
    }
    const db = await getPool();
    const [rows] = await db.query(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > NOW() AND u.status = 'active' LIMIT 1`,
      [token]
    );
    req.user = rows.length ? mapUser(rows[0]) : null;
    req.sessionToken = token;
    next();
  } catch (err) {
    req.user = null;
    next();
  }
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
  next();
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions.' });
    next();
  };
}

app.use(attachUser);

// Helper: get coordinator's assigned event & fest IDs
async function getCoordinatorScope(db, userId) {
  const [assigns] = await db.query('SELECT fest_id, event_id FROM coordinator_assignments WHERE user_id = ?', [userId]);
  const festIds = [...new Set(assigns.filter((a) => a.fest_id).map((a) => Number(a.fest_id)))];
  let eventIds = [...new Set(assigns.filter((a) => a.event_id).map((a) => Number(a.event_id)))];
  if (festIds.length > 0) {
    const [festEvents] = await db.query('SELECT id FROM events WHERE fest_id IN (?)', [festIds]);
    eventIds = [...new Set([...eventIds, ...festEvents.map((e) => Number(e.id))])];
  }
  return { festIds, eventIds };
}

// Offline-safe Event Banner Proxy & Local Fallback
const bannerMemoryCache = new Map();
const bannerHostCooldown = new Map();

function serveLocalFallbackBanner(res, category) {
  const allowed = {
    technical: 'technical.svg',
    cultural: 'cultural.svg',
    workshops: 'workshops.svg',
    workshop: 'workshops.svg',
    competitions: 'competitions.svg',
    competition: 'competitions.svg'
  };
  const key = String(category || '').toLowerCase().trim();
  const filename = allowed[key] || 'default.svg';
  const filePath = path.join(__dirname, 'public', 'images', 'banners', filename);
  if (fs.existsSync(filePath)) {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(filePath);
  }
  res.setHeader('Content-Type', 'image/svg+xml');
  return res.status(200).send('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#7C2B3F"/></svg>');
}

app.get('/api/media/banner', async (req, res) => {
  const rawUrl = String(req.query.url || '').trim();
  const category = String(req.query.category || 'default').trim();
  if (!/^https?:\/\//i.test(rawUrl)) {
    return serveLocalFallbackBanner(res, category);
  }

  const cached = bannerMemoryCache.get(rawUrl);
  if (cached) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(cached.buffer);
  }

  try {
    const parsed = new URL(rawUrl);
    const failedAt = bannerHostCooldown.get(parsed.hostname);
    if (failedAt && Date.now() - failedAt < 60000) {
      return serveLocalFallbackBanner(res, category);
    }

    const upstream = await fetch(rawUrl, { signal: AbortSignal.timeout(2500) });
    const ctype = upstream.headers.get('content-type') || '';
    if (!upstream.ok || !ctype.startsWith('image/')) {
      return serveLocalFallbackBanner(res, category);
    }
    const arrayBuf = await upstream.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    if (bannerMemoryCache.size > 60) {
      const firstKey = bannerMemoryCache.keys().next().value;
      bannerMemoryCache.delete(firstKey);
    }
    bannerMemoryCache.set(rawUrl, { contentType: ctype, buffer: buf });
    res.setHeader('Content-Type', ctype);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buf);
  } catch {
    try {
      const parsed = new URL(rawUrl);
      bannerHostCooldown.set(parsed.hostname, Date.now());
    } catch {
      // ignore invalid URL
    }
    return serveLocalFallbackBanner(res, category);
  }
});

app.get('/api/health', async (req, res) => {
  try {
    await checkDatabaseConnection();
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err.code || err.message);
    res.status(503).json({ ok: false, database: 'unavailable' });
  }
});

// Bootstrap (Role-isolated!)
app.get('/api/bootstrap', async (req, res) => {
  try {
    const db = await getPool();
    const [orgs] = await db.query('SELECT * FROM organizations ORDER BY id DESC');
    const [categories] = await db.query('SELECT * FROM categories ORDER BY id ASC');
    const [allEvents] = await db.query('SELECT * FROM events ORDER BY id DESC');
    const [allFests] = await db.query('SELECT * FROM fests ORDER BY id DESC');

    const mappedEvents = allEvents.map(mapEvent);
    const mappedCategories = categories.map((c) => ({
      ...c,
      count: mappedEvents.filter((e) => e.categorySlug === c.slug || (e.category || '').toLowerCase() === c.slug).length
    }));

    let users = [];
    let bookings = [];
    let certificateRequests = [];
    let certificates = [];
    let emailLogs = [];
    let coordinatorAssignments = [];
    let auditLogs = [];

    if (req.user) {
      if (req.user.role === 'super_admin') {
        const [u] = await db.query('SELECT * FROM users ORDER BY id DESC');
        const [b] = await db.query('SELECT * FROM bookings ORDER BY id DESC');
        const [cr] = await db.query('SELECT * FROM certificate_requests ORDER BY id DESC');
        const [c] = await db.query('SELECT * FROM certificates ORDER BY id DESC');
        const [el] = await db.query('SELECT * FROM email_logs ORDER BY id DESC');
        const [ca] = await db.query('SELECT * FROM coordinator_assignments ORDER BY id DESC');
        const [al] = await db.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100');
        users = u.map(mapUser);
        bookings = b.map(mapBooking);
        certificateRequests = cr.map(mapRequest);
        certificates = c.map(mapCert);
        emailLogs = el.map(mapEmail);
        coordinatorAssignments = ca;
        auditLogs = al;
      } else if (req.user.role === 'org_admin') {
        const orgId = req.user.organizationId;
        const [u] = await db.query("SELECT * FROM users WHERE organization_id = ? AND role != 'super_admin' ORDER BY id DESC", [orgId]);
        const [b] = await db.query(
          'SELECT b.* FROM bookings b JOIN events e ON e.id = b.event_id WHERE e.organization_id = ? ORDER BY b.id DESC',
          [orgId]
        );
        const [cr] = await db.query('SELECT * FROM certificate_requests WHERE organization_id = ? ORDER BY id DESC', [orgId]);
        const [c] = await db.query(
          'SELECT c.* FROM certificates c JOIN events e ON e.id = c.event_id WHERE e.organization_id = ? ORDER BY c.id DESC',
          [orgId]
        );
        const [el] = await db.query('SELECT * FROM email_logs ORDER BY id DESC LIMIT 50');
        const [ca] = await db.query('SELECT * FROM coordinator_assignments WHERE organization_id = ? ORDER BY id DESC', [orgId]);
        const [al] = await db.query('SELECT * FROM audit_logs WHERE organization_id = ? ORDER BY id DESC LIMIT 50', [orgId]);
        users = u.map(mapUser);
        bookings = b.map(mapBooking);
        certificateRequests = cr.map(mapRequest);
        certificates = c.map(mapCert);
        emailLogs = el.map(mapEmail);
        coordinatorAssignments = ca;
        auditLogs = al;
      } else if (req.user.role === 'coordinator' || req.user.role === 'fest_coordinator') {
        const { eventIds } = await getCoordinatorScope(db, req.user.id);
        const [ca] = await db.query('SELECT * FROM coordinator_assignments WHERE user_id = ?', [req.user.id]);
        coordinatorAssignments = ca;
        if (eventIds.length > 0) {
          const [b] = await db.query('SELECT * FROM bookings WHERE event_id IN (?) ORDER BY id DESC', [eventIds]);
          const [cr] = await db.query('SELECT * FROM certificate_requests WHERE event_id IN (?) ORDER BY id DESC', [eventIds]);
          const [c] = await db.query('SELECT * FROM certificates WHERE event_id IN (?) ORDER BY id DESC', [eventIds]);
          bookings = b.map(mapBooking);
          certificateRequests = cr.map(mapRequest);
          certificates = c.map(mapCert);
        }
      } else if (req.user.role === 'participant') {
        const [b] = await db.query('SELECT * FROM bookings WHERE LOWER(attendee_email) = LOWER(?) ORDER BY id DESC', [req.user.email]);
        const [c] = await db.query(
          "SELECT * FROM certificates WHERE LOWER(recipient_email) = LOWER(?) AND status IN ('issued', 'sent') ORDER BY id DESC",
          [req.user.email]
        );
        bookings = b.map(mapBooking);
        certificates = c.map(mapCert);
      }
    }

    const publicOrganizations = req.user
      ? orgs.map(mapOrg)
      : orgs.map((o) => {
          const mapped = mapOrg(o);
          return {
            id: mapped.id,
            name: mapped.name,
            slug: mapped.slug,
            orgType: mapped.orgType,
            institutionName: mapped.institutionName,
            description: mapped.description,
            logo: mapped.logo,
            status: mapped.status,
            features: mapped.features
          };
        });

    const visibleEvents = req.user
      ? mappedEvents
      : mappedEvents.filter((e) => e.visibility !== 'private' && e.status !== 'draft');

    res.json({
      organizations: publicOrganizations,
      categories: mappedCategories,
      fests: allFests.map(mapFest),
      events: visibleEvents,
      users,
      bookings,
      certificateRequests,
      certificates,
      emailLogs,
      coordinatorAssignments,
      auditLogs
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Staff / User Login (supports email or username, requires real password)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, identifier, password } = req.body;
    const loginId = (identifier || email || '').trim();
    if (!loginId || !password) {
      return res.status(400).json({ success: false, message: 'Email/username and password are required.' });
    }

    const db = await getPool();
    const [rows] = await db.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1',
      [loginId, loginId]
    );
    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid login credentials.' });
    }

    const user = rows[0];
    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact your administrator.' });
    }

    const valid = verifyPassword(password, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid login credentials.' });
    }

    // Upgrade legacy plaintext password if matched
    if (!user.password.startsWith('scrypt$')) {
      await db.query('UPDATE users SET password = ? WHERE id = ?', [hashPassword(password), user.id]);
    }

    await db.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

    const token = crypto.randomBytes(48).toString('hex');
    await db.query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))', [token, user.id]);

    const [freshRows] = await db.query('SELECT * FROM users WHERE id = ?', [user.id]);
    res.json({
      success: true,
      token,
      user: mapUser(freshRows[0]),
      mustChangePassword: Boolean(freshRows[0].must_change_password)
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/register-participant', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    if (!cleanName || !cleanEmail || !password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Name, valid email, and a password (min 6 characters) are required.' });
    }
    const db = await getPool();
    const [existing] = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [cleanEmail]);
    if (existing.length) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists. Please sign in instead.' });
    }
    const username = cleanEmail.split('@')[0].replace(/[^a-z0-9._-]/gi, '') + '_' + Math.random().toString(36).slice(2, 6);
    const hashed = hashPassword(String(password));
    const [insertRes] = await db.query(
      `INSERT INTO users (name, email, username, phone, password, role, status, must_change_password)
       VALUES (?, ?, ?, ?, ?, 'participant', 'active', FALSE)`,
      [cleanName, cleanEmail, username, cleanPhone || null, hashed]
    );
    const token = crypto.randomBytes(48).toString('hex');
    await db.query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))', [token, insertRes.insertId]);
    const [freshRows] = await db.query('SELECT * FROM users WHERE id = ?', [insertRes.insertId]);
    res.json({ success: true, token, user: mapUser(freshRows[0]) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    if (req.sessionToken) {
      const db = await getPool();
      await db.query('DELETE FROM sessions WHERE token = ?', [req.sessionToken]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });

    if (!rows[0].must_change_password) {
      if (!currentPassword || !verifyPassword(currentPassword, rows[0].password)) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
    }

    await db.query('UPDATE users SET password = ?, must_change_password = FALSE WHERE id = ?', [
      hashPassword(newPassword),
      req.user.id
    ]);
    await writeAuditLog(db, req.user.id, req.user.organizationId, 'password_changed', 'user', req.user.id, 'User updated password');

    const [fresh] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    res.json({ success: true, user: mapUser(fresh[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public verification endpoints (do not leak other users' data)
app.get('/api/public/verify-pass', async (req, res) => {
  try {
    const q = (req.query.q || '').toString().trim();
    if (!q) return res.status(400).json({ error: 'Query required' });
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT * FROM bookings WHERE UPPER(booking_reference) = UPPER(?) OR UPPER(qr_token) = UPPER(?) OR UPPER(?) LIKE CONCAT("%", UPPER(booking_reference), "%") LIMIT 1',
      [q, q, q]
    );
    if (!rows.length) return res.status(404).json({ booking: null });
    res.json({ booking: mapBooking(rows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/public/verify-certificate', async (req, res) => {
  try {
    const rawCode = (req.query.code || '').toString().trim();
    if (!rawCode) return res.status(400).json({ error: 'Certificate number required' });

    let code = rawCode;
    const urlMatch = rawCode.match(/verify-cert\/([^/?#\s]+)/i);
    if (urlMatch) {
      code = decodeURIComponent(urlMatch[1]);
    } else if (rawCode.toUpperCase().startsWith('EVENTRA_CERT:')) {
      code = rawCode.slice('EVENTRA_CERT:'.length).trim();
    } else if (rawCode.toUpperCase().startsWith('EVENTRA-CERT|')) {
      code = (rawCode.split('|')[1] || '').trim();
    }

    const db = await getPool();
    const [rows] = await db.query(
      'SELECT * FROM certificates WHERE LOWER(certificate_number) = LOWER(?) LIMIT 1',
      [code]
    );
    if (!rows.length) return res.status(404).json({ genuine: false, certificate: null });

    const cert = mapCert(rows[0]);
    if (!['issued', 'sent', 'revoked'].includes(cert.status)) {
      return res.status(404).json({ genuine: false, certificate: null });
    }

    const { recipientEmail, ...safeCert } = cert;
    const isRevoked = cert.status === 'revoked';
    res.json({
      genuine: !isRevoked,
      revoked: isRevoked,
      certificate: safeCert
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Participant My Certificates (strictly own certificates only)
app.get('/api/my-certificates', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(
      "SELECT * FROM certificates WHERE LOWER(recipient_email) = LOWER(?) AND status IN ('issued', 'sent') ORDER BY id DESC",
      [req.user.email]
    );
    res.json({ certificates: rows.map(mapCert) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Register Organization (Public)
app.post('/api/organizations', async (req, res) => {
  try {
    const { orgName, orgType, institutionName, description, contactPerson, email, phone, address, password, logo } = req.body;
    const db = await getPool();
    const slug = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const features = JSON.stringify({ paid_ticketing: true, certificate_module: true, qr_checkin: true, custom_branding: true, team_events: true });
    const tmpl = JSON.stringify({
      name: `${orgName} Official Template`,
      title: 'Certificate of Achievement',
      subtitle: 'This credential is proud to certify',
      bodyText: 'For outstanding achievement as {{achievement}} in {{event_name}} organized by {{organization_name}} on {{event_date}}.',
      signatoryName: contactPerson,
      signatoryTitle: 'Organization Lead',
      secondSignatoryName: 'Dean of Student Affairs',
      secondSignatoryTitle: institutionName,
      primaryColor: '#7C2B3F'
    });

    const [orgResult] = await db.query(
      `INSERT INTO organizations (name, slug, org_type, institution_name, description, contact_person, email, phone, address, logo, status, features_json, certificate_template_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [orgName, slug, orgType || 'college', institutionName, description, contactPerson, email, phone, address, logo || '/images/eventra-logo.png', features, tmpl]
    );
    const orgId = orgResult.insertId;

    const hashed = hashPassword(password || 'org123456');
    const [userResult] = await db.query(
      `INSERT INTO users (name, email, password, role, phone, organization_id, status, title) VALUES (?, ?, ?, 'org_admin', ?, ?, 'active', 'Organization Lead')`,
      [contactPerson, email, hashed, phone, orgId]
    );

    const token = crypto.randomBytes(48).toString('hex');
    await db.query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))', [token, userResult.insertId]);

    await sendDirectEmail(db, {
      to: email,
      subject: `Application Received: ${orgName} (Pending Super Admin Review)`,
      type: 'Organization Onboarding',
      html: `<div style="font-family:sans-serif;padding:24px;border:1px solid #eee;border-radius:12px;">
        <h2 style="color:#7C2B3F;">EVENTRA Organization Onboarding</h2>
        <p>Hello <strong>${contactPerson}</strong>,</p>
        <p>Your organization application for <strong>${orgName}</strong> (${institutionName}) has been received and is pending Super Admin review.</p>
      </div>`
    });

    const [orgRows] = await db.query('SELECT * FROM organizations WHERE id = ?', [orgId]);
    const [userRows] = await db.query('SELECT * FROM users WHERE id = ?', [userResult.insertId]);
    res.json({ organization: mapOrg(orgRows[0]), user: mapUser(userRows[0]), token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Super Admin Organization Controls
app.patch('/api/organizations/:id/status', requireRole(['super_admin']), async (req, res) => {
  try {
    const db = await getPool();
    await db.query('UPDATE organizations SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    await writeAuditLog(db, req.user.id, Number(req.params.id), 'org_status_updated', 'organization', req.params.id, `Status set to ${req.body.status}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/organizations/:id/features', requireRole(['super_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT features_json FROM organizations WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    const features = typeof rows[0].features_json === 'string' ? JSON.parse(rows[0].features_json) : (rows[0].features_json || {});
    features[req.body.featureKey] = !features[req.body.featureKey];
    await db.query('UPDATE organizations SET features_json = ? WHERE id = ?', [JSON.stringify(features), req.params.id]);
    res.json({ features });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/organizations/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    if (req.user.role === 'org_admin' && Number(req.params.id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Cannot modify another organization.' });
    }
    const { name, institutionName, description, contactPerson, phone, address, logo } = req.body;
    const db = await getPool();
    const [existing] = await db.query('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ error: 'Organization not found' });
    const prev = existing[0];
    await db.query(
      'UPDATE organizations SET name = ?, institution_name = ?, description = ?, contact_person = ?, phone = ?, address = ?, logo = ? WHERE id = ?',
      [
        name !== undefined ? name : prev.name,
        institutionName !== undefined ? institutionName : prev.institution_name,
        description !== undefined ? description : prev.description,
        contactPerson !== undefined ? contactPerson : prev.contact_person,
        phone !== undefined ? phone : prev.phone,
        address !== undefined ? address : prev.address,
        logo !== undefined ? (logo || null) : prev.logo,
        req.params.id
      ]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/organizations/:id/template', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    if (req.user.role === 'org_admin' && Number(req.params.id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Cannot modify another organization template.' });
    }
    const db = await getPool();
    await db.query('UPDATE organizations SET certificate_template_json = ? WHERE id = ?', [JSON.stringify(req.body), req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Super Admin User Controls (with self-protection!)
app.patch('/api/users/:id/status', requireRole(['super_admin']), async (req, res) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) {
      return res.status(403).json({ error: 'Super Admin cannot deactivate or suspend their own account.' });
    }
    const db = await getPool();
    await db.query("UPDATE users SET status = IF(status = 'active', 'inactive', 'active') WHERE id = ?", [req.params.id]);
    const [rows] = await db.query('SELECT status FROM users WHERE id = ?', [req.params.id]);
    if (rows.length && rows[0].status === 'inactive') {
      await db.query('DELETE FROM sessions WHERE user_id = ?', [req.params.id]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/users/:id/role', requireRole(['super_admin']), async (req, res) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) {
      return res.status(403).json({ error: 'Super Admin cannot downgrade or change their own role.' });
    }
    const db = await getPool();
    await db.query('UPDATE users SET role = ? WHERE id = ?', [req.body.role, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fest Management (Org Admin & Super Admin)
app.post('/api/fests', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const orgId = req.user.role === 'org_admin' ? req.user.organizationId : (req.body.organizationId || 1);
    const { name, description, startDate, endDate, venue, banner, status, coordinatorIds } = req.body;
    const db = await getPool();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const [result] = await db.query(
      'INSERT INTO fests (organization_id, name, slug, description, start_date, end_date, venue, banner, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [orgId, name, slug, description || '', startDate || '', endDate || '', venue || '', banner || '', status || 'upcoming']
    );
    const festId = result.insertId;

    if (Array.isArray(coordinatorIds) && coordinatorIds.length > 0) {
      for (const cid of coordinatorIds) {
        const [uRows] = await db.query('SELECT id, organization_id FROM users WHERE id = ?', [cid]);
        if (uRows.length && Number(uRows[0].organization_id) === Number(orgId)) {
          await db.query(
            'INSERT INTO coordinator_assignments (organization_id, user_id, fest_id, assigned_role) VALUES (?, ?, ?, ?)',
            [orgId, cid, festId, 'Fest Coordinator']
          );
        }
      }
    }

    const [rows] = await db.query('SELECT * FROM fests WHERE id = ?', [festId]);
    res.json({ fest: mapFest(rows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/fests/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [existingRows] = await db.query('SELECT * FROM fests WHERE id = ?', [req.params.id]);
    if (!existingRows.length) return res.status(404).json({ error: 'Fest not found' });
    const existing = existingRows[0];
    const orgId = existing.organization_id;

    if (req.user.role === 'org_admin' && Number(orgId) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { name, description, startDate, endDate, venue, banner, status, coordinatorIds } = req.body || {};
    const finalName = name !== undefined ? String(name).trim() : existing.name;
    const slug = finalName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    await db.query(
      'UPDATE fests SET name = ?, slug = ?, description = ?, start_date = ?, end_date = ?, venue = ?, banner = ?, status = ? WHERE id = ?',
      [
        finalName,
        slug,
        description !== undefined ? description : existing.description,
        startDate !== undefined ? startDate : existing.start_date,
        endDate !== undefined ? endDate : existing.end_date,
        venue !== undefined ? venue : existing.venue,
        banner !== undefined ? banner : (existing.banner || ''),
        status !== undefined ? status : existing.status,
        req.params.id
      ]
    );

    if (Array.isArray(coordinatorIds)) {
      await db.query('DELETE FROM coordinator_assignments WHERE fest_id = ? AND organization_id = ?', [req.params.id, orgId]);
      for (const cid of coordinatorIds) {
        const [uRows] = await db.query('SELECT id, organization_id FROM users WHERE id = ?', [cid]);
        if (uRows.length && Number(uRows[0].organization_id) === Number(orgId)) {
          await db.query(
            'INSERT INTO coordinator_assignments (organization_id, user_id, fest_id, assigned_role) VALUES (?, ?, ?, ?)',
            [orgId, cid, req.params.id, 'Fest Coordinator']
          );
        }
      }
    }

    const [rows] = await db.query('SELECT * FROM fests WHERE id = ?', [req.params.id]);
    res.json({ fest: mapFest(rows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/fests/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT organization_id FROM fests WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Fest not found' });
    if (req.user.role === 'org_admin' && Number(rows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await db.query('DELETE FROM coordinator_assignments WHERE fest_id = ?', [req.params.id]);
    await db.query('DELETE FROM fests WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Coordinator Management (Org Admin — strictly isolated to own organization!)
app.post('/api/org/coordinators', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const orgId = req.user.role === 'org_admin' ? req.user.organizationId : (req.body.organizationId || 1);
    const {
      name,
      email,
      username,
      phone,
      avatar,
      role,
      title,
      password,
      passwordMode,
      status,
      festId,
      eventIds
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Full Name and Email Address are required.' });
    }

    const allowedRole = ['coordinator', 'fest_coordinator'].includes(role) ? role : 'coordinator';
    let plainPassword = password;
    let mustChangePassword = false;

    if (passwordMode === 'generate') {
      plainPassword = `Evt#${crypto.randomBytes(4).toString('hex')}9`;
      mustChangePassword = true;
    } else if (!plainPassword || plainPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const db = await getPool();
    const [existing] = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [email]);
    if (existing.length) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const hashed = hashPassword(plainPassword);
    const [result] = await db.query(
      `INSERT INTO users (name, username, email, password, role, phone, organization_id, status, title, avatar, must_change_password)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        username ? username.trim() : null,
        email.trim(),
        hashed,
        allowedRole,
        phone || null,
        orgId,
        status === 'inactive' ? 'inactive' : 'active',
        title || (allowedRole === 'fest_coordinator' ? 'Fest Coordinator' : 'Event Coordinator'),
        avatar || null,
        mustChangePassword
      ]
    );
    const coordId = result.insertId;

    if (festId) {
      await db.query(
        'INSERT INTO coordinator_assignments (organization_id, user_id, fest_id, assigned_role) VALUES (?, ?, ?, ?)',
        [orgId, coordId, Number(festId), allowedRole === 'fest_coordinator' ? 'Fest Coordinator' : 'Event Coordinator']
      );
    }

    if (Array.isArray(eventIds)) {
      for (const eid of eventIds) {
        const [ev] = await db.query('SELECT id, organization_id FROM events WHERE id = ?', [eid]);
        if (ev.length && Number(ev[0].organization_id) === Number(orgId)) {
          await db.query(
            'INSERT INTO coordinator_assignments (organization_id, user_id, event_id, assigned_role) VALUES (?, ?, ?, ?)',
            [orgId, coordId, Number(eid), 'Event Coordinator']
          );
        }
      }
    }

    await writeAuditLog(db, req.user.id, orgId, 'coordinator_created', 'user', coordId, `Created ${allowedRole} account for ${email}`);

    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [coordId]);
    res.json({
      user: mapUser(rows[0]),
      temporaryPassword: passwordMode === 'generate' ? plainPassword : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/org/coordinators/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [targetRows] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!targetRows.length) return res.status(404).json({ error: 'Coordinator not found.' });
    const target = targetRows[0];

    if (target.role === 'super_admin') {
      return res.status(403).json({ error: 'Cannot modify a Super Admin account.' });
    }
    if (req.user.role === 'org_admin' && Number(target.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Cannot manage coordinators from another organization.' });
    }

    const { name, email, phone, title, role, status, festId, eventIds } = req.body;
    const allowedRole = ['coordinator', 'fest_coordinator'].includes(role) ? role : target.role;
    const newStatus = status === 'inactive' ? 'inactive' : 'active';

    await db.query(
      'UPDATE users SET name = ?, email = ?, phone = ?, title = ?, role = ?, status = ? WHERE id = ?',
      [name || target.name, email || target.email, phone ?? target.phone, title ?? target.title, allowedRole, newStatus, target.id]
    );

    if (newStatus === 'inactive') {
      await db.query('DELETE FROM sessions WHERE user_id = ?', [target.id]);
    }

    if (festId !== undefined || eventIds !== undefined) {
      await db.query('DELETE FROM coordinator_assignments WHERE user_id = ?', [target.id]);
      if (festId) {
        await db.query(
          'INSERT INTO coordinator_assignments (organization_id, user_id, fest_id, assigned_role) VALUES (?, ?, ?, ?)',
          [target.organization_id, target.id, Number(festId), 'Fest Coordinator']
        );
      }
      if (Array.isArray(eventIds)) {
        for (const eid of eventIds) {
          await db.query(
            'INSERT INTO coordinator_assignments (organization_id, user_id, event_id, assigned_role) VALUES (?, ?, ?, ?)',
            [target.organization_id, target.id, Number(eid), 'Event Coordinator']
          );
        }
      }
    }

    const [updated] = await db.query('SELECT * FROM users WHERE id = ?', [target.id]);
    res.json({ user: mapUser(updated[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/org/coordinators/:id/reset-password', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [targetRows] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!targetRows.length) return res.status(404).json({ error: 'Coordinator not found.' });
    const target = targetRows[0];

    if (target.role === 'super_admin') {
      return res.status(403).json({ error: 'Cannot reset Super Admin password from Organization Admin.' });
    }
    if (req.user.role === 'org_admin' && Number(target.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Cannot reset password for coordinators in another organization.' });
    }

    const { password, passwordMode, requireChangeOnNextLogin } = req.body;
    let plainPassword = password;
    let mustChange = Boolean(requireChangeOnNextLogin);

    if (passwordMode === 'generate') {
      plainPassword = `Tmp#${crypto.randomBytes(4).toString('hex')}7`;
      mustChange = true;
    } else if (!plainPassword || plainPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }

    await db.query('UPDATE users SET password = ?, must_change_password = ? WHERE id = ?', [
      hashPassword(plainPassword),
      mustChange,
      target.id
    ]);

    // Invalidate existing sessions for security
    await db.query('DELETE FROM sessions WHERE user_id = ?', [target.id]);

    // Audit log (NEVER store the password!)
    await writeAuditLog(
      db,
      req.user.id,
      target.organization_id,
      'coordinator_password_reset',
      'user',
      target.id,
      `Password reset by ${req.user.email}; requireChange=${mustChange}`
    );

    res.json({
      success: true,
      temporaryPassword: passwordMode === 'generate' ? plainPassword : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/org/coordinators/:id/status', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [targetRows] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!targetRows.length) return res.status(404).json({ error: 'Coordinator not found.' });
    const target = targetRows[0];

    if (target.role === 'super_admin' || Number(target.id) === Number(req.user.id)) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    if (req.user.role === 'org_admin' && Number(target.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Cannot modify coordinators from another organization.' });
    }

    const nextStatus = req.body.status || (target.status === 'active' ? 'inactive' : 'active');
    await db.query('UPDATE users SET status = ? WHERE id = ?', [nextStatus, target.id]);
    if (nextStatus === 'inactive') {
      await db.query('DELETE FROM sessions WHERE user_id = ?', [target.id]);
    }
    await writeAuditLog(db, req.user.id, target.organization_id, `coordinator_${nextStatus}`, 'user', target.id, `Account set to ${nextStatus}`);
    res.json({ success: true, status: nextStatus });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/org/coordinators/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [targetRows] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!targetRows.length) return res.status(404).json({ error: 'Coordinator not found.' });
    const target = targetRows[0];

    if (target.role === 'super_admin' || Number(target.id) === Number(req.user.id)) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    if (req.user.role === 'org_admin' && Number(target.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Cannot remove coordinators from another organization.' });
    }

    await db.query('DELETE FROM sessions WHERE user_id = ?', [target.id]);
    await db.query('DELETE FROM coordinator_assignments WHERE user_id = ?', [target.id]);
    await db.query('DELETE FROM users WHERE id = ?', [target.id]);
    await writeAuditLog(db, req.user.id, target.organization_id, 'coordinator_removed', 'user', target.id, `Removed coordinator ${target.email}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Events CRUD (with org isolation & coordinator assignment sync)
app.post('/api/events', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const e = req.body;
    const orgId = req.user.role === 'org_admin' ? req.user.organizationId : (e.organizationId || 1);
    const db = await getPool();
    const slug = e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const minTeam = Math.max(1, Number(e.minTeamSize || 1));
    const maxTeam = Math.max(minTeam, Number(e.maxTeamSize || minTeam));
    const [result] = await db.query(
      `INSERT INTO events (organization_id, fest_id, name, slug, category, category_slug, description, event_type, ticket_price, participation_type, min_team_size, max_team_size, event_date, start_time, end_time, venue, max_participants, current_participants, status, visibility, is_featured, banner, assigned_coordinator)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, FALSE, ?, ?)`,
      [
        orgId,
        e.festId || null,
        e.name,
        slug,
        e.category,
        (e.categorySlug || e.category).toLowerCase(),
        e.description,
        e.eventType || 'free',
        e.ticketPrice || 0,
        e.participationType || 'individual',
        e.participationType === 'team' ? minTeam : 1,
        e.participationType === 'team' ? maxTeam : 1,
        e.date,
        e.startTime || '10:00 AM',
        e.endTime || '05:00 PM',
        e.venue,
        e.maxParticipants || 200,
        e.status || 'registration_open',
        e.visibility || 'public',
        e.banner,
        e.assignedCoordinator || null
      ]
    );
    const eventId = result.insertId;

    if (Array.isArray(e.coordinatorIds)) {
      for (const cid of e.coordinatorIds) {
        const [uRows] = await db.query('SELECT id, organization_id FROM users WHERE id = ?', [cid]);
        if (uRows.length && Number(uRows[0].organization_id) === Number(orgId)) {
          await db.query(
            'INSERT INTO coordinator_assignments (organization_id, user_id, event_id, assigned_role) VALUES (?, ?, ?, ?)',
            [orgId, cid, eventId, 'Event Coordinator']
          );
        }
      }
    }

    const [rows] = await db.query('SELECT * FROM events WHERE id = ?', [eventId]);
    res.json({ event: mapEvent(rows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/events/:id', requireRole(['super_admin', 'org_admin', 'fest_coordinator', 'coordinator']), async (req, res) => {
  try {
    const db = await getPool();
    const [evRows] = await db.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    if (!evRows.length) return res.status(404).json({ error: 'Event not found' });
    const ev = evRows[0];

    if (req.user.role === 'org_admin' && Number(ev.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user.role === 'coordinator' || req.user.role === 'fest_coordinator') {
      const { eventIds } = await getCoordinatorScope(db, req.user.id);
      if (!eventIds.includes(Number(ev.id))) {
        return res.status(403).json({ error: 'Not assigned to this event.' });
      }
    }

    const {
      status,
      name,
      festId,
      category,
      categorySlug,
      venue,
      date,
      startTime,
      endTime,
      description,
      eventType,
      ticketPrice,
      participationType,
      minTeamSize,
      maxTeamSize,
      maxParticipants,
      visibility,
      banner,
      coordinatorIds
    } = req.body || {};

    const finalName = name !== undefined ? String(name).trim() : ev.name;
    const finalSlug = finalName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const finalCategory = category !== undefined ? category : ev.category;
    const finalCategorySlug = categorySlug !== undefined ? categorySlug : (finalCategory ? finalCategory.toLowerCase() : ev.category_slug);

    await db.query(
      `UPDATE events SET
        status = ?,
        fest_id = ?,
        name = ?,
        slug = ?,
        category = ?,
        category_slug = ?,
        venue = ?,
        event_date = ?,
        start_time = ?,
        end_time = ?,
        description = ?,
        event_type = ?,
        ticket_price = ?,
        participation_type = ?,
        min_team_size = ?,
        max_team_size = ?,
        max_participants = ?,
        visibility = ?,
        banner = ?
       WHERE id = ?`,
      [
        status !== undefined ? status : ev.status,
        festId !== undefined ? (festId ? Number(festId) : null) : ev.fest_id,
        finalName,
        finalSlug,
        finalCategory,
        finalCategorySlug,
        venue !== undefined ? venue : ev.venue,
        date !== undefined ? date : ev.event_date,
        startTime !== undefined ? startTime : ev.start_time,
        endTime !== undefined ? endTime : ev.end_time,
        description !== undefined ? description : ev.description,
        eventType !== undefined ? eventType : ev.event_type,
        ticketPrice !== undefined ? Number(ticketPrice) : ev.ticket_price,
        participationType !== undefined ? participationType : ev.participation_type,
        minTeamSize !== undefined ? Number(minTeamSize) : (ev.min_team_size || 1),
        maxTeamSize !== undefined ? Number(maxTeamSize) : ev.max_team_size,
        maxParticipants !== undefined ? Number(maxParticipants) : ev.max_participants,
        visibility !== undefined ? visibility : (ev.visibility || 'public'),
        banner !== undefined ? banner : ev.banner,
        req.params.id
      ]
    );

    if (Array.isArray(coordinatorIds) && ['super_admin', 'org_admin'].includes(req.user.role)) {
      await db.query('DELETE FROM coordinator_assignments WHERE event_id = ? AND organization_id = ?', [req.params.id, ev.organization_id]);
      for (const cid of coordinatorIds) {
        const [uRows] = await db.query('SELECT id, organization_id FROM users WHERE id = ?', [cid]);
        if (uRows.length && Number(uRows[0].organization_id) === Number(ev.organization_id)) {
          await db.query(
            'INSERT INTO coordinator_assignments (organization_id, user_id, event_id, assigned_role) VALUES (?, ?, ?, ?)',
            [ev.organization_id, cid, req.params.id, 'Event Coordinator']
          );
        }
      }
    }

    const [updatedRows] = await db.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    res.json({ success: true, event: mapEvent(updatedRows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/events/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [evRows] = await db.query('SELECT organization_id FROM events WHERE id = ?', [req.params.id]);
    if (!evRows.length) return res.status(404).json({ error: 'Event not found' });
    if (req.user.role === 'org_admin' && Number(evRows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await db.query('DELETE FROM coordinator_assignments WHERE event_id = ?', [req.params.id]);
    await db.query('DELETE FROM bookings WHERE event_id = ?', [req.params.id]);
    await db.query('DELETE FROM certificate_requests WHERE event_id = ?', [req.params.id]);
    await db.query('DELETE FROM events WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Guest Event Booking (Public)
app.post('/api/bookings', async (req, res) => {
  try {
    const {
      eventId,
      attendeeName,
      attendeeEmail,
      attendeePhone,
      institution,
      teamName,
      teamSize,
      teamMembers,
      ticketType,
      payLater,
      accountPassword
    } = req.body;
    const db = await getPool();
    const [eventRows] = await db.query('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!eventRows.length) return res.status(404).json({ error: 'Event not found' });

    const event = eventRows[0];
    const isTeamEvent = event.participation_type === 'team';
    const minTeam = Math.max(1, Number(event.min_team_size || 1));
    const maxTeam = Math.max(minTeam, Number(event.max_team_size || 1));
    const finalTeamSize = isTeamEvent ? Number(teamSize || minTeam) : 1;
    if (isTeamEvent && (finalTeamSize < minTeam || finalTeamSize > maxTeam)) {
      return res.status(400).json({ error: `Team size must be between ${minTeam} and ${maxTeam} participants.` });
    }
    const normalizedMembers = isTeamEvent && Array.isArray(teamMembers)
      ? teamMembers.map((m) => String(m || '').trim()).filter(Boolean)
      : [];

    const randomHex = Math.random().toString(36).substring(2, 9).toUpperCase();
    const reference = `EVT-2026-${randomHex}`;
    const token = `PASS_TOKEN_${Date.now()}_${randomHex}`;
    const isPaid = event.event_type === 'paid' && Number(event.ticket_price || 0) > 0;
    const isPendingPayment = isPaid && Boolean(payLater);
    const txnRef = isPaid && !isPendingPayment ? `TXN-SANDBOX-${randomHex}` : null;
    const paymentStatus = isPaid ? (isPendingPayment ? 'pending' : 'paid') : 'free';
    const bookingStatus = isPendingPayment ? 'pending_payment' : 'confirmed';
    const createdLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    const [result] = await db.query(
      `INSERT INTO bookings (booking_reference, event_id, event_name, attendee_name, attendee_email, attendee_phone, institution, ticket_type, amount, payment_status, transaction_ref, booking_status, qr_token, team_name, team_size, team_members, checked_in, created_at_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE, ?)`,
      [
        reference,
        event.id,
        event.name,
        attendeeName,
        attendeeEmail,
        attendeePhone,
        institution || 'Independent Participant',
        ticketType || (isPaid ? `General Admission (Rs. ${event.ticket_price})` : 'Standard Pass (Free)'),
        isPaid ? event.ticket_price : 0,
        paymentStatus,
        txnRef,
        bookingStatus,
        token,
        teamName || null,
        finalTeamSize,
        normalizedMembers.length ? JSON.stringify(normalizedMembers) : null,
        createdLabel
      ]
    );

    await db.query('UPDATE events SET current_participants = current_participants + 1 WHERE id = ?', [event.id]);

    // Optional participant account creation stored in MySQL `users` table
    let sessionToken = null;
    let participantUser = null;
    let accountCreated = false;
    const cleanEmail = String(attendeeEmail || '').trim().toLowerCase();
    if (accountPassword && String(accountPassword).length >= 6 && cleanEmail) {
      const [existingUsers] = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [cleanEmail]);
      if (!existingUsers.length) {
        const username = cleanEmail.split('@')[0].replace(/[^a-z0-9._-]/gi, '') + '_' + Math.random().toString(36).slice(2, 6);
        const hashed = hashPassword(String(accountPassword));
        const [uRes] = await db.query(
          `INSERT INTO users (name, email, username, phone, password, role, status, must_change_password)
           VALUES (?, ?, ?, ?, ?, 'participant', 'active', FALSE)`,
          [String(attendeeName || '').trim() || username, cleanEmail, username, attendeePhone || null, hashed]
        );
        sessionToken = crypto.randomBytes(48).toString('hex');
        await db.query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))', [sessionToken, uRes.insertId]);
        const [uRows] = await db.query('SELECT * FROM users WHERE id = ?', [uRes.insertId]);
        participantUser = mapUser(uRows[0]);
        accountCreated = true;
      }
    }

    await sendDirectEmail(db, {
      to: attendeeEmail,
      subject: `Pass Confirmed: ${event.name} (${reference})`,
      type: 'Event Pass',
      attachment: `${reference}-Pass.pdf`,
      html: `<div style="font-family:sans-serif;padding:24px;border:1px solid #eee;border-radius:12px;">
        <h2 style="color:#7C2B3F;">Your EVENTRA Pass is Confirmed!</h2>
        <p>Hi <strong>${attendeeName}</strong>,</p>
        <p>You are registered for <strong>${event.name}</strong>.</p>
        <p><strong>Pass Reference:</strong> ${reference}<br/><strong>Date:</strong> ${event.event_date}<br/><strong>Venue:</strong> ${event.venue}</p>
        <p>Present your QR pass at the event gate for check-in.</p>
      </div>`
    });

    const [bookingRows] = await db.query('SELECT * FROM bookings WHERE id = ?', [result.insertId]);
    res.json({
      booking: mapBooking(bookingRows[0]),
      token: sessionToken,
      user: participantUser,
      accountCreated
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Complete pending payment from Participant Dashboard
app.post('/api/bookings/:id/pay', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT b.*, e.event_date, e.venue, e.organization_id FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Booking not found' });
    const b = rows[0];

    const isOwner = b.attendee_email && req.user.email && b.attendee_email.toLowerCase() === req.user.email.toLowerCase();
    const isAdmin = req.user.role === 'super_admin' || (req.user.role === 'org_admin' && Number(b.organization_id) === Number(req.user.organizationId));
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'You are not authorized to pay for this booking.' });
    }
    if (b.booking_status === 'cancelled') {
      return res.status(400).json({ error: 'Cannot pay for a cancelled booking.' });
    }
    if (b.payment_status === 'paid' || b.payment_status === 'free') {
      return res.status(409).json({ error: 'This booking is already paid.' });
    }

    const txnRef = `TXN-LIVE-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    await db.query(
      "UPDATE bookings SET payment_status = 'paid', booking_status = 'confirmed', transaction_ref = ? WHERE id = ?",
      [txnRef, b.id]
    );

    await sendAndLogEmail({
      to: b.attendee_email,
      subject: `Payment Confirmed & Event Pass: ${b.event_name}`,
      type: 'Pass Confirmation',
      attachment: `${b.booking_reference}-Pass.pdf`,
      html: `<div style="font-family:sans-serif;padding:24px;border:1px solid #eee;border-radius:12px;">
        <h2 style="color:#7C2B3F;">Payment Received — Your EVENTRA Pass is Confirmed!</h2>
        <p>Hi <strong>${b.attendee_name}</strong>,</p>
        <p>Your payment of <strong>Rs. ${b.amount}</strong> (Ref: ${txnRef}) for <strong>${b.event_name}</strong> has been confirmed.</p>
        <p><strong>Pass Reference:</strong> ${b.booking_reference}<br/><strong>Date:</strong> ${b.event_date}<br/><strong>Venue:</strong> ${b.venue}</p>
        <p>Present your QR pass at the event gate for check-in.</p>
      </div>`
    });

    const [updatedRows] = await db.query('SELECT * FROM bookings WHERE id = ?', [b.id]);
    res.json({ booking: mapBooking(updatedRows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check-In & Cancel Booking (Scoped to authorized staff)
app.patch('/api/bookings/:id/checkin', requireRole(['super_admin', 'org_admin', 'fest_coordinator', 'coordinator']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT b.*, e.organization_id FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Booking not found' });
    const b = rows[0];

    if (req.user.role === 'org_admin' && Number(b.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user.role === 'coordinator' || req.user.role === 'fest_coordinator') {
      const { eventIds } = await getCoordinatorScope(db, req.user.id);
      if (!eventIds.includes(Number(b.event_id))) {
        return res.status(403).json({ error: 'Not assigned to this event.' });
      }
    }
    if (b.checked_in) return res.status(409).json({ error: 'Already checked in' });

    const nowStr = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    await db.query("UPDATE bookings SET checked_in = TRUE, checked_in_at = ?, booking_status = 'attended' WHERE id = ?", [nowStr, req.params.id]);
    res.json({ checkedInAt: nowStr });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/bookings/:id/cancel', requireRole(['super_admin', 'org_admin', 'participant']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT b.event_id, b.attendee_email, e.organization_id FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'org_admin' && Number(rows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user.role === 'participant' && (!rows[0].attendee_email || rows[0].attendee_email.toLowerCase() !== (req.user.email || '').toLowerCase())) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await db.query("UPDATE bookings SET booking_status = 'cancelled' WHERE id = ?", [req.params.id]);
    await db.query('UPDATE events SET current_participants = GREATEST(0, current_participants - 1) WHERE id = ?', [rows[0].event_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Certificate Requests, Direct Generation & Status Management
app.post('/api/certificate-requests', requireRole(['super_admin', 'org_admin', 'fest_coordinator', 'coordinator']), async (req, res) => {
  try {
    const { eventId, eventName, organizationId, notes, recipients } = req.body;
    const db = await getPool();

    if (req.user.role === 'coordinator' || req.user.role === 'fest_coordinator') {
      const { eventIds } = await getCoordinatorScope(db, req.user.id);
      if (!eventIds.includes(Number(eventId))) {
        return res.status(403).json({ error: 'Not assigned to this event.' });
      }
    }

    const [evRows] = await db.query('SELECT organization_id FROM events WHERE id = ?', [eventId]);
    const orgId = evRows.length ? evRows[0].organization_id : (organizationId || req.user.organizationId || 1);

    const [orgRows] = await db.query('SELECT certificate_template_json FROM organizations WHERE id = ?', [orgId]);
    const tmpl = orgRows.length && orgRows[0].certificate_template_json
      ? (typeof orgRows[0].certificate_template_json === 'string' ? JSON.parse(orgRows[0].certificate_template_json) : orgRows[0].certificate_template_json)
      : {};
    const nowLabel = new Date().toLocaleString();

    const [result] = await db.query(
      `INSERT INTO certificate_requests (event_id, event_name, organization_id, submitted_by_coordinator, submitted_at_label, template_name, status, notes, recipients_json)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [eventId, eventName, orgId, req.user.name, nowLabel, tmpl.name || 'Official Template', notes || 'Audited recipient awards', JSON.stringify(recipients)]
    );

    const [rows] = await db.query('SELECT * FROM certificate_requests WHERE id = ?', [result.insertId]);
    res.json({ request: mapRequest(rows[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/certificate-requests/:id/approve', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [reqRows] = await db.query('SELECT * FROM certificate_requests WHERE id = ?', [req.params.id]);
    if (!reqRows.length) return res.status(404).json({ error: 'Request not found' });

    const request = mapRequest(reqRows[0]);
    if (req.user.role === 'org_admin' && Number(request.organizationId) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const [orgRows] = await db.query('SELECT * FROM organizations WHERE id = ?', [request.organizationId]);
    const org = orgRows.length ? mapOrg(orgRows[0]) : { name: 'Organization', logo: '/images/eventra-logo.png', contactPerson: 'Director', certificateTemplate: {} };
    const [evRows] = await db.query('SELECT e.*, f.name AS fest_name FROM events e LEFT JOIN fests f ON f.id = e.fest_id WHERE e.id = ?', [request.eventId]);
    const ev = evRows[0] || {};
    const tmpl = org.certificateTemplate || {};
    const issueDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const nowStr = new Date().toLocaleString();

    const issued = [];
    for (const rec of request.recipients) {
      const certNum = `CERT-EVT-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const [cRes] = await db.query(
        `INSERT INTO certificates (certificate_number, event_id, event_name, fest_name, organization_name, org_logo, recipient_name, recipient_email, achievement, certificate_type, rank_position, issue_date, event_date, signatory_name, signatory_title, second_signatory_name, second_signatory_title, template_json, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued')`,
        [
          certNum,
          request.eventId,
          request.eventName,
          ev.fest_name || null,
          org.name,
          org.logo,
          rec.name,
          rec.email,
          rec.award,
          rec.certificateType || 'Achievement',
          rec.rankPosition || 1,
          issueDate,
          ev.event_date || issueDate,
          tmpl.signatoryName || org.contactPerson,
          tmpl.signatoryTitle || 'Director',
          tmpl.secondSignatoryName || 'Dean of Student Affairs',
          tmpl.secondSignatoryTitle || org.institutionName || '',
          JSON.stringify(tmpl)
        ]
      );
      const [cRows] = await db.query('SELECT * FROM certificates WHERE id = ?', [cRes.insertId]);
      issued.push(mapCert(cRows[0]));
    }

    const emailSummary = await dispatchCertificateBatchEmails(db, issued);

    await db.query("UPDATE certificate_requests SET status = 'approved' WHERE id = ?", [req.params.id]);
    res.json({ certificates: issued, emailSummary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/certificate-requests/:id/reject', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [reqRows] = await db.query('SELECT organization_id FROM certificate_requests WHERE id = ?', [req.params.id]);
    if (!reqRows.length) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'org_admin' && Number(reqRows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await db.query("UPDATE certificate_requests SET status = 'rejected', rejection_reason = ? WHERE id = ?", [req.body.reason || 'Revision requested', req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Direct Certificate Generation & Status Management (Org Admin)
app.post('/api/certificates/generate', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const { eventId, recipients, status } = req.body;
    const db = await getPool();
    const [evRows] = await db.query('SELECT e.*, f.name AS fest_name FROM events e LEFT JOIN fests f ON f.id = e.fest_id WHERE e.id = ?', [eventId]);
    if (!evRows.length) return res.status(404).json({ error: 'Event not found' });
    const ev = evRows[0];

    if (req.user.role === 'org_admin' && Number(ev.organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const [orgRows] = await db.query('SELECT * FROM organizations WHERE id = ?', [ev.organization_id]);
    const org = mapOrg(orgRows[0]);
    const tmpl = org.certificateTemplate || {};
    const issueDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const certStatus = ['draft', 'generated', 'issued', 'sent'].includes(status) ? status : 'generated';

    const created = [];
    for (const rec of recipients) {
      const certNum = `CERT-EVT-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const [cRes] = await db.query(
        `INSERT INTO certificates (certificate_number, event_id, event_name, fest_name, organization_name, org_logo, recipient_name, recipient_email, achievement, certificate_type, rank_position, issue_date, event_date, signatory_name, signatory_title, second_signatory_name, second_signatory_title, template_json, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          certNum,
          ev.id,
          ev.name,
          ev.fest_name || null,
          org.name,
          org.logo,
          rec.name,
          rec.email,
          rec.achievement || 'Certificate of Participation',
          rec.certificateType || 'Participation',
          rec.rankPosition || 1,
          issueDate,
          ev.event_date || issueDate,
          tmpl.signatoryName || org.contactPerson,
          tmpl.signatoryTitle || 'Director',
          tmpl.secondSignatoryName || 'Dean of Student Affairs',
          tmpl.secondSignatoryTitle || org.institutionName || '',
          JSON.stringify(tmpl),
          certStatus
        ]
      );
      const [cRows] = await db.query('SELECT * FROM certificates WHERE id = ?', [cRes.insertId]);
      created.push(mapCert(cRows[0]));
    }

    let emailSummary = null;
    if (['issued', 'sent'].includes(certStatus)) {
      emailSummary = await dispatchCertificateBatchEmails(db, created);
    }

    res.json({ certificates: created, emailSummary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/certificates/:id', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT c.*, e.organization_id, COALESCE(o.logo, c.org_logo) AS org_logo, COALESCE(c.template_json, o.certificate_template_json) AS template_json FROM certificates c JOIN events e ON e.id = c.event_id LEFT JOIN organizations o ON o.id = e.organization_id WHERE c.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Certificate not found' });
    if (req.user.role === 'org_admin' && Number(rows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const {
      recipientName,
      recipientEmail,
      eventName,
      festName,
      achievement,
      certificateType,
      issueDate,
      eventDate,
      signatoryName,
      signatoryTitle,
      secondSignatoryName,
      secondSignatoryTitle,
      templateJson
    } = req.body;

    await db.query(
      `UPDATE certificates SET
        recipient_name = COALESCE(?, recipient_name),
        recipient_email = COALESCE(?, recipient_email),
        event_name = COALESCE(?, event_name),
        fest_name = ?,
        achievement = COALESCE(?, achievement),
        certificate_type = COALESCE(?, certificate_type),
        issue_date = COALESCE(?, issue_date),
        event_date = COALESCE(?, event_date),
        signatory_name = COALESCE(?, signatory_name),
        signatory_title = COALESCE(?, signatory_title),
        second_signatory_name = COALESCE(?, second_signatory_name),
        second_signatory_title = COALESCE(?, second_signatory_title),
        template_json = COALESCE(?, template_json)
      WHERE id = ?`,
      [
        recipientName || null,
        recipientEmail || null,
        eventName || null,
        festName !== undefined ? (festName || null) : rows[0].fest_name,
        achievement || null,
        certificateType || null,
        issueDate || null,
        eventDate || null,
        signatoryName || null,
        signatoryTitle || null,
        secondSignatoryName || null,
        secondSignatoryTitle || null,
        templateJson ? JSON.stringify(templateJson) : null,
        req.params.id
      ]
    );

    const [updated] = await db.query('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    res.json({ certificate: mapCert(updated[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/certificates/:id/status', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT c.*, e.organization_id, COALESCE(o.logo, c.org_logo) AS org_logo, COALESCE(c.template_json, o.certificate_template_json) AS template_json FROM certificates c JOIN events e ON e.id = c.event_id LEFT JOIN organizations o ON o.id = e.organization_id WHERE c.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'org_admin' && Number(rows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const nextStatus = req.body.status;
    if (!['draft', 'generated', 'issued', 'sent', 'revoked'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    await db.query('UPDATE certificates SET status = ? WHERE id = ?', [nextStatus, req.params.id]);
    const certObj = mapCert(rows[0]);
    certObj.status = nextStatus;

    let emailResult = null;
    if (nextStatus === 'issued' || nextStatus === 'sent') {
      emailResult = await sendCertificateEmailWithPdf(db, certObj);
    }
    res.json({ success: true, emailResult, certificate: certObj });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/certificates/:id/send-email', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT c.*, e.organization_id, COALESCE(o.logo, c.org_logo) AS org_logo, COALESCE(c.template_json, o.certificate_template_json) AS template_json FROM certificates c JOIN events e ON e.id = c.event_id LEFT JOIN organizations o ON o.id = e.organization_id WHERE c.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Certificate not found' });
    if (req.user.role === 'org_admin' && Number(rows[0].organization_id) !== Number(req.user.organizationId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const certObj = mapCert(rows[0]);
    const result = await sendCertificateEmailWithPdf(db, certObj);
    res.json({ success: result.sent, ...result, certificate: certObj });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/certificates/send-bulk-email', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const { certificateIds } = req.body || {};
    if (!Array.isArray(certificateIds) || certificateIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one certificate to email.' });
    }
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT c.*, e.organization_id, COALESCE(o.logo, c.org_logo) AS org_logo, COALESCE(c.template_json, o.certificate_template_json) AS template_json FROM certificates c JOIN events e ON e.id = c.event_id LEFT JOIN organizations o ON o.id = e.organization_id WHERE c.id IN (?)',
      [certificateIds]
    );
    const allowed = rows.filter(
      (r) => req.user.role !== 'org_admin' || Number(r.organization_id) === Number(req.user.organizationId)
    );
    const certs = allowed.map(mapCert);
    const emailSummary = await dispatchCertificateBatchEmails(db, certs);
    res.json({ success: true, certificates: certs, emailSummary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SMTP Configuration & Direct Email Testing (Super Admin)
app.get('/api/admin/smtp', requireRole(['super_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const cfg = await getSmtpConfig(db);
    res.json({
      configured: Boolean(cfg.pass),
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      username: cfg.user,
      fromEmail: cfg.fromEmail,
      fromName: cfg.fromName
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/smtp', requireRole(['super_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const { host, port, secure, username, password, fromEmail, fromName } = req.body || {};
    const [existing] = await db.query('SELECT * FROM smtp_settings WHERE id = 1 LIMIT 1');
    const prev = existing[0] || {};
    const finalHost = (host || prev.host || 'smtp.gmail.com').trim();
    const finalPort = Number(port || prev.port || 587);
    const finalSecure = secure !== undefined ? Boolean(secure) : Boolean(prev.secure);
    const finalUser = (username || prev.username || process.env.MAIL_USERNAME || '').trim();
    const finalPass = password && String(password).trim() ? String(password).trim() : (prev.password || null);
    const finalFromEmail = (fromEmail || prev.from_email || finalUser || process.env.MAIL_FROM_ADDRESS || '').trim();
    const finalFromName = (fromName || prev.from_name || 'EVENTRA').trim();

    await db.query(
      `INSERT INTO smtp_settings (id, host, port, secure, username, password, from_email, from_name)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         host = VALUES(host),
         port = VALUES(port),
         secure = VALUES(secure),
         username = VALUES(username),
         password = VALUES(password),
         from_email = VALUES(from_email),
         from_name = VALUES(from_name)`,
      [finalHost, finalPort, finalSecure ? 1 : 0, finalUser, finalPass, finalFromEmail, finalFromName]
    );
    res.json({ success: true, configured: Boolean(finalPass) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/smtp/test', requireRole(['super_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const to = (req.body?.to || req.user?.email || '').trim();
    if (!to) return res.status(400).json({ error: 'Recipient email address is required' });
    const result = await sendDirectEmail(db, {
      to,
      subject: 'EVENTRA Direct Mailing Test',
      type: 'SMTP Test',
      html: `<div style="font-family:sans-serif;padding:24px;border:1px solid #eee;border-radius:12px;">
        <h2 style="color:#7C2B3F;">EVENTRA Direct Email Working</h2>
        <p>This is a live SMTP verification email sent directly from <strong>EVENTRA</strong>.</p>
        <p style="color:#666;font-size:12px;">Sent at ${new Date().toISOString()}</p>
      </div>`,
      text: 'EVENTRA Direct Email Working. This is a live SMTP verification email.'
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email-logs/:id/retry', requireRole(['super_admin', 'org_admin']), async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM email_logs WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Email log not found' });
    const row = rows[0];
    let pdfAttachments = [];
    let htmlBody = `<div style="font-family:sans-serif;padding:24px;border:1px solid #eee;border-radius:12px;">
      <h2 style="color:#7C2B3F;">${row.subject}</h2>
      <p>Type: <strong>${row.type}</strong></p>
      ${row.attachment ? `<p>Attachment: <strong>${row.attachment}</strong></p>` : ''}
      <p>Resent via EVENTRA Direct Email Dispatch.</p>
    </div>`;
    let textBody = `${row.subject} (${row.type}) - Resent via EVENTRA Direct Email Dispatch.`;

    if (row.type === 'Certificate Delivery' && row.attachment && row.attachment.endsWith('.pdf')) {
      const certNumMatch = row.attachment.match(/(CERT-[A-Z0-9-]+)/i);
      const certNum = certNumMatch ? certNumMatch[1] : row.attachment.replace(/\.pdf$/i, '');
      const [certRows] = await db.query(
        'SELECT c.*, COALESCE(o.logo, c.org_logo) AS org_logo, COALESCE(c.template_json, o.certificate_template_json) AS template_json FROM certificates c LEFT JOIN events e ON e.id = c.event_id LEFT JOIN organizations o ON o.id = e.organization_id WHERE c.certificate_number = ? LIMIT 1',
        [certNum]
      );
      if (certRows.length) {
        try {
          const certObj = mapCert(certRows[0]);
          const pdfBuffer = await generateCertificatePdfBuffer(certObj);
          pdfAttachments = [{ filename: row.attachment, content: pdfBuffer, contentType: 'application/pdf' }];
          htmlBody = buildCertificateEmailHtml(certObj);
          textBody = `Congratulations ${certObj.recipientName}! Your official verified certificate PDF (${certObj.certificateNumber}) for ${certObj.eventName} is attached to this email.`;
        } catch {
          // Skip attachment if generation fails
        }
      }
    }
    const result = await sendDirectEmail(db, {
      to: row.to_email,
      subject: row.subject,
      type: row.type,
      attachment: row.attachment || null,
      attachments: pdfAttachments,
      html: htmlBody,
      text: textBody
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built React dist/ in production
const DIST_DIR = path.join(__dirname, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule && !process.env.VERCEL) {
  initDatabase()
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`EVENTRA Express + MySQL API running on http://127.0.0.1:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize MySQL database:', err);
      process.exit(1);
    });
}

export default app;
