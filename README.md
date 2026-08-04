# Campus Management System (Modern ERP)

A fully-featured, production-ready School Management ERP built with a modern stack, entirely replacing traditional PHP applications.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Zustand, React Query, Lucide Icons, Framer Motion
- **Backend:** Node.js, Express.js, TypeScript, Prisma ORM, JWT Authentication
- **Database:** PostgreSQL (or SQLite for development)

## Core Features
1. **Multi-Role Authentication:** Super Admin, School Admin, Teacher, Student, Parent.
2. **Dashboard & Analytics:** Role-specific dashboards with interactive KPIs.
3. **School Branding:** Dynamic theming, logos, and printable assets based on settings.
4. **Admission Management:** Complete student enrollment workflow.
5. **Academic Structure:** Academic Years, Classes, Sections, Subjects.
6. **People Management:** Students, Teachers, Parents.
7. **Timetable & Attendance:** Schedule management and daily attendance tracking.
8. **Leave Management:** Leave requests and approvals.
9. **Examinations & Marks:** Exam scheduling, marks entry, and automated report card generation.
10. **Fee Management:** Fee collection, receipts, and outstanding tracking.
11. **Announcements & Calendar:** Notice boards and school holidays.
12. **Promotions:** Automated student promotion to next academic year.
13. **Global Search:** Search across all modules instantly.
14. **Printables & Export:** Generate ID Cards (QR Code), Report Cards, Fee Receipts. Export to CSV and Excel (XLSX).
15. **Audit Logs:** Comprehensive tracking of all system modifications.

## Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL (or SQLite)
- npm or yarn

### Installation

1. **Clone and Install Backend:**
   ```bash
   cd backend
   npm install
   # Set up .env with DATABASE_URL and JWT_SECRET
   npx prisma generate
   npx prisma db push
   npm run seed  # Generates default SUPER_ADMIN
   npm run dev
   ```

2. **Clone and Install Frontend:**
   ```bash
   cd frontend
   npm install
   # Set up .env with VITE_API_URL=http://localhost:5000
   npm run dev
   ```

### Default Credentials
- **Role:** Super Admin
- **Email:** admin@school.com
- **Password:** admin123

## Deployment
See `DEPLOYMENT.md` for production deployment instructions using PM2.

## API Documentation
See `API_DOCS.md` for comprehensive REST API endpoints and payload examples.
