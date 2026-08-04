import {
  LayoutDashboard, Users, UserCog, CalendarCheck, BookOpen, CreditCard, Bell,
  Settings, GraduationCap, ClipboardList, Clock, FileText, BookOpenCheck,
  Upload, Activity, Archive, Briefcase, ShieldAlert, UserCheck, BarChart3, Stethoscope, Edit3, Calendar, GraduationCap as PromotionIcon
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: any;
  permission?: string;
  role?: string[];
  title?: string;
  breadcrumb?: string;
  showInNavigation?: boolean;
  feature?: string;
  layout?: 'dashboard' | 'full';
}

export interface NavGroup {
  groupName: string;
  items: NavItem[];
}

const ALL_ROLES = ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'];
const ADMIN_TEACHER = ['ADMIN', 'TEACHER'];
const ADMIN_ONLY = ['ADMIN'];

export const NAVIGATION_CONFIG: NavGroup[] = [
  {
    groupName: 'MAIN',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, role: ALL_ROLES },
    ]
  },
  {
    groupName: 'SETUP & CONFIGURATION',
    items: [
      { label: 'Institution Settings', path: '/settings', icon: Settings, role: ADMIN_ONLY },
      { label: 'Academic Year', path: '/academics/academic-years', icon: Calendar, role: ADMIN_ONLY },
      { label: 'Academic Calendar', path: '/academics/calendar', icon: CalendarCheck, role: ADMIN_ONLY },
      { label: 'Classes', path: '/academics/classes', icon: BookOpenCheck, role: ADMIN_ONLY },
      { label: 'Subjects', path: '/academics/subjects', icon: BookOpen, role: ADMIN_ONLY },
      { label: 'Faculty Directory', path: '/teachers', icon: UserCog, role: ADMIN_ONLY },
      { label: 'Teacher Assignment', path: '/academics/teacher-assignment', icon: UserCheck, role: ADMIN_ONLY },
    ]
  },
  {
    groupName: 'ACADEMIC OPERATIONS',
    items: [
      { label: 'Class Timetable', path: '/academics/timetable', icon: Clock, role: ALL_ROLES },
      { label: 'Student Directory', path: '/students', icon: Users, role: ADMIN_TEACHER },
      { label: 'Student Attendance', path: '/academics/attendance', icon: CalendarCheck, role: ALL_ROLES },
      { label: 'Teacher Attendance', path: '/academics/teacher-attendance', icon: UserCheck, role: ADMIN_ONLY },
      { label: 'Homework & Assignments', path: '/academics/homework', icon: BookOpen, role: ALL_ROLES },
      { label: 'Examinations', path: '/academics/exams', icon: GraduationCap, role: ALL_ROLES },
      { label: 'Marks Entry', path: '/academics/marks-entry', icon: Edit3, role: ALL_ROLES },
      { label: 'Report Cards', path: '/academics/report-card', icon: FileText, role: ALL_ROLES },
      { label: 'Leave Requests', path: '/academics/leave', icon: ClipboardList, role: ALL_ROLES },
      { label: 'Student Promotion', path: '/students', icon: PromotionIcon, role: ADMIN_ONLY },
    ]
  },
  {
    groupName: 'SYSTEM MANAGEMENT',
    items: [
      { label: 'Administrators', path: '/admins', icon: ShieldAlert, role: ADMIN_ONLY },
    ]
  }
];
