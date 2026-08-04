# Software Requirements Specification (SRS) - Campus Management ERP (Single School Edition)

## 1. Goal
Transform the application into a fully production-ready School Management ERP that mirrors the operations of a real educational institution. The system operates as a Single-School environment to guarantee deep feature completeness over multi-tenant complexity.

## 2. Core Principle
**Every module must connect to other modules.** Nothing exists in isolation.

## 3. Roles & Permissions
### 3.1 Permission Matrix
| Module | School Admin | Teacher | Student | Parent |
| :--- | :--- | :--- | :--- | :--- |
| **Students** | CRUD | View Assigned | View Self | View Child |
| **Attendance** | CRUD | Mark Assigned | View Self | View Child |
| **Fees** | CRUD | View Own Payslip Only | View Own | View Child |
| **Academics** | CRUD | View | View | View |
| **Homework** | Manage All | CRUD Assigned | View & Submit | View Child |
| **Marks** | CRUD | Enter Assigned | View Self | View Child |
| **Library** | CRUD | Borrow | Borrow | View Child |
| **Inventory** | CRUD | No Access | No Access | No Access |
| **Payroll** | CRUD | View Own | No Access | No Access |
| **Discipline** | CRUD | Record | View Self | View Child |
| **Medical** | CRUD | View Assigned | View Self | View Child |

## 4. Complete Modules (28 Modules)
1. **Admission Management:** Inquiry → Application → Verification → Approval → Section Allocation → Fee Generation → ID Card.
2. **Student Management:** Profiles, Documents, Transfer history. No duplicates.
3. **Medical & Health:** Blood Group, Allergies, Vaccinations, Emergency Contacts, Medical History/Leave.
4. **Discipline:** Warnings, Suspensions, Rewards, Demerits, Parent Meetings.
5. **Teacher Management:** Profiles, Qualifications, Payroll, Leave, Allocations.
6. **Academics:** Classes, Sections, Subjects, Timetable, Conflict detection.
7. **Attendance:** Student/Staff/Teacher daily tracking, Monthly reports, Leave integration.
8. **Homework:** Teacher creates → Student submits → Teacher grades/remarks → Parent notified.
9. **Examination:** Planning, Timetable, Marks entry, Grades, Rank, Promotion, Report Cards.
10. **Fee Management:** Categories, Invoices, Discounts, Fines, Partial payments, Receipts, Defaulters.
11. **Payroll:** Salary structures, Allowances, Deductions, Payslips.
12. **Library:** Books, ISBN, Issue, Return, Fine, Reservations.
13. **Transport:** Vehicles, Drivers, Routes, Stops, Assignments, Fees.
14. **Hostel:** Buildings, Rooms, Beds, Allocations, Mess.
15. **Inventory:** Assets, Stock IN/OUT, Purchases, Vendors, Maintenance.
16. **Visitor Management:** Gate Pass, Purpose, Whom to Meet, In/Out Time, Photo ID.
17. **School Calendar:** Holidays, Exams, Sports Day, Annual Day, PTMs, Vacations (Global sync to dashboards).
18. **Communication:** Announcements, Notifications, Email/SMS hooks, Role targeting.
19. **Complaint / Grievance:** Submit Complaint → Assigned → In Progress → Resolved → Closed.
20. **Help Desk:** Internal IT tickets (Teacher → IT Support → Resolved).
21. **Document Management:** KYC, Uploads, Downloads.
22. **Reports:** Custom reports across all modules. PDF/Excel/Print support.
23. **ID Card Management:** Dynamic templates, Barcode/QR generation, Emergency contacts.
24. **Certificates:** Transfer, Bonafide, Character, Hall Ticket, Salary Slip, Experience.
25. **Alumni:** Archive Student → Maintain Records → Issue Certificates.
26. **Settings:** School Profile, Logo, Theme, Rules (Attendance, Exams, Fees).
27. **Audit Dashboard:** Today's changes, failed logins, deleted records, permission changes analytics.
28. **Backup & Restore:** Create Backup, Restore, Download, Schedule Backup.

## 5. Business Rules
- Admission Number must be strictly unique globally.
- Roll Number must be unique **within a section**.
- A student cannot be admitted twice in the same Academic Year.
- Attendance can only be marked once per day per class/student. No future attendance.
- Partial fee payments allowed. Overpayments blocked.
- Receipts are immutable after posting. Deleted receipts are Soft Deleted.

## 6. Approval Workflows
- **Teacher Leave:** `Teacher → School Admin → Approved`
- **Student Leave:** `Parent → Class Teacher → School Admin (optional) → Approved`
- **Fee Waiver/Discount:** `Accountant (if applicable) / Admin → School Admin → Approved`
- **Promotion:** `Class Teacher → Exam Committee → School Admin`

## 7. Notifications as First-Class Requirements
Workflows trigger cascading notifications:
- **Admission:** `Admission Approved → Email Parent → SMS Parent → Create System Notification → Show on Dashboard`
- **Homework:** `Teacher Assigns → Student Notified → Parent Notified`
- **Exam:** `Exam Published → Student Notified → Parent Notified`

## 8. File Management Rules
- **Maximum File Size:** 5MB per document.
- **Allowed Formats:** `.pdf`, `.jpeg`, `.png`.
- **Storage Location:** Local storage (`/uploads/`) with an abstraction layer ready for Cloud migration.

## 9. Production Readiness Requirements
- Database backup and restore capabilities (CRON jobs).
- Centralized application logging (e.g., Winston/Morgan).
- Audit log retention policy (90 days minimum).
- Health check endpoints (`/api/health`).
- Environment-based configuration (`.env` validation).
- Email and SMS provider integration points.
