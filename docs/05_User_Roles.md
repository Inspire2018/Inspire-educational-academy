# User Roles

The ERP implements strict Role-Based Access Control (RBAC). A user's experience and available features depend entirely on their assigned role. 

---

## 1. Super Admin
The highest level of administrative control. Often used by the School Owner or Chief IT Administrator.

* **Responsibilities:** Full system configuration, database management, staff provisioning, and global policy enforcement.
* **Permissions:** Full Create, Read, Update, Delete (CRUD) access across every module.
* **Available Modules:** All modules, including System Settings and Audit Logs.
* **Restrictions:** None.

## 2. School Admin
Used by Principals, Vice Principals, or Senior Office Staff.

* **Responsibilities:** Managing daily operations, student admissions, fee collection, and overseeing academic progress.
* **Permissions:** High-level access to operational modules.
* **Available Modules:** Admissions, Fees, Attendance overrides, Marks verification, Reports, Annoucements.
* **Restrictions:** Cannot modify core System Settings, Database configurations, or view Audit Logs.

## 3. Teacher
Used by academic staff and class instructors.

* **Responsibilities:** Delivering curriculum, evaluating students, and monitoring daily attendance.
* **Permissions:** Restricted strictly to assigned Classes, Sections, and Subjects.
* **Available Modules:** Dashboard, Attendance (for assigned sections), Marks Entry (for assigned subjects), Timetable, Leaves, Announcements.
* **Restrictions:** Cannot edit fees, enroll students, or alter system-wide settings. Cannot view data for unassigned classes.

## 4. Student
Used by enrolled pupils.

* **Responsibilities:** Monitoring personal academic performance and tracking schedules.
* **Permissions:** Read-only access to their own specific profile and data.
* **Available Modules:** Dashboard, My Attendance, My Timetable, My Report Cards, My Fees, Announcements.
* **Restrictions:** Absolutely no write access. Cannot view other students' data.

## 5. Parent
Used by guardians of enrolled students.

* **Responsibilities:** Paying fees, tracking child's attendance and academic progress, and communicating with the school.
* **Permissions:** Read-only access to their linked children's data. Can submit Leave requests on behalf of the child.
* **Available Modules:** Child Selector, Attendance, Report Cards, Fees (with payment capabilities), Leave Requests, Announcements.
* **Restrictions:** Restricted exclusively to data pertaining to their verified child/children.
