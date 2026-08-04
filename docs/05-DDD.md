# Database Design Document (DDD) - Campus Management ERP (Single School Edition)

## 1. Global Constraints & Standards
- **Base Entity Pattern:** All primary entities include:
  - `id` (String @id @default(cuid()))
  - `createdAt` (DateTime @default(now()))
  - `updatedAt` (DateTime @updatedAt)
  - `deletedAt` (DateTime? - for Soft Deletes)
- **RBAC:** Multi-tenant roles are eliminated.
  - `Role` Enum: `SCHOOL_ADMIN`, `TEACHER`, `STUDENT`, `PARENT`.
- **Files:** No raw URLs in profiles. All files link to a central `File` entity.
- **Addresses:** No raw text addresses. All entities link to an `Address` entity.

## 2. Universal & System Tables

### 2.1 `Setting` (Configuration)
- `key` (String @id), `value` (String/JSON), `group` (String)
*(Example keys: SchoolName, LogoUrl, SmtpHost)*

### 2.2 `Feature` (Registry)
- `id`, `name`, `displayName`, `navGroup`, `isEnabled`

### 2.3 `AuditLog`
- `id`, `actorId` (FK -> User), `entity` (String), `entityId` (String), `action` (Enum), `oldValue` (JSON), `newValue` (JSON), `ipAddress`, `userAgent`.

### 2.4 `Notification`
- `id`, `title`, `message`, `type` (Enum), `recipientId` (FK -> User), `isRead` (Boolean), `actionUrl`.

### 2.5 `File`
- `id`, `name`, `mimeType`, `size` (Int), `path` (String), `uploadedById` (FK -> User).

### 2.6 `Address`
- `id`, `street1`, `street2`, `city`, `state`, `zipCode`, `country`.

## 3. Core Actors

### 3.1 `User`
*Note: `schoolId` is removed as this is a single-school system.*
- `id`, `email`, `password`, `role` (Enum), `isActive`, `lastLogin`.

### 3.2 `StudentProfile`, `TeacherProfile`, `ParentProfile`
- Standard demographics linking to `User`.
- Link to `Address` (FK -> AddressId).
- Link to `File` for photos/documents (e.g., `photoId`, `aadhaarFileId`).

## 4. Academic Architecture (AcademicYear as Root)

```text
AcademicYear
  ├─ Term
  │    └─ Exam
  │
  ├─ Class
  │    └─ Section
  │         ├─ StudentEnrollment
  │         ├─ Timetable
  │         └─ Homework
```

### 4.1 `AcademicYear`
- `id`, `name` (e.g., "2026-2027"), `startDate`, `endDate`, `isActive`.

### 4.2 `Class` & `Section`
- `Class`: `id`, `academicYearId`, `name`, `displayOrder`.
- `Section`: `id`, `classId`, `name`, `classTeacherId`.

### 4.3 `StudentEnrollment`
- `id`, `studentId`, `sectionId`, `academicYearId`, `rollNumber`.
- *Constraint:* Unique (`sectionId`, `rollNumber`), Unique (`studentId`, `academicYearId`).

## 5. Enterprise Modules (Examples)

### 5.1 `MedicalRecord`
- `studentId`, `bloodGroup`, `allergies`, `vaccinations`, `emergencyContactId`.

### 5.2 `DisciplineRecord`
- `studentId`, `date`, `type` (Warning/Merit/etc.), `description`, `actionTaken`.

### 5.3 `Visitor` & `GatePass`
- `visitorName`, `purpose`, `meetUserId`, `inTime`, `outTime`, `photoFileId`, `idProofFileId`.

## 6. Relationships
- **File linkages:** A student's birth certificate is a relation: `StudentProfile.birthCertId -> File.id`.
- **Address linkages:** A parent's address is `ParentProfile.addressId -> Address.id`.
