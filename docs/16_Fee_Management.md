# Fee Management

The Fee Management module acts as the financial nerve center of the ERP, handling everything from structuring fee demands to accepting partial and full payments.

---

## 1. Fee Structure & Collection

### Overview
School Administrators use this module to define what fees are owed by which students, apply discounts, and process payments.

### Navigation Path
`Finance > Fee Collection`

### Process Flow

```mermaid
graph TD
    A[Define Fee Structure e.g. Tuition] --> B[Assign to Student]
    B --> C[Parent Views Pending Dues]
    C --> D[Payment Initiated]
    D --> E[Record Payment Amount]
    E -->|Amount < Due| F[Status: PARTIAL]
    E -->|Amount = Due| G[Status: PAID]
    F --> H[Generate Receipt]
    G --> H
```

### Step-by-Step Instructions: Processing a Payment
1. Navigate to **Fee Collection**.
2. Search for the student by Name or Admission Number.
3. A list of pending fee invoices will appear.
4. Click **Pay** next to the relevant fee.
5. In the modal, enter the **Amount Paid** and the **Payment Method** (Cash, Card, Transfer).
6. Input a **Receipt Number** if manually generated, or leave blank for auto-generation.
7. Click **Confirm Payment**.

### Validation Rules & Overpayment Prevention
* **Partial Payments:** The system fully supports accepting partial payments. If the amount paid is less than the due amount, the status automatically updates to `PARTIAL`, and the remaining balance is tracked.
* **Overpayment:** The backend strictly rejects any payment entry where the `Amount Paid` exceeds the remaining `Due Amount`, preventing accounting discrepancies.

### Expected Results
The database records the transaction, updates the outstanding balance, and instantly makes a digital PDF receipt available to the Parent on their dashboard.

[Insert Screenshot – Fee Collection]
