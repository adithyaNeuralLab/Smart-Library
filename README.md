# Smart Library Management System (v3.0 — AI Digital Library Platform)

An enterprise-grade, AI-powered academic digital library platform built with **React 19**, **Tailwind CSS v4**, **Recharts**, **Express 5**, **MongoDB**, and a **standalone Windows `.exe` installer** — designed for engineering colleges and VTU university campuses.

---

## What's New in v3.0

- **AI Library Assistant Chatbot**: Natural-language assistant answering live queries on book availability, authors, categories, borrowing policies, active loans, fines, and recommendations.
- **Hybrid Recommendation Engine**: Combines **Collaborative Filtering** (cosine similarity over reader interactions), **Content-Based Filtering** (favorite/borrowed categories & authors), and popularity/rating scores with explanation reasons.
- **AI Document Summarization & Quiz Generator**: Extractive chapter/notes summarization, key concept extraction, conceptual question banks, and interactive practice quizzes from authorized PDFs/study materials.
- **Digital Library & Study Workspace**: Upload and manage authorized PDFs/e-books/research papers/VTU notes with role-based access control, download permissions, **bookmarks**, **annotations**, **reading progress tracking**, and full-text content search.
- **OCR, QR Code / Barcode & RFID Automation**:
  - OCR cover-text metadata extractor (Title, Author, ISBN, Publisher, Edition, Year).
  - Printable QR code labels per book (`GET /api/books/:id/qr`).
  - One-scan **QR / Barcode / RFID Issue & Return Station** + **RFID Shelf Stock Verification Audit** with condition & maintenance logs.
- **VTU Syllabus Discovery & Faculty Collections**: Map VTU schemes, departments, semesters, subject codes (`BCS403`, `BCS502`, `BAI501`, etc.), modules, and textbooks; extended Faculty borrowing limits & course collections.
- **Advanced Fuzzy & Semantic Search**: Typo-tolerant Levenshtein matching, semantic academic synonym expansion (`ai`, `ml`, `dbms`, `os`, `cn`, `dsa`), multi-attribute filters (`publisher`, `edition`, `year`, `language`, `branch`), autocomplete, and digital content search.
- **Priority Waitlist Reservations & Multi-Channel Notifications**: Queue positions, estimated wait times, faculty priority allocation, and automated reminders (In-App, Email, SMS, WhatsApp adapters).
- **Advanced Fine Management & Online Checkout**: Configurable grace period, holiday exclusions, max fine cap, Razorpay/Sandbox payment checkout, digital receipts, and transaction history.
- **Student Reading Analytics & Gamification**: Monthly reading goals, streaks, reward points, achievement badges, reading challenges, and department-wise leaderboards.
- **Procurement, Multi-Branch & Transfers**: Faculty/student purchase requests, vendor management, POs & expenditure tracking, multiple campus/department branches, and inter-library book transfers.
- **Library Events & Feedback/Grievance Portal**: Exhibitions, workshops, reading clubs with RSVP registration, plus issue/feedback ticketing with resolution tracking.
- **Enterprise Security, Granular RBAC & Audit Trail**:
  - Refresh-token rotation via `httpOnly` cookies + reuse detection.
  - Optional **TOTP Two-Factor Authentication (2FA)**, forgot/reset password, email verification, account lockout policies, suspicious login detection, and active device session revocation.
  - Configurable permissions across `super_admin`, `librarian`, `assistant_librarian`, `admin`, `faculty`, `student`, and `guest` roles.
  - Full administrative **Audit Trail** for every catalog, borrowing, security, and configuration change.
- **Predictive Intelligence, Reports, Backups & Config**:
  - Demand forecasting, unavailable high-demand alerts, overdue risk scoring, underutilized inventory detection, and procurement suggestions.
  - Custom date-range & department/semester reports with **CSV**, **Excel (`.xls`)**, and **Print/PDF** exports.
  - Automated & manual database backup snapshots (`backend/backups/`), restore, and live system health monitoring.
  - Admin **System Configuration** UI for loan limits, durations, fine policies, holidays, operating hours, and academic calendars.
