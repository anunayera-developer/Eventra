import mysql from 'mysql2/promise';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import tls from 'tls';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SSL_REQUIRED_HOST_SUFFIXES = [
  '.tidbcloud.com',
  '.psdb.cloud',
  '.aivencloud.com',
  '.mysql.database.azure.com',
];

function parseConnectionUrl(rawUrl) {
  if (!rawUrl) return {};
  try {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname || undefined,
      port: parsed.port ? Number(parsed.port) : undefined,
      user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
      database: parsed.pathname ? parsed.pathname.replace(/^\//, '') || undefined : undefined,
      sslParam:
        parsed.searchParams.get('ssl') ||
        parsed.searchParams.get('ssl-mode') ||
        parsed.searchParams.get('sslmode') ||
        undefined,
    };
  } catch {
    return {};
  }
}

function resolveSslCa(host) {
  if (process.env.DB_SSL_CA) {
    const raw = process.env.DB_SSL_CA.trim();
    const pem = raw.includes('BEGIN CERTIFICATE')
      ? raw.replace(/\\n/g, '\n')
      : Buffer.from(raw, 'base64').toString('utf8');
    return [...tls.rootCertificates, pem];
  }

  if (process.env.DB_SSL_CA_PATH && fs.existsSync(process.env.DB_SSL_CA_PATH)) {
    return [...tls.rootCertificates, fs.readFileSync(process.env.DB_SSL_CA_PATH, 'utf8')];
  }

  const bundledCaPath = path.join(__dirname, 'isrgrootx1.pem');
  if (
    fs.existsSync(bundledCaPath) &&
    (process.env.DB_SSL === 'true' || host.endsWith('.tidbcloud.com'))
  ) {
    return [...tls.rootCertificates, fs.readFileSync(bundledCaPath, 'utf8')];
  }

  return undefined;
}

function buildDbSettings() {
  const urlParts = parseConnectionUrl(
    process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.DB_URL
  );

  const envHost = process.env.DB_HOST;
  const ignoreLocalHostOnCloud = Boolean(urlParts.host) && (!envHost || envHost === '127.0.0.1' || envHost === 'localhost');
  const host = (ignoreLocalHostOnCloud ? urlParts.host : envHost) || urlParts.host || '127.0.0.1';
  const port = Number((ignoreLocalHostOnCloud ? urlParts.port : process.env.DB_PORT) || urlParts.port || 3306);
  const user = (ignoreLocalHostOnCloud ? urlParts.user : (process.env.DB_USERNAME || process.env.DB_USER)) || urlParts.user || 'root';
  const password = (ignoreLocalHostOnCloud ? urlParts.password : process.env.DB_PASSWORD) ?? urlParts.password ?? 'root';
  const dbName = (ignoreLocalHostOnCloud ? urlParts.database : (process.env.DB_DATABASE || process.env.DB_NAME)) || urlParts.database || 'eventra_platform';
  const hasExplicitDb = Boolean(
    (!ignoreLocalHostOnCloud && (process.env.DB_DATABASE || process.env.DB_NAME)) || urlParts.database
  );

  const hostRequiresSsl = SSL_REQUIRED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
  const sslUrlEnabled =
    Boolean(urlParts.sslParam) && urlParts.sslParam.toLowerCase() !== 'disabled' && urlParts.sslParam !== 'false';
  const useSsl =
    process.env.DB_SSL !== 'false' &&
    (process.env.DB_SSL === 'true' ||
      Boolean(process.env.DB_SSL_CA) ||
      Boolean(process.env.DB_SSL_CA_PATH) ||
      sslUrlEnabled ||
      hostRequiresSsl);

  const config = {
    host,
    port,
    user,
    password,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT || 10000),
    enableKeepAlive: true,
  };

  if (useSsl) {
    const ca = resolveSslCa(host);
    config.ssl = {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(ca ? { ca } : {}),
    };
  }

  return { config, dbName, hasExplicitDb };
}

const { config: DB_CONFIG, dbName: DB_NAME, hasExplicitDb: HAS_EXPLICIT_DB } = buildDbSettings();

let pool;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !password) return false;
  if (storedHash.startsWith('scrypt$')) {
    const [, salt, originalHex] = storedHash.split('$');
    if (!salt || !originalHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  }
  return false;
}

