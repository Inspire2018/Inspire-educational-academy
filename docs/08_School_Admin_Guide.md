# School Admin Guide

The School Admin role is tailored for Principals, Vice Principals, and Office Managers who need robust operational control without the risk of altering core database or IT configurations.

---

## Differences from Super Admin

While the School Admin interface looks nearly identical to the Super Admin interface, several destructive or highly technical modules are hidden or restricted.

**Restricted Modules:**
* Audit Logs (Hidden)
* System Settings (Hidden)
* Database Backups (Hidden)

---

## 1. Student Admissions

### Overview
The starting point for adding new pupils to the institution.

### Purpose
To capture demographics, generate admission numbers, and automatically provision Student and Parent login credentials.

### Features
* Single-page admission form.
* Automatic Parent account creation.
* Automatic Admission Number generation.

### Navigation Path
`Sidebar Menu > Users > Admissions > New Admission`

### Step-by-Step Instructions
1. Navigate to **New Admission**.
2. Fill out the Student Demographics (Name, DOB, Gender).
3. Select the target Class and Section.
4. Input Parent Details (Email is critical for automated account creation).
5. Click **Admit Student**.
6. The system will display the newly generated Admission Number and temporary passwords.

### Button Descriptions
* **Admit Student:** Processes the enrollment and creates user accounts.
* **Save as Draft:** (If configured) Saves progress without committing to the database.

### Form Field Descriptions
* **Admission Date:** Defaults to today.
* **Parent Email:** If an existing email is typed, the system automatically links the new sibling to the existing parent account.

### Validation Rules
* Date of Birth must be in the past.
* Parent Email must be a valid email format.

### User Permissions
* **School Admin:** Create, Read, Update.
* **Teacher:** Read-only (for their specific sections).

### Expected Results
A new Student Profile is created, an active Enrollment record is generated for the current Academic Year, and the parent receives a welcome email.

### Common Errors
* *Email already in use for a Student:* Ensure you are not putting the parent's email in the student's email field.

### Best Practices
Print or securely email the generated temporary credentials immediately upon admission, as passwords are mathematically hashed and cannot be retrieved later in plain text.

[Insert Screenshot – Student Admission]

---

## 2. Announcements & Notifications

### Overview
A centralized broadcasting system.

### Purpose
To send alerts, notices, and updates directly to user dashboards.

### Features
* Target specific roles (e.g., "All Parents", "Class 10 Teachers").
* Rich text formatting.
* Date-bound visibility.

### Step-by-Step Instructions
1. Navigate to **Communications > Announcements**.
2. Click **New Announcement**.
3. Select the Target Audience.
4. Write the Subject and Body.
5. Click **Publish**.

### Business Rules
Announcements are visible on the recipient's dashboard immediately upon publishing and remain until the expiration date or manual deletion.

[Insert Screenshot – Announcements]
