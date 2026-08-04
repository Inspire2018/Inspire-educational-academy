# Campus Management API Documentation

Base URL: `http://localhost:5000/api`

## Authentication (`/auth`)
- `POST /login`: Authenticate and receive JWT token.
- `GET /me`: Get current user details.

## School & Settings (`/school`)
- `GET /settings`: Get public school branding settings.
- `PUT /settings`: Update school branding (Admin only).
- `GET /academic-years`: List all academic years.
- `POST /academic-years`: Create new academic year.

## People Management
### Students (`/students`)
- `GET /`: List all students.
- `POST /`: Create a student.
- `PUT /:id`: Update student details.
- `DELETE /:id`: Delete student.
- `POST /admission`: Process new student admission with enrollments.
- `GET /promotion-candidates`: Get candidates eligible for promotion.
- `POST /promote`: Promote selected students to next year/section.

### Teachers (`/teachers`)
- `GET /`: List all teachers.
- `POST /`: Create a teacher.
- `PUT /:id`: Update teacher details.

### Parents (`/parents`)
- `GET /`: List all parents.
- `POST /`: Create a parent profile.

## Academics
### Classes (`/classes`)
- `GET /`: List all classes with sections.
- `POST /`: Create a class.
- `POST /:classId/sections`: Add a section to a class.

### Subjects (`/subjects`)
- `GET /`: List all subjects.
- `POST /`: Create a subject.

### Timetable (`/timetable`)
- `GET /`: Get timetable for a section.
- `POST /`: Create timetable entry.

## Activities
### Attendance (`/attendance`)
- `GET /`: Get attendance for a section and date.
- `POST /`: Mark attendance.
- `GET /teacher`: Get teacher attendance logs.

### Leaves (`/leaves`)
- `GET /`: Get leave requests.
- `POST /`: Submit leave request.
- `PUT /:id/status`: Approve or reject leave request.

### Exams & Marks (`/exams`, `/marks`)
- `GET /exams`: List examinations.
- `GET /marks`: Get marks for a section/exam.
- `POST /marks/entry`: Bulk entry of marks.

### Fees (`/fees`)
- `GET /`: List fee records.
- `POST /`: Create fee record.
- `POST /:id/pay`: Record fee payment.

## Utilities
- `GET /search?q=query`: Global fuzzy search across all entities.
- `GET /export?module=students&format=csv`: Export module data as CSV or XLSX.
- `GET /dashboard/stats`: Get role-specific dashboard statistics.
- `GET /audit-logs`: View system audit logs (Super Admin only).
- `GET /holidays`: List school calendar holidays.
