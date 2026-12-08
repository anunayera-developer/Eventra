# EVENTRA
### Multi-Organization Event Management, Ticketing & Automated Certification Platform

EVENTRA is a production-grade, multi-tenant event management SaaS platform built from scratch with **PHP, Laravel 12, MySQL, Bootstrap 5.3, DomPDF, and Chart.js**. It empowers colleges, student associations, tech chapters, and independent organizations to host events, issue cryptographic QR digital passes, conduct high-throughput attendee check-ins with camera scanners, and automate verifiable PDF certificate generation and delivery.

---

## 🌟 Key Platform Features

### 1. Multi-Organization Tenant Architecture
- Independent workspaces and isolated data scopes for colleges, clubs, and student associations.
- Dedicated organization profiles with branding, logos, and faculty coordinator rosters.
- Super Admin approval gateway before newly registered organizations can publish events.

### 2. Event & Ticket Management
- Multi-tier ticketing (e.g. Early Bird, VIP, General Delegate, Student Pass) with live quotas.
- Free and paid event support with integrated **Sandbox Payment Gateways** (Card & UPI with simulated bank declines/approvals).
- Team and individual registrations with member roster capture.
- Configurable rules, venue coordinates, registration start/closing windows, and capacity progress bars.

### 3. Digital Passes & QR Verification
- Vector SVG and printable PDF passes generated upon confirmed registration.
- Cryptographic verification tokens embedded into QR codes.
- Public authenticity check endpoint (`/verify-ticket/{token}`).

### 4. Live Attendance & QR Scanner
- Real-time camera QR scanner powered by HTML5 camera APIs for on-site gate staff.
- Automatic duplicate check-in prevention with timestamp auditing.
- Fallback manual token / keyboard check-in.
- Live attendance analytics (Total Registered, Checked In, Not Attended, Attendance Percentage).

### 5. Automated Certificate Studio
- Visual certificate template builder supporting customizable titles, subtitles, dual signatures, seals, and colors.
- Dynamic placeholder engine:
  - `{{participant_name}}`
  - `{{event_name}}`
  - `{{organization_name}}`
  - `{{achievement}}`
  - `{{event_date}}`
  - `{{certificate_id}}`
- **Two-Tier Approval Workflow:** Event Coordinators submit winner batches (1st, 2nd, 3rd, awards); Organization Admins review and officially approve.
- Automated personalized landscape A4 PDF certificate generation via DomPDF.
- Automated email dispatch with PDF attachments and delivery status logging in `email_logs`.
- Public certificate verification ledger (`/verify-certificate/{number}`).

### 6. Role-Based Access Control (RBAC)
- **Super Admin:** Global telemetry, organization verification/suspension, feature toggles, user role switcher, and CSV data exports.
- **Organization Admin:** Full event lifecycle, ticket configuration, coordinator management, participant exports, and certificate approvals.
- **Event Coordinator:** Assigned event management, live camera QR scanning, manual check-ins, and winner certificate submission.
- **Participant:** Event discovery, checkout & payment, digital passes, certificate downloads, and profile settings.

---

## 🛠️ Technology Stack

- **Backend:** PHP 8.2+, Laravel 12 MVC Framework
- **Database:** MySQL 8.x
- **Frontend:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5.3, Bootstrap Icons
- **Analytics & Data Visualization:** Chart.js
- **PDF Generation:** `barryvdh/laravel-dompdf` (DomPDF)
- **QR Code Engine:** Native Vector SVG & Base64 QR Matrix Generator (`QrCodeService`)
- **QR Camera Scanning:** `html5-qrcode` Library
- **Payments:** Sandboxed Card & UPI Payment Service (`PaymentSandboxService`)
- **Mailing:** Transactional mail pipeline with database logging (`email_logs`)

---

## 🎨 Design System

- **Primary Wine Accent:** `#7C2B3F`
- **Dark Wine Accent:** `#5B1C2E`
- **Soft Background:** `#F8F8F6`
- **Card Background:** `#FFFFFF`
- **Dark Typography:** `#252A2F`
- **Muted Typography:** `#697078`
- **Subtle Borders & Shadows:** `#E8E8E4` / `0 4px 20px rgba(0,0,0,0.05)`

---

## 🚀 Local Installation & Setup

