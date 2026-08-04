# Teacher Guide

The Teacher portal is specifically optimized for daily academic operations, minimizing administrative clutter so educators can focus on students.

---

## 1. Teacher Dashboard

### Overview
The first screen a teacher sees upon logging in.

### Features
* Today's Timetable.
* Quick action buttons for Marking Attendance.
* Recent Announcements.
* Pending Leave Approvals (if acting as a reviewer).

[Insert Screenshot – Teacher Dashboard]

---

## 2. Daily Attendance

### Overview
The module for recording whether students are present, absent, or on leave.

### Purpose
To maintain legal and academic records of student presence.

### Navigation Path
`Sidebar Menu > Academics > Attendance`

### Step-by-Step Instructions
1. Click **Attendance** from the sidebar.
2. Select your assigned Section and the Current Date.
3. Click **Fetch Students**.
4. The roster will appear. By default, all students are marked **Present**.
5. Click the toggle/dropdown next to absent students and change it to **Absent** or **Late**.
6. Add an optional remark if necessary.
7. Click **Submit Attendance**.

### Business Rules
* Teachers can only mark attendance for the current date or past dates (if not locked by Admin).
* Future date attendance marking is strictly prohibited by the system.

### Warnings
> [!WARNING]
> Once attendance is submitted, it immediately reflects on the Parent dashboard. Ensure accuracy before clicking Submit.

[Insert Screenshot – Attendance Module]

---

## 3. Marks Entry

### Overview
The digital gradebook for recording examination scores.

### Purpose
To securely capture marks which the system will later aggregate into Report Cards.

### Navigation Path
`Sidebar Menu > Examinations > Marks Entry`

### Step-by-Step Instructions
1. Navigate to **Marks Entry**.
2. Select the **Examination** (e.g., "Mid Term").
3. Select the **Class & Subject** you teach.
4. A grid of your students will load.
5. Enter the numeric marks obtained for each student.
6. The system will automatically calculate and display the Grade (e.g., A1, B2, Fail) based on the school's grading rules.
7. Click **Save Marks**.

### Validation Rules
* You cannot enter a mark higher than the `maxMarks` defined for the exam. The system will throw an error and highlight the invalid field.
* Decimal points are supported up to two places.

### Expected Results
Marks are saved to the database. They remain editable until the School Admin generates the final Report Cards and locks the exam.

[Insert Screenshot – Marks Entry]
