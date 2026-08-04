export const Permissions = {
  // Student
  STUDENT_VIEW: 'student:view',
  STUDENT_CREATE: 'student:create',
  STUDENT_UPDATE: 'student:update',
  STUDENT_DELETE: 'student:delete',

  // Teacher
  TEACHER_VIEW: 'teacher:view',
  TEACHER_CREATE: 'teacher:create',
  TEACHER_UPDATE: 'teacher:update',
  TEACHER_DELETE: 'teacher:delete',

  // Admin
  ADMIN_VIEW: 'admin:view',
  ADMIN_CREATE: 'admin:create',
  ADMIN_UPDATE: 'admin:update',

  // Class
  CLASS_VIEW: 'class:view',
  CLASS_CREATE: 'class:create',
  CLASS_UPDATE: 'class:update',
  CLASS_DELETE: 'class:delete',

  // Subject
  SUBJECT_VIEW: 'subject:view',
  SUBJECT_CREATE: 'subject:create',
  SUBJECT_UPDATE: 'subject:update',

  // Attendance
  ATTENDANCE_VIEW: 'attendance:view',
  ATTENDANCE_MARK: 'attendance:mark',
  ATTENDANCE_UPDATE: 'attendance:update',

  // Teacher Attendance
  TEACHER_ATTENDANCE_VIEW: 'teacher-attendance:view',
  TEACHER_ATTENDANCE_MARK: 'teacher-attendance:mark',
  TEACHER_ATTENDANCE_UPDATE: 'teacher-attendance:update',

  // Leave
  LEAVE_VIEW: 'leave:view',
  LEAVE_CREATE: 'leave:create',
  LEAVE_APPROVE: 'leave:approve',

  // Exam
  EXAM_VIEW: 'exam:view',
  EXAM_CREATE: 'exam:create',
  EXAM_MANAGE: 'exam:manage',

  // Report Card
  REPORT_CARD_VIEW: 'report-card:view',

  // Timetable
  TIMETABLE_VIEW: 'timetable:view',
  TIMETABLE_MANAGE: 'timetable:manage',

  // Notification
  NOTIFICATION_VIEW: 'notification:view',
  NOTIFICATION_CREATE: 'notification:create',

  // Reports
  REPORTS_VIEW: 'reports:view',

  // Settings
  SETTINGS_VIEW: 'settings:view',
  SETTINGS_MANAGE: 'settings:manage',

  // System
  SYSTEM_MANAGE: 'system:manage',
} as const;

export type PermissionType = typeof Permissions[keyof typeof Permissions];
