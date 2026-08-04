# Product Design Document (PDD) - Campus Management ERP (Single School Edition)

## 1. UI/UX Standards
The interface must feel like a premium, commercial ERP. It must reject the generic "CRUD template" look in favor of purpose-driven workflows.

- **Responsiveness:** Fully responsive across Desktop, Laptop, Tablet, and Mobile.
- **Mobile Behavior:** 
  - Forms stack vertically without horizontal scrolling.
  - Tables morph into interactive cards on mobile.
  - Sidebar collapses into a role-specific drawer menu.
- **Global Components:**
  - Global Search (`Ctrl+K`) for rapid navigation.
  - Loading skeletons instead of blank screens or full-page spinners.
  - Success, warning, and error toasts for *every* action.
  - Empty-state illustrations with clear calls to action (e.g., "Add your first student").
  - Confirmation dialogs for all destructive actions.
  - Unsaved changes warnings to prevent accidental data loss.
- **Aesthetics:** Professional typography, generous spacing, and a consistent color palette customizable via School Settings.

## 2. Role-Specific Dashboards
*(No copied dashboards. Every role gets a tailored layout packed with actionable metrics.)*

### 2.1 School Admin Dashboard
- **KPIs (Key Performance Indicators):**
  - Total Students
  - New Admissions This Month
  - Active Teachers
  - Attendance Today (%)
  - Fee Collection Today
  - Outstanding Fees
  - Upcoming Birthdays
  - Pending Leave Requests
  - Upcoming Exams
  - Library Books Issued
  - Transport Usage
  - Hostel Occupancy
- **Charts:** Revenue tracking (Bar/Line), Attendance trends (Line).
- **Quick Actions:** Admit Student, Collect Fee, Send Notice.

### 2.2 Teacher Dashboard
- **Primary Focus:** Academic Execution.
- **KPIs:** Classes Today, Pending Homework Reviews.
- **Widgets:** Today's timetable, Assigned classes, Student attendance overview.
- **Tasks:** Alerts for unentered exam marks, pending homework grading.
- **Information:** Study materials quick-links, Class announcements, Personal leave status, Payslip access, Calendar.

### 2.3 Student Dashboard
- **Primary Focus:** Personal Tracking.
- **KPIs:** Attendance % (color-coded health), Next Exam countdown, Total Pending Fees.
- **Widgets:** Today's classes, Homework assignments due.
- **Information:** Fee due status, Timetable, Exam Results snippet, Library Books currently held, Transport Details, Hostel Details, Notices, Calendar.

### 2.4 Parent Dashboard
- **Primary Focus:** Ward Monitoring.
- **Child Switcher:** Seamless context switching if multiple children are enrolled.
- **KPIs:** Child's Attendance %, Total Fee Due Amount.
- **Information:** Marks progression (Line chart), Pending Homework, Timetable, Notices, Teacher Communication, Transport Tracking.
- **Actions:** Leave Requests, Fee Payment.

## 3. Coding Standards & UI Architecture
To ensure the codebase remains maintainable and consistent:
- **Feature-based Folder Structure:** Code grouped by domain (e.g., `/features/attendance/`, `/features/fees/`) rather than by technical type.
- **Shared Reusable UI Components:** Buttons, Modals, Cards, and Tables live in `/components/ui/`.
- **Consistent API Response Format:** All APIs return `{ success, data, error, message }`.
- **Typed API Contracts:** End-to-end type safety using TypeScript and Zod schemas.
- **No Duplicated Logic:** Shared business logic resides in `/services/` or Prisma extensions.
- **Error Boundaries:** React Error Boundaries catch UI crashes gracefully without bringing down the entire app.

## 4. Quality Standards
The application is considered complete only when:
- Every role sees *only* the modules intended for that role.
- Every button, form, and workflow functions correctly.
- Changes are saved immediately and reflected in the UI (React Query cache invalidation).
- No silent failures or unexplained errors occur.
- Forms rigorously validate input *before* submission (Zod).
- Large datasets support pagination, search, sorting, and filtering.
- The software is suitable for real-world daily school operations.