export async function getPool() {
  if (!pool) {
    if (!HAS_EXPLICIT_DB) {
      const tempConn = await mysql.createConnection(DB_CONFIG);
      await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      await tempConn.end();
    }

    pool = mysql.createPool({
      ...DB_CONFIG,
      database: DB_NAME,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || (process.env.VERCEL ? 5 : 10)),
    });
  }
  return pool;
}

export async function checkDatabaseConnection() {
  const db = await getPool();
  await db.query('SELECT 1');
}

async function ensureColumn(db, table, column, definition) {
  const [cols] = await db.query(`SHOW COLUMNS FROM \`${table}\` LIKE ?`, [column]);
  if (cols.length === 0) {
    await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }
}

export async function initDatabase() {
  const db = await getPool();

  await db.query(`
    CREATE TABLE IF NOT EXISTS organizations (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL,
      org_type VARCHAR(60) DEFAULT 'college',
      institution_name VARCHAR(255) NOT NULL,
      description TEXT,
      contact_person VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      address VARCHAR(500),
      logo VARCHAR(500) DEFAULT '/images/eventra-logo.png',
      status ENUM('pending', 'approved', 'rejected', 'suspended') DEFAULT 'pending',
      features_json JSON,
      certificate_template_json JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      username VARCHAR(100) NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('super_admin', 'org_admin', 'fest_coordinator', 'coordinator', 'participant') NOT NULL,
      phone VARCHAR(50),
      organization_id BIGINT NULL,
      status ENUM('active', 'inactive') DEFAULT 'active',
      title VARCHAR(255),
      avatar VARCHAR(500),
      must_change_password BOOLEAN DEFAULT FALSE,
      last_login_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Safe migrations on existing users table
  await db.query(`ALTER TABLE users MODIFY COLUMN role ENUM('super_admin', 'org_admin', 'fest_coordinator', 'coordinator', 'participant') NOT NULL`);
  await ensureColumn(db, 'users', 'username', 'VARCHAR(100) NULL');
  await ensureColumn(db, 'users', 'must_change_password', 'BOOLEAN DEFAULT FALSE');
  await ensureColumn(db, 'users', 'last_login_at', 'TIMESTAMP NULL');

  await db.query(`
    CREATE TABLE IF NOT EXISTS fests (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      organization_id BIGINT NOT NULL,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL,
      description TEXT,
      start_date VARCHAR(100),
      end_date VARCHAR(100),
      venue VARCHAR(255),
      banner LONGTEXT NULL,
      status VARCHAR(50) DEFAULT 'upcoming',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await ensureColumn(db, 'fests', 'banner', 'LONGTEXT NULL');
  await db.query(`ALTER TABLE fests MODIFY COLUMN status VARCHAR(50) DEFAULT 'upcoming'`);

  await db.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      slug VARCHAR(100) NOT NULL UNIQUE,
      color VARCHAR(120)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS events (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      organization_id BIGINT NOT NULL,
      fest_id BIGINT NULL,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      category_slug VARCHAR(100) NOT NULL,
      description TEXT,
      event_type ENUM('free', 'paid') DEFAULT 'free',
      ticket_price DECIMAL(10,2) DEFAULT 0.00,
      participation_type ENUM('individual', 'team') DEFAULT 'individual',
      max_team_size INT DEFAULT 1,
      event_date VARCHAR(100) NOT NULL,
      start_time VARCHAR(50) DEFAULT '09:00 AM',
      end_time VARCHAR(50) DEFAULT '05:00 PM',
      venue VARCHAR(255) NOT NULL,
      max_participants INT DEFAULT 200,
      current_participants INT DEFAULT 0,
      rules TEXT,
      contact_email VARCHAR(255),
      contact_phone VARCHAR(50),
      status VARCHAR(50) DEFAULT 'registration_open',
      visibility VARCHAR(30) DEFAULT 'public',
      is_featured BOOLEAN DEFAULT FALSE,
      banner VARCHAR(500),
      assigned_coordinator VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await ensureColumn(db, 'events', 'fest_id', 'BIGINT NULL');
  await ensureColumn(db, 'events', 'visibility', "VARCHAR(30) DEFAULT 'public'");
  await ensureColumn(db, 'events', 'assigned_coordinator', 'VARCHAR(255) NULL');

  await db.query(`
    CREATE TABLE IF NOT EXISTS coordinator_assignments (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      organization_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      fest_id BIGINT NULL,
      event_id BIGINT NULL,
      assigned_role VARCHAR(100) DEFAULT 'Event Coordinator',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      booking_reference VARCHAR(100) NOT NULL UNIQUE,
      event_id BIGINT NOT NULL,
      event_name VARCHAR(255) NOT NULL,
      attendee_name VARCHAR(255) NOT NULL,
      attendee_email VARCHAR(255) NOT NULL,
      attendee_phone VARCHAR(50),
      institution VARCHAR(255),
      ticket_type VARCHAR(255),
      amount DECIMAL(10,2) DEFAULT 0.00,
      payment_status VARCHAR(50) DEFAULT 'free',
      transaction_ref VARCHAR(120),
      booking_status VARCHAR(50) DEFAULT 'confirmed',
      qr_token VARCHAR(255) NOT NULL UNIQUE,
      team_name VARCHAR(255),
      checked_in BOOLEAN DEFAULT FALSE,
      checked_in_at VARCHAR(100),
      created_at_label VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS certificate_requests (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      event_id BIGINT NOT NULL,
      event_name VARCHAR(255) NOT NULL,
      organization_id BIGINT NOT NULL,
      submitted_by_coordinator VARCHAR(255) NOT NULL,
      submitted_at_label VARCHAR(100),
      template_name VARCHAR(255),
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      notes TEXT,
      rejection_reason TEXT,
      recipients_json JSON NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS certificates (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      certificate_number VARCHAR(120) NOT NULL UNIQUE,
      event_id BIGINT NOT NULL,
      event_name VARCHAR(255) NOT NULL,
      fest_name VARCHAR(255) NULL,
      organization_name VARCHAR(255) NOT NULL,
      org_logo VARCHAR(500) NULL,
      recipient_name VARCHAR(255) NOT NULL,
      recipient_email VARCHAR(255) NOT NULL,
      achievement VARCHAR(255) NOT NULL,
      certificate_type VARCHAR(100) DEFAULT 'Achievement',
      rank_position INT DEFAULT 1,
      issue_date VARCHAR(100),
      event_date VARCHAR(100),
      signatory_name VARCHAR(255),
      signatory_title VARCHAR(255),
      second_signatory_name VARCHAR(255),
      second_signatory_title VARCHAR(255),
      template_json JSON NULL,
      status ENUM('draft', 'generated', 'issued', 'sent', 'revoked') DEFAULT 'issued',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await ensureColumn(db, 'certificates', 'fest_name', 'VARCHAR(255) NULL');
  await ensureColumn(db, 'certificates', 'org_logo', 'LONGTEXT NULL');
  await ensureColumn(db, 'certificates', 'certificate_type', "VARCHAR(100) DEFAULT 'Achievement'");
  await ensureColumn(db, 'certificates', 'event_date', 'VARCHAR(100) NULL');
  await ensureColumn(db, 'certificates', 'template_json', 'JSON NULL');
  await db.query(`ALTER TABLE certificates MODIFY COLUMN status ENUM('draft', 'generated', 'issued', 'sent', 'revoked') DEFAULT 'issued'`);
  await db.query(`ALTER TABLE organizations MODIFY COLUMN logo LONGTEXT NULL`);
  await db.query(`ALTER TABLE events MODIFY COLUMN banner LONGTEXT NULL`);
  await db.query(`ALTER TABLE certificates MODIFY COLUMN org_logo LONGTEXT NULL`);

  await db.query(`
    CREATE TABLE IF NOT EXISTS email_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      from_email VARCHAR(255) NOT NULL,
      to_email VARCHAR(255) NOT NULL,
      subject VARCHAR(500) NOT NULL,
      type VARCHAR(100) NOT NULL,
      attachment VARCHAR(255),
      sent_at_label VARCHAR(100),
      status VARCHAR(50) DEFAULT 'pending',
      message_id VARCHAR(255) NULL,
      error_message TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await ensureColumn(db, 'email_logs', 'message_id', 'VARCHAR(255) NULL');
  await ensureColumn(db, 'email_logs', 'error_message', 'TEXT NULL');

  await db.query(`
    CREATE TABLE IF NOT EXISTS smtp_settings (
      id INT PRIMARY KEY DEFAULT 1,
      host VARCHAR(255) DEFAULT 'smtp.gmail.com',
      port INT DEFAULT 587,
      secure BOOLEAN DEFAULT FALSE,
      username VARCHAR(255) DEFAULT 'anunaybrini301@gmail.com',
      password VARCHAR(255) NULL,
      from_email VARCHAR(255) DEFAULT 'anunaybrini301@gmail.com',
      from_name VARCHAR(255) DEFAULT 'EVENTRA',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      token VARCHAR(128) PRIMARY KEY,
      user_id BIGINT NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      actor_user_id BIGINT NULL,
      organization_id BIGINT NULL,
      action VARCHAR(120) NOT NULL,
      target_type VARCHAR(80),
      target_id BIGINT NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Hash any legacy plaintext passwords on existing genuine accounts in-place
  const [allUsers] = await db.query('SELECT id, password FROM users');
  for (const u of allUsers) {
    if (u.password && !u.password.startsWith('scrypt$')) {
      const hashed = hashPassword(u.password);
      await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, u.id]);
    }
  }

  // Seed Super Admin from environment variables (never hardcoded)
  const seedAdminEmail = (process.env.SUPER_ADMIN_EMAIL || '').trim();
  const seedAdminPassword = process.env.SUPER_ADMIN_PASSWORD || '';
  const seedAdminName = (process.env.SUPER_ADMIN_NAME || 'Super Administrator').trim();
  if (seedAdminEmail && seedAdminPassword) {
    const [existingAdmin] = await db.query(
      "SELECT id FROM users WHERE email = ? OR role = 'super_admin' LIMIT 1",
      [seedAdminEmail]
    );
    const hashedPass = hashPassword(seedAdminPassword);
    if (!existingAdmin.length) {
      await db.query(
        "INSERT INTO users (name, email, password, role, status, title) VALUES (?, ?, ?, 'super_admin', 'active', 'Platform Administrator')",
        [seedAdminName, seedAdminEmail, hashedPass]
      );
    } else if (process.env.SUPER_ADMIN_FORCE_SYNC === 'true') {
      await db.query(
        'UPDATE users SET email = ?, password = ?, name = ? WHERE id = ?',
        [seedAdminEmail, hashedPass, seedAdminName, existingAdmin[0].id]
      );
    }
  }

  // Ensure categories exist if empty
  const [catRows] = await db.query('SELECT COUNT(*) AS cnt FROM categories');
  if (catRows[0].cnt === 0) {
    await db.query(`
      INSERT INTO categories (name, slug, color) VALUES
      ('Technical', 'technical', 'text-indigo-700 bg-indigo-50 border-indigo-200'),
      ('Cultural', 'cultural', 'text-rose-700 bg-rose-50 border-rose-200'),
      ('Workshops', 'workshops', 'text-emerald-700 bg-emerald-50 border-emerald-200'),
      ('Competitions', 'competitions', 'text-amber-700 bg-amber-50 border-amber-200'),
      ('Sports', 'sports', 'text-sky-700 bg-sky-50 border-sky-200'),
      ('Seminars', 'seminars', 'text-purple-700 bg-purple-50 border-purple-200')
    `);
  }

  // Sync legacy assigned_coordinator strings into coordinator_assignments if empty
  const [assignCount] = await db.query('SELECT COUNT(*) AS cnt FROM coordinator_assignments');
  if (assignCount[0].cnt === 0) {
    const [evRows] = await db.query('SELECT id, organization_id, assigned_coordinator FROM events WHERE assigned_coordinator IS NOT NULL');
    const [coordUsers] = await db.query("SELECT id, name, organization_id, role FROM users WHERE role IN ('coordinator', 'fest_coordinator')");
    for (const ev of evRows) {
      const matched = coordUsers.find((c) => c.name === ev.assigned_coordinator && c.organization_id === ev.organization_id);
      if (matched) {
        await db.query(
          'INSERT INTO coordinator_assignments (organization_id, user_id, event_id, assigned_role) VALUES (?, ?, ?, ?)',
          [ev.organization_id, matched.id, ev.id, 'Event Coordinator']
        );
      }
    }
  }
}
