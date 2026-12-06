# Smart Library Management System (v2.0)

A full-stack, security-hardened library management platform built with **React 19**, **Tailwind CSS v4**, **Recharts**, **Express 5**, and **MongoDB**, complete with personalized recommendations, book reviews, waitlist reservations, overdue fine tracking, admin analytics, and a **standalone Windows `.exe` installer**.

---

## Key Features

### Reader / Student Portal
- **Catalog Discovery**: Full-text/safe search by title, author, or ISBN, category & minimum-rating filters, availability filter, sorting (`Newest`, `Highest Rated`, `Title A–Z`, `Most Available`), and pagination.
- **Interactive Book Details Modal**: Native accessible `<dialog>` showing full metadata, availability, wishlist toggle, direct borrow/reserve actions, and community **Reviews & 1–5 Star Ratings**.
- **My Books, Renewals & Fines**: Tabbed loan tracker (`All`, `Active`, `Overdue`, `Returned`), automatic overdue detection with daily fine calculation, one-click **+7 day renewal**, and active **Waitlist Reservations** (automatically promoted to `Ready` when a copy is returned).
- **Wishlist & Personalized Recommendations**: Bookmark books for later and get curated picks based on favorite categories, borrowing history, and top-rated fallbacks.
- **Profile & Theme Preferences**: Update profile & password; switch seamlessly between **System**, **Light**, and **Dark** themes (`color-scheme` + FOUC prevention).

### Administrator Console
- **Admin Dashboard**: Real-time KPI cards (total books, students, active loans, overdue loans, returned count, average rating) and category distribution bars.
- **Inventory Management (`Manage Books`)**: Modular table + native modal form to add, edit, or delete books (prevents deleting books with active loans).
- **Borrowings & Fine Control (`Manage Borrowings`)**: Filter by status, search by student or book, process returns on behalf of students, and clear/waive overdue fines.
- **Member Directory (`Manage Users`)**: Search members, inspect active/overdue counts, and suspend or reactivate accounts.
- **Analytics & CSV Export**: Interactive Recharts visualizations (Monthly Borrowing Trends, Catalog by Category, Most Popular Books, Most Active Readers, Category Average Ratings) + one-click CSV report export.

---

## Security & Architecture Hardening

- **NoSQL Injection & ReDoS Protection**: Strict input sanitization (`backend/utils/sanitize.js`), regex escaping on search/author filters, string type coercion, and bounded pagination.
- **Mass Assignment Protection**: Explicit field whitelists when creating/updating books and user profiles.
- **Concurrency-Safe Borrowing**: Atomic `Book.findOneAndUpdate` stock decrement with rollback + MongoDB partial unique index preventing duplicate active loans or negative stock under concurrent requests.
- **Authentication & RBAC**: `bcryptjs` (cost 12), HS256 JWT verification checking live `isActive` user status, role-based access control (`student` vs `admin`), and `validateObjectId` middleware.
- **HTTP Hardening**: `helmet` security headers, origin-restricted `cors`, `100kb` JSON body limits, `express-rate-limit` on `/api` and `/api/auth`, and safe centralized error handling.

---

## Project Structure

```text
SmartLibrary/
├── backend/
│   ├── config/          # Environment validation & MongoDB connection
│   ├── controllers/     # Modular route handlers (auth, books, borrowings, reviews, reservations, wishlist, users, analytics, recommendations)
│   ├── middleware/      # Auth, admin RBAC, rate limiters, ObjectId validation, error handler
│   ├── models/          # Mongoose schemas (User, Book, Borrowing, Review, Reservation)
│   ├── routes/          # Express route definitions
│   ├── seed/            # Admin & demo catalog seeders
│   ├── tests/           # Node.js unit & Supertest API integration tests
│   ├── utils/           # Input sanitization & overdue/fine helpers
│   ├── app.js           # Express app configuration
│   └── server.js        # Server bootstrap & scheduled overdue sync
├── frontend/
│   ├── src/
│   │   ├── components/  # Modular UI components (common/, layout/, books/, admin/)
│   │   ├── constants/   # Shared categories
│   │   ├── context/     # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/       # Auth, Student, and Admin route pages
│   │   ├── services/    # Axios API modules
│   │   ├── tests/       # Vitest & React Testing Library specs
│   │   └── utils/       # Date, currency, and error formatters
│   └── vite.config.js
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
Update `JWT_SECRET` and `MONGO_URI` in `backend/.env` as needed.

### 2. Install Dependencies & Seed Demo Data
```bash
npm --prefix backend install
npm --prefix frontend install
npm run seed
```
Demo accounts created by `npm run seed`:
- **Admin**: `admin@smartlibrary.com` / `Admin@1234`
- **Student**: `student1@smartlibrary.com` / `Student@1234`

### 3. Run Locally
Open two terminals:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend UI (http://localhost:5173)
npm run dev:frontend
```

---

## Standalone Windows `.exe` Installation

The `SmartLibrary-Installer/` folder contains a standalone distribution compiled with Node.js Single Executable Application (SEA) and a native Windows setup wizard:

- **Guided Installer**: Double-click `SmartLibrary-Installer/SmartLibrary-Setup.exe` (or run `SmartLibrary-Setup.exe --silent`) to install into `%LocalAppData%\SmartLibrary`, create Desktop & Start Menu shortcuts, and launch the app.
- **Portable Mode**: Run `SmartLibrary-Installer/payload/SmartLibrary.exe` directly. On first launch it auto-generates `.env`, connects to local MongoDB, serves the compiled React frontend + API on `http://localhost:5000`, and opens your browser automatically.

To rebuild the standalone installer from source on Windows:
```bash
npm run build:installer
```

---

## Testing & Verification

```bash
# Run backend unit + API integration tests (15 tests)
npm --prefix backend test

# Run frontend unit/component tests, ESLint, and production build
npm --prefix frontend test
npm run lint
npm run build
```

---

## License

See [LICENSE](./LICENSE) for details.
