# Admission Workflow

This chapter details the exact process of enrolling a new student into the ERP.

---

## 1. New Admission Workflow

### Overview
Admitting a student is a multi-step process handled seamlessly behind the scenes.

### Process Flow

```mermaid
graph LR
    A[Enter Details] --> B[Generate Admission No]
    B --> C[Check Parent Email]
    C -->|New Email| D[Create Parent Account]
    C -->|Existing Email| E[Link to Existing Parent]
    D --> F[Create Student Account]
    E --> F
    F --> G[Enroll in Active Year]
```

### Step-by-Step Instructions
1. **Navigate to Admissions:** Go to `Users > Admissions > New Admission`.
2. **Student Demographics:** Enter the student's legal name, Date of Birth, and Gender.
3. **Parent Linking:** 
   - **Crucial Step:** Entering an email address in the Parent section dictates how the system handles the parent account. 
   - If the email does not exist in the system, a new Parent User login is created.
   - If the email *does* exist (e.g., admitting a younger sibling), the new student is securely attached to that existing parent's profile.
4. **Section Allocation:** Select the Class and Section. The student is instantly enrolled here for the active academic year.
5. **Finalize:** Click **Admit Student**. 

### Expected Results
The system provisions database records and outputs a summary screen displaying the new Admission Number and temporary passwords.

### Best Practices
* **Standardize Formats:** Always use title case for names (e.g., "John Doe", not "john doe") to ensure report cards look professional.
* **Email Verification:** Double-check parent emails. Typos will result in a parent being unable to log in and missing school notifications.

[Insert Screenshot – Student Admission]
