import { Permissions as P, PermissionType } from './permissions';

export type AppRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export const Roles = {
  ADMIN: 'ADMIN' as const,
  TEACHER: 'TEACHER' as const,
  STUDENT: 'STUDENT' as const,
  PARENT: 'PARENT' as const,
};

export const RolePermissions: Record<AppRole, PermissionType[]> = {
  [Roles.ADMIN]: Object.values(P),  // Admin gets everything
  [Roles.TEACHER]: [
    P.STUDENT_VIEW,
    P.TEACHER_VIEW,
    P.CLASS_VIEW,
    P.SUBJECT_VIEW,
    P.ATTENDANCE_VIEW, P.ATTENDANCE_MARK, P.ATTENDANCE_UPDATE,
    P.TEACHER_ATTENDANCE_VIEW,
    P.LEAVE_VIEW, P.LEAVE_CREATE,
    P.EXAM_VIEW, P.EXAM_MANAGE,
    P.REPORT_CARD_VIEW,
    P.TIMETABLE_VIEW,
    P.NOTIFICATION_VIEW,
    P.SETTINGS_VIEW,
  ],
  [Roles.STUDENT]: [
    P.STUDENT_VIEW,
    P.CLASS_VIEW,
    P.SUBJECT_VIEW,
    P.ATTENDANCE_VIEW,
    P.LEAVE_VIEW, P.LEAVE_CREATE,
    P.EXAM_VIEW,
    P.REPORT_CARD_VIEW,
    P.TIMETABLE_VIEW,
    P.NOTIFICATION_VIEW,
    P.SETTINGS_VIEW,
  ],
  [Roles.PARENT]: [
    P.STUDENT_VIEW,
    P.CLASS_VIEW,
    P.ATTENDANCE_VIEW,
    P.LEAVE_VIEW, P.LEAVE_CREATE,
    P.EXAM_VIEW,
    P.REPORT_CARD_VIEW,
    P.TIMETABLE_VIEW,
    P.NOTIFICATION_VIEW,
    P.SETTINGS_VIEW,
  ],
};

export const hasPermission = (role: AppRole, permission: PermissionType): boolean => {
  const permissions = RolePermissions[role];
  if (!permissions) return false;
  return permissions.includes(permission);
};
