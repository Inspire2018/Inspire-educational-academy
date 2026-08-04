# Examination Workflow

Managing exams involves creating the exam structure, capturing marks, and generating the final report.

---

## 1. Exam Creation

### Purpose
To define the parameters of an upcoming test.

### Navigation Path
`Examinations > Setup Exam`

### Step-by-Step Instructions
1. School Admin navigates to **Setup Exam**.
2. Click **Create New Exam**.
3. Name the exam (e.g., "Final Term 2026").
4. Select the associated Academic Year.
5. Click **Save**.

---

## 2. Marks Entry & Grade Calculation

### Purpose
Teachers input numeric scores, and the ERP handles the complex grading logic.

### Navigation Path
`Examinations > Marks Entry`

### Business Rules & Edge Cases
The ERP's grading engine is highly robust and validated against strict edge cases:
* **Exactly 40%:** The system accurately identifies this as a minimum Pass (Grade C2).
* **39.99%:** The system strictly grades this as a Fail (Grade F). It does not artificially round up.
* **Over-marking:** If a teacher attempts to input 101 marks for an exam out of 100, the system rejects the entry with a validation error.
* **Absent Students:** If a student was absent for the exam, leaving the field empty saves it as `null` in the database, resulting in an "AB" (Absent) grade rather than a numeric Zero.

### Expected Results
Once all subject teachers have entered marks, the School Admin can proceed to generate unified Report Cards.

[Insert Screenshot – Marks Entry]
