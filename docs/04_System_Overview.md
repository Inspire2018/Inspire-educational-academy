# System Overview

The Campus Management System ERP operates on a highly structured relational hierarchy. Understanding this flow is essential for administrators configuring the system for the first time.

## Core Architectural Workflow

The ERP is designed around a strict top-down data structure to ensure data integrity and logical reporting.

```mermaid
graph TD
    A[School Configuration] --> B[Academic Year]
    B --> C[Classes]
    C --> D[Sections]
    D --> E[Subjects]
    D --> F[Students]
    F --> G[Parents]
    A --> H[Teachers]
    H --> E
    F --> I[Attendance]
    F --> J[Fees]
    B --> K[Examinations]
    K --> L[Marks]
    I --> M[Report Cards]
    L --> M
    M --> N[Analytical Reports]
    J --> N
```

### 1. The School Entity
At the top level is the **School**. All branding, contact information, global settings, and theme configurations belong to the School. 

### 2. Academic Year
Every piece of transactional data (Attendance, Marks, Fees) must belong to an active **Academic Year**. This ensures historical data from past years remains isolated and protected when a new year begins.

### 3. Classes and Sections
The structural division of the school. A **Class** (e.g., Grade 10) can contain multiple **Sections** (e.g., 10-A, 10-B). Students are always enrolled directly into a specific Section.

### 4. Users (Students, Teachers, Parents)
- **Students** are enrolled into Sections.
- **Parents** are linked to Students (a parent can be linked to multiple children).
- **Teachers** are allocated to Sections as Class Teachers, and assigned to specific Subjects.

### 5. Academic Transactions
Throughout the year, the system tracks:
- Daily **Attendance** (marked by Class Teachers).
- **Examinations** and subsequent **Marks Entry** (graded by Subject Teachers).
- **Fee Collection** (processed by Admins or automated gateways).

### 6. Outputs and Reporting
All transactional data converges into centralized outputs such as **Report Cards**, **Fee Receipts**, and comprehensive administrative **Reports**.
