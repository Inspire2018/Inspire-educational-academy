# Functional Specification Document (FSD) - Campus Management ERP

## 1. Introduction
This Functional Specification Document (FSD) translates the requirements (SRS) and design (PDD) into concrete, actionable system behaviors. It defines the exact screen elements (fields, buttons) and the step-by-step logic the system executes when a user interacts with them. This guarantees no ambiguity during development.

---

## 2. Admission Management Module

### 2.1 Screen: New Admission Form
**Fields:**
- Admission Number (Text input, can auto-generate based on settings)
- Academic Year (Dropdown, defaults to active year)
- Student Name (First Name, Last Name)
- Date of Birth (Date Picker)
- Gender (Dropdown)
- Blood Group (Dropdown)
- Address (Textarea)
- Guardian Details (Father Name, Mother Name, Primary Phone, Email)
- Class & Section (Cascading Dropdowns)
- Documents (File Uploads: Photo, Birth Certificate, Aadhaar)

**Buttons:** 
`Save Draft`, `Submit Registration`, `Cancel`

**Workflow: When `Submit Registration` is clicked**
1. **Validation:** System checks required fields and file sizes (<5MB, valid formats).
2. **Business Rule Check:** System verifies the student doesn't already exist (Duplicate check via Name + DOB / Phone).
3. **Database Write (Transaction):**
   - Create `ParentProfile` (if not exists) and link `User` account.
   - Create `StudentProfile` linked to Parent.
   - Create `StudentEnrollment` for the selected Class/Section.
   - Auto-generate Sequential Roll Number within the Section.
   - Generate initial `Fee` invoice based on Class fee structure.
4. **Trigger Integrations:**
   - Write to `AuditLog`.
   - Dispatch `Email` and `SMS` to Parent with login credentials.
   - Dispatch internal `Notification` to Class Teacher.
5. **UI Update:** Show Success Toast ("Admission completed successfully") and redirect to Student Profile screen.

---

## 3. Attendance Management Module

### 3.1 Screen: Mark Daily Class Attendance
**Fields:**
- Date (Date Picker, defaults to Today. Future dates disabled).
- Class & Section (Read-only if Teacher, Dropdown if Admin).
- Data Table containing Enrolled Students:
  - Columns: Roll No, Name, Photo, Status Toggle (Present/Absent/Late/Half-Day), Remarks Input.

**Buttons:**
`Mark All Present`, `Save Attendance`

**Workflow: When `Save Attendance` is clicked**
1. **Validation:** System ensures attendance hasn't already been marked for this Section + Date combination. Checks if Date is a registered Holiday.
2. **Database Write:** Batch insert/update `AttendanceRecord` for all students.
3. **Trigger Integrations:**
   - Identify Absent students.
   - Dispatch `SMS/Push Notification` to Parents of Absent students ("Your ward [Name] is marked absent on [Date]").
   - Write to `AuditLog`.
4. **UI Update:** Show Success Toast. Lock the grid from further edits unless user has `Admin` privileges.

---

## 4. Fee Management Module

### 4.1 Screen: Collect Fee Payment
**Fields:**
- Student Search (Autocomplete by Name/Admission No)
- Fee Invoice (Dropdown of unpaid/partially paid invoices)
- Due Amount (Read-only)
- Payment Amount (Number Input, defaults to Due Amount)
- Payment Method (Dropdown: Cash, Card, Bank Transfer, UPI)
- Transaction Reference (Text input)
- Payment Date (Date Picker, defaults to Today)

**Buttons:**
`Process Payment`, `Print Receipt`

**Workflow: When `Process Payment` is clicked**
1. **Validation:** Ensure `Payment Amount` <= `Due Amount`. Overpayments throw validation error.
2. **Database Write (Transaction):**
   - Create `FeePayment` record.
   - Update `Fee` invoice `paidAmount`.
   - Update `Fee` status (Paid / Partially Paid).
3. **Trigger Integrations:**
   - Generate immutable PDF Receipt.
   - Email PDF Receipt to Parent.
   - Push Notification to Parent Dashboard.
4. **UI Update:** Update screen state, enable `Print Receipt` button, show Success Toast.

---

## 5. Homework Management Module

### 5.1 Screen: Create Homework
**Fields:**
- Subject (Dropdown, filtered by Teacher's assigned subjects)
- Title (Text input)
- Description (Rich Text Editor)
- Attachments (File Upload, max 3 files)
- Due Date (Date Picker, must be future date)

**Buttons:**
`Publish Homework`, `Save as Draft`

**Workflow: When `Publish Homework` is clicked**
1. **Validation:** Check required fields and future Due Date.
2. **Database Write:** Insert `Homework` record.
3. **Trigger Integrations:**
   - Create pending `HomeworkSubmission` placeholders for all students in the class.
   - Push Notification to Students and Parents.
4. **UI Update:** Show Success Toast, redirect to Homework List.

---

## 6. Discipline Module (New)

### 6.1 Screen: Log Behavioural Incident
**Fields:**
- Student Search (Autocomplete)
- Incident Date (Date picker)
- Incident Type (Dropdown: Warning, Notice, Suspension, Reward, Merit, Demerit)
- Description (Textarea)
- Action Taken (Text input)
- Notify Parents? (Checkbox)

**Buttons:**
`Save Incident`

**Workflow: When `Save Incident` is clicked**
1. **Validation:** Standard Zod validation.
2. **Database Write:** Insert `DisciplineRecord`.
3. **Trigger Integrations:**
   - If 'Notify Parents' is checked, generate SMS/Email and System Notification to Parent.
   - Alert Class Teacher.
4. **UI Update:** Redirect to Student Discipline History tab.

---

## 7. Global Actions

### 7.1 Action: Delete Record (Soft Delete)
**Applies to:** Any deletable entity (e.g., Fees, Students, Announcements).
**Workflow: When `Delete` icon is clicked**
1. **UI Update:** Render `ConfirmDialog` component ("Are you sure? This action is logged.").
2. **If Confirmed:**
   - Check if entity has restrict-delete relations (e.g., cannot delete an Academic Year that has students).
   - If restricted, show Error Toast.
   - If allowed, execute Soft Delete (set `deletedAt = NOW()`).
   - Write to `AuditLog` (Actor, Action, Entity ID, Timestamp).
   - Invalidate React Query cache to instantly remove from UI list.
   - Show Success Toast.