### 1. Requirements
- PHP 8.2 or higher (with `pdo_mysql`, `fileinfo`, `gd`, and `zip` extensions enabled)
- Composer 2.x
- MySQL Server (e.g. XAMPP, MariaDB, or MySQL 8.x)
- Node.js & NPM (optional, for asset bundling)

### 2. Environment Configuration
The `.env` file is pre-configured for local development. Ensure your MySQL credentials match:
```env
APP_NAME="EVENTRA"
APP_ENV=local
APP_KEY=base64:o/xs8NHwRT7XxjMwUyIZnHkpkU7XO4ieLmptmWaz+7s=
APP_DEBUG=true
APP_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=eventra_db
DB_USERNAME=root
DB_PASSWORD=root

SESSION_DRIVER=file
FILESYSTEM_DISK=public
MAIL_MAILER=log
```

### 3. Database Migration & Realistic Demo Seeder
Create the database in MySQL (if not created):
```sql
CREATE DATABASE IF NOT EXISTS eventra_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Run migrations and seed realistic demo records:
```bash
php artisan migrate --force
php artisan db:seed --force
php artisan storage:link
```

### 4. Running the Application
Start the built-in development server:
```bash
php artisan serve
```
Access the application at: **`http://localhost:8000`**

---

## 🔑 Demo Account Credentials

The login page (`/login`) includes **1-Click Autofill Buttons** for all demo roles:

| Role | Email Address | Password | Permissions & Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@eventra.com` | `admin123` | Complete platform control, organization approvals, global analytics, user role administration |
| **Org Admin** | `lead@iittech.edu` | `org123456` | Lead Organizer at IIT Tech Council, event creation, coordinator management, certificate approval |
| **Org Admin** | `president@acmbits.org` | `org123456` | Chapter President at ACM Student Chapter, workshops & paid ticketing |
| **Coordinator** | `alex.coordinator@iittech.edu` | `coord123` | Event Coordinator, live camera QR scanning, attendance sheets, winner submissions |
| **Participant** | `rahul.sharma@gmail.com` | `user123456` | Registered attendee, holds passes for HackEventra & DevOps Summit, verified certificates |
| **Participant** | `ananya.patel@gmail.com` | `user123456` | Registered attendee, holds pass for AI Workshop, verified certificates |

---

## 🔄 End-to-End Workflow Verification

1. **Organization Registration:**
   - Visit `/register-organization`, fill out the college details.
   - Status is set to `pending`.
   - Log in as Super Admin (`admin@eventra.com`) &rarr; Navigate to **Organizations** &rarr; Click **Approve**.

2. **Publishing Events:**
   - Log in as Org Admin (`lead@iittech.edu`) &rarr; **Events & Tickets** &rarr; **Create Event**.
   - Set ticket tiers, dates, venue, rules, and initial status.

3. **Public Discovery & Booking:**
   - Visit `/explore` or `/events/{slug}`.
   - Select ticket tier & quantity &rarr; **Book Pass**.
   - For paid events, use test card `4242 4242 4242 4242` or test UPI `user@okhdfcbank`.
   - Pass reference (e.g. `EVT-2026-XXXX`) and vector QR code are instantly generated.

4. **Live On-Site QR Pass Check-In:**
   - Log in as Coordinator (`alex.coordinator@iittech.edu`) &rarr; **Live QR Scanner**.
   - Point smartphone camera at pass QR code or paste verification token.
   - Immediate green confirmation banner displays attendee name. Scanning again triggers the orange duplicate check-in warning.

5. **Winner Certification & Emailing:**
   - Coordinator navigates to **Winner Certificates** &rarr; selects event &rarr; picks winners from registered attendees &rarr; submits batch.
   - Org Admin receives notification &rarr; opens **Certificate Studio** &rarr; reviews recipients &rarr; clicks **Approve & Distribute**.
   - Personalized landscape A4 PDF certificates are generated, stored, and automatically emailed with attachments.
   - Verify any certificate using its public link `/verify-certificate/{number}`.

---

## 🛡️ Security Implementation
- **CSRF Protection:** Enabled on all state-altering forms.
- **Multi-Tenant Data Isolation:** Organization queries are strictly scoped to the authenticated organization.
- **SQL Injection Prevention:** 100% prepared queries via Eloquent ORM.
- **Verified Gateways:** Paid bookings cannot be marked confirmed without verified sandbox transaction records.
- **Tamper-Evident QR:** Verification relies on secret 32-character cryptographic tokens.
