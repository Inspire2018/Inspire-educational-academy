# Attendance Workflow

Maintaining accurate attendance records is legally and academically critical.

---

## 1. Marking Attendance

### Overview
The daily ritual of tracking student presence.

### Navigation Path
`Academics > Attendance`

### Step-by-Step Instructions
1. The Class Teacher logs in and navigates to the Attendance module.
2. The current date is selected by default.
3. The teacher clicks **Fetch Students**.
4. The system loads all students currently enrolled in that section.
5. All students default to **PRESENT**. The teacher only needs to identify and mark the absentees.
6. The teacher selects **ABSENT** or **EXCUSED** for relevant students.
7. Click **Submit Attendance**.

### Business Rules & Validation
* **Data Integrity:** The system uses a transactional delete-and-replace method. If a teacher makes a mistake and resubmits attendance for the same day, the old record is wiped and replaced, preventing duplicate database entries.
* **Status Enforcement:** The system strictly rejects any manipulated status codes from the frontend, ensuring only valid statuses (PRESENT, ABSENT, LATE, HALF_DAY, EXCUSED) are stored.

### Expected Results
Attendance percentages update in real-time on both the Student and Parent dashboards.

[Insert Screenshot – Attendance Module]
