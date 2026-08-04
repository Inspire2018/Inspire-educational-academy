# Audit Logs

Security and accountability are paramount in the ERP. The Audit Logs module tracks every critical action taken by users.

---

## 1. Audit Log Viewer

### Overview
A restricted module that acts as the "black box" of the ERP, recording Who did What and When.

### Purpose
To investigate unauthorized changes, accidental data deletions, or suspicious activity.

### Navigation Path
`Settings > Audit Logs` *(Super Admin Only)*

### Features
The system automatically logs:
* User Logins and Logouts.
* Failed Login attempts.
* Fee payments and deletions.
* Attendance overrides.
* Mark modifications made *after* initial saving.
* Student Promotions.

### Step-by-Step Instructions
1. Navigate to **Audit Logs**.
2. The log displays chronologically (newest first).
3. Use the filters to search by **User**, **Module**, or **Action Type** (CREATE, UPDATE, DELETE).
4. Click on an individual log entry to view the exact payload (the "before" and "after" state of the data).

### Business Rules
* **Immutability:** Audit Logs cannot be edited or deleted by any user, including the Super Admin.
* **Retention:** Logs are kept permanently for compliance.

[Insert Screenshot – Audit Logs]
