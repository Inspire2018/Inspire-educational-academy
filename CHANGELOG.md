# Changelog

All notable changes to the Campus Management System ERP will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-07-19

### Added
- **Core Architecture:** Complete transition from legacy PHP to a decoupled Node.js/Express backend and React 19 frontend.
- **Academics Module:** Full support for Academic Years, Classes, Sections, Subjects, and Timetables.
- **User Management:** Super Admin, School Admin, Teacher, Student, and Parent roles with robust RBAC (Role-Based Access Control).
- **Admissions Workflow:** Multi-step digital admission forms with automated profile and enrollment generation.
- **Attendance & Leaves:** Comprehensive daily attendance tracking for students and teachers, paired with an approval-based Leave Management workflow.
- **Examination & Marks:** Exam scheduling, grading, and automated Report Card generation with printing layouts.
- **Fees Management:** Dynamic fee structures, partial/full payments, discount application, and printable Fee Receipts.
- **Communication:** Announcements board and real-time Notification center for all users.
- **System Customization:** Dynamic school branding (Logo, Colors, Information) editable by Admins.
- **Exporting:** Integrated CSV and XLSX dataset exports for Students, Teachers, and Fees.
- **Audit Logs:** Secure tracking of all system modifications (POST/PUT/DELETE) with filters.
- **Infrastructure:** Complete Dockerization (Frontend/Backend/Postgres/Redis/Nginx), BullMQ background job readiness, Redis rate-limiting, and Winston structured JSON logging.
- **CI/CD:** GitHub Actions pipeline for automated linting, typechecking, and builds.

### Changed
- Replaced monolithic legacy architecture with RESTful APIs (`/api/v1/...`).
- Upgraded authentication to utilize strict JSON Web Tokens (JWT) with HTTP-only cookies.
- Replaced barcode ID cards with scannable QR Code ID Cards.
- Replaced manual promotion with automated criteria-based Student Promotion recommendations.

### Removed
- Removed all obsolete PHP scripts, `old_php_backup` retained as an archive.
- Removed university-specific logic (Semesters, Credits, Courses) to strictly align with primary/high school models.