- **PWA, Accessibility & Multilingual UI**: Installable Progressive Web App (`manifest.webmanifest` + offline `sw.js`), keyboard navigation, adjustable font sizes (`Normal`, `Large`, `Extra Large`), High-Contrast mode, Dark/Light/System theme, and **English / Kannada (`ಕನ್ನಡ`)** language switching.

---

## Project Structure

```text
SmartLibrary/
├── backend/
│   ├── config/          # Environment validation & MongoDB connection
│   ├── controllers/     # Modular REST controllers (auth, books, borrowings, ai, digital, fines, gamification, procurement, inventory, branches, syllabus, community, system, analytics)
│   ├── middleware/      # JWT auth, staff/admin RBAC, granular permissions, rate limiters, ObjectId validation, error handler
│   ├── models/          # 20 Mongoose schemas (User, Session, RolePermission, SystemConfig, Book, Branch, TransferRequest, DigitalResource, Borrowing, Review, Reservation, Notification, Transaction, Vendor, ProcurementRequest, InventoryAudit, VTUSyllabus, CourseCollection, LibraryEvent, Grievance, AuditLog, BackupRecord, ReadingChallenge)
│   ├── routes/          # Modular Express 5 routes
│   ├── seed/            # Admin, faculty, student, VTU syllabus, digital & catalog seeders
│   ├── services/        # AI assistant, AI summarizer, hybrid recommendations, fuzzy search, notifications, gamification, predictive intelligence, backups, config
│   ├── tests/           # Node.js unit & Supertest API integration suites (19 tests)
│   ├── utils/           # Input sanitization, TOTP 2FA, PDF text extractor, audit logger, overdue/fine calculator
│   ├── app.js           # Express application wiring & security headers
│   └── server.js        # Server bootstrap & scheduled reminders/backups
├── frontend/
│   ├── public/          # PWA manifest.webmanifest, service worker sw.js, icons
│   └── src/
│       ├── components/  # Reusable UI (common/, layout/, books/, admin/, ai/)
│       ├── context/     # AuthContext, ThemeContext, PreferencesContext, ToastContext
│       ├── i18n/        # English & Kannada translations
│       ├── pages/       # Auth, Student, Shared (Digital Library, VTU Syllabus, Community), and Admin pages
│       ├── services/    # Modular Axios API clients with refresh-token interceptor
│       └── tests/       # Vitest & React Testing Library specs (9 tests)
├── installer/           # Standalone Windows .exe & Setup.exe build scripts
└── SmartLibrary-Installer/  # Ready-to-distribute Windows installer folder
```

---

## Localhost Setup & Development

### Prerequisites
- **Node.js** v20+ (tested on v22.18.0)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017`

### 1. Configure Environment
```bash
cp backend/.env.example backend/.env
```

### 2. Install Dependencies & Seed Demo Data
```bash
npm --prefix backend install
npm --prefix frontend install
npm run seed
```
Seeded demo credentials:
- **Admin**: `admin@smartlibrary.com` / `Admin@1234`
- **Faculty**: `faculty@smartlibrary.com` / `Faculty@1234`
- **Student**: `student1@smartlibrary.com` / `Student@1234`

### 3. Run Locally
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend UI (http://localhost:5173)
npm run dev:frontend
```

---

## Standalone Windows `.exe` Installation

The `SmartLibrary-Installer/` folder contains the compiled Node.js 22 Single Executable Application (`SmartLibrary.exe`) and native Windows Setup wizard (`SmartLibrary-Setup.exe`):

- **Guided Windows Setup**: Double-click `SmartLibrary-Installer/SmartLibrary-Setup.exe` (or run `SmartLibrary-Setup.exe --silent`) to install to `%LocalAppData%\SmartLibrary` with Desktop & Start Menu shortcuts.
- **Portable Mode**: Run `SmartLibrary-Installer/payload/SmartLibrary.exe` directly. On first run it auto-generates `.env`, connects to local MongoDB, serves the UI + API at `http://localhost:5000`, and opens your browser.

Rebuild from source on Windows:
```bash
npm run build:installer
```

---

## Testing & Security Verification

```bash
npm --prefix backend test
npm --prefix frontend test
npm run lint
npm run build
```

---

## License

See [LICENSE](./LICENSE) for details.
