# Promotion Workflow

Academic promotion is one of the most critical and sensitive operations in the ERP. 

---

## 1. Promotion Rules & Logic

### Overview
Promotion in this ERP is **not automatic**. It requires explicit authorization by a School Admin or Principal to prevent accidental data shifts.

### Purpose
To safely transition students from one academic year to the next while archiving their historical enrollment data.

### Process Flow

```mermaid
graph TD
    A[Select Current Academic Year] --> B[View Promotion Candidates]
    B --> C[System Suggests PROMOTED/DETAINED based on Marks]
    C --> D[Admin Reviews Suggestions]
    D --> E[Admin Assigns Target Section & New Roll Number]
    E --> F[Execute Promotion]
    F --> G[Old Enrollment marked PROMOTED/DETAINED]
    F --> H[New Enrollment created for Next Year]
```

### Step-by-Step Instructions
1. Navigate to `Academics > Student Promotion`.
2. Select the *current* Academic Year and Section.
3. Select the *target* Academic Year (e.g., next year).
4. The system will display a list of all students, their total marks percentage, and their attendance percentage.
5. Based on your school's rules, toggle the status to **PROMOTED** or **DETAINED**.
6. For each student, select the **Next Section** they will be moving to, and manually assign their **New Roll Number**.
7. Click **Execute Promotions**.

### Business Rules & Data Integrity
* **Archiving:** The student's current enrollment record is updated to `PROMOTED` or `DETAINED`. It is never deleted, preserving historical records.
* **Detention Handling:** Even if a student is `DETAINED`, the system intelligently creates a *new* enrollment record for them in the upcoming academic year, placing them back into the appropriate section so they can retake the class.
* **Roll Numbers:** Roll numbers must be uniquely assigned by the Admin during this phase.

### Warnings
> [!WARNING]
> Do not execute promotions until all final marks and attendance for the current year are completely finalized. Reversing a promotion requires manual database intervention.

[Insert Screenshot – Promotion Page]
