# Security & Best Practices

The Campus Management System ERP employs enterprise-grade security measures to protect student and financial data.

---

## 1. System Security Features

### JWT Authentication
The system uses JSON Web Tokens (JWT) for stateless, secure session management. Tokens expire automatically after a period of inactivity, forcing a re-login to protect unattended devices.

### Role-Based Access Control (RBAC)
A strict hierarchy prevents users from accessing unauthorized modules. A Teacher cannot edit fees, and a Parent cannot view another student's attendance. The backend API strictly enforces these boundaries, meaning the data cannot be accessed even if a user tries to manipulate the browser.

### Password Security
Passwords are never stored in plain text. They are hashed using `bcrypt` encryption before being saved to the database. Administrators cannot "see" user passwords; they can only trigger a password reset.

---

## 2. Best Practices for Users

### For Administrators
* **Principle of Least Privilege:** Do not grant Super Admin access to staff who only need to collect fees. Use the School Admin role instead.
* **Immediate Revocation:** If a staff member leaves the institution, disable their account immediately rather than deleting it. Deleting a user can orphan historical records (like who marked attendance last year).

### For Teachers
* **Device Security:** Never save your ERP password on a shared school computer.
* **Log Out:** Always log out when stepping away from your desk. 

### For Parents
* **Password Strength:** Use a strong password containing letters, numbers, and symbols.
* **Shared Access:** Do not share your login credentials with your child. The student portal has its own dedicated login.
