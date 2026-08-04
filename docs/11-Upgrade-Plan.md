# Enterprise School ERP Upgrade Plan (Single-School Edition)

This document outlines the architectural overhaul to transform the current project into a production-ready, enterprise-grade Single-School Management ERP.

## Goal Description
Focusing exclusively on a **Single-School** deployment ensures high quality and deep feature completeness. We will follow a strict 10-phase execution strategy based on the finalized SRS, PDD, FSD, and DDD.

> [!IMPORTANT]
> **Strict Phase Gates (Development Approach)**
> - One phase at a time.
> - Complete implementation.
> - Unit testing & Integration testing.
> - Bug fixing.
> - Acceptance review.
> - Only then proceed to the next phase.

## Proposed Changes (10-Phase Strategy)

---

### Phase 1: Requirements & Product Design
- Finalize the SRS (28 Modules, Business rules, workflows).
- Finalize the PDD (Dashboards, UI standards, KPIs).
- Finalize the FSD (Screen-by-screen functional workflows).
- Finalize the **Database Design Document (DDD)** (Tables, columns, data types, constraints, and relationships).
*(Status: Documents completed and pending Version 1.0 freeze)*

---

### Phase 2: Feature-Based Architecture & Database Foundation
- **Frontend Restructure:** Migrate generic structure to `src/features/*` (admissions, students, attendance, etc.) and `src/components/ui/*`.
- **Backend Restructure:** Migrate to `src/modules/*` (admissions, fees, payroll, etc.).
- Upgrade `schema.prisma` strictly following the DDD to support all 28 ERP modules.
- **Acceptance Criteria:**
  - Folders restructured strictly into feature modules.
  - `npm run db:push` completes flawlessly.
  - `npm run seed` succeeds.

---

### Phase 3: Authentication, RBAC & Core Standards
- Implement strictly typed API contracts and Centralized Error Handling.
- Fortify the backend authorization middleware and frontend route protection.
- Implement File Storage abstractions (Local for now, cloud-ready).
- **Acceptance Criteria:**
  - Unauthenticated access returns `401 Unauthorized`.
  - Cross-role access attempts return `403 Forbidden`.

---

### Phase 4: Role-Specific Layouts and Dashboards
- Build decoupled `AdminLayout`, `TeacherLayout`, `StudentLayout`, `ParentLayout`.
- Build the exact KPI widgets and charts defined in the PDD.
- **Acceptance Criteria:**
  - Four distinct dashboard layouts render successfully with functional mobile navigation.

---

### Phase 5: Core Academic Modules
- Complete Admission, Timetable, Daily Attendance, Homework, and Examinations.
- Complete School Calendar & Events.
- **Acceptance Criteria:**
  - Admissions complete successfully without duplicate Roll Numbers.
  - Teacher successfully creates homework, student submits it.

---

### Phase 6: Administrative Modules
- Complete Teacher Management, Fee Management, Communication, ID Card Templates, and Settings.
- Complete Medical & Health, Discipline, and Visitor Management.
- **Acceptance Criteria:**
  - Fees process partial payments correctly without overpayments.
  - Visitor Gate Passes generated successfully.
  - Discipline records impact student timelines.

---

### Phase 7: Enterprise Modules
- Build Library, Transport, Hostel, Payroll & HR, Inventory, Document Management, Alumni, Complaint/Grievance, and Help Desk.
- **Acceptance Criteria:**
  - Book borrowed and returned successfully (with fines calculated).
  - Payslip generated as PDF.
  - Student KYC documents upload/preview successfully (<5MB limit).
  - Internal IT tickets can be resolved.

---

### Phase 8: Reports, Analytics & Audit
- Develop robust reporting tools (PDF/Excel/Print support).
- Build the Audit Dashboard (Failed logins, deletions, permission changes).
- Build Backup & Restore UI.
- **Acceptance Criteria:**
  - Transfer Certificate generates a print-perfect (`@media print`) layout.
  - Audit log is fully searchable and visualized via charts.

---

### Phase 9: UI/UX Polish and Mobile Responsiveness
- Enforce Global Search (`Ctrl+K`), Loading Skeletons, Toasts, Unsaved Changes warnings.
- **Acceptance Criteria:**
  - Global Search instantly finds a student by partial name.
  - Leaving a dirty form triggers an alert.
  - All DataTables compress into responsive cards on mobile view.

---

### Phase 10: End-to-End Testing & Production Readiness
- **Final Release Checklist:**
  - [ ] All CRUD operations verified.
  - [ ] RBAC verified for every role.
  - [ ] Feature-based architectural integrity confirmed.
  - [ ] Mobile responsiveness verified on all core screens.
  - [ ] No TypeScript compilation errors (`tsc --noEmit`).
  - [ ] No Prisma schema issues.
  - [ ] No unhandled promise rejections or console errors.
  - [ ] Performance acceptable with realistic data volumes (Pagination active).
  - [ ] Database backup scripts verified.
  - [ ] Demo accounts provisioned and tested.
