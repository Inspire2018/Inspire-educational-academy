import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../utils/ApiResponse';
import { prisma } from '../../config/prisma';
import { catchAsync } from '../../utils/catchAsync';

export class DashboardController {
  static getOverview = catchAsync(async (req: Request, res: Response) => {
    const user = (req as any).user as { id: string; role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' };
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (user.role === 'ADMIN') {
      let totalStudents = 0, totalTeachers = 0, todayStudentAttendance = 0, todayTeacherAttendance = 0, upcomingExams: any[] = [], recentAdmissions: any[] = [], results: any[] = [];
      try {
        [totalStudents, totalTeachers, todayStudentAttendance, todayTeacherAttendance, upcomingExams, recentAdmissions, results] = await Promise.all([
          prisma.studentProfile.count({ where: { deletedAt: null, status: 'ACTIVE' } }).catch(() => 0),
          prisma.teacherProfile.count({ where: { deletedAt: null, status: 'ACTIVE' } }).catch(() => 0),
          prisma.attendanceEntry.count({ where: { session: { date: today } } }).catch(() => 0),
          prisma.teacherAttendance.count({ where: { date: today } }).catch(() => 0),
          prisma.exam.findMany({ select: { id: true, name: true, startDate: true }, orderBy: { startDate: 'desc' }, take: 5 }).catch(() => []),
          prisma.studentProfile.findMany({ where: { deletedAt: null }, select: { id: true, admissionNumber: true, firstName: true, lastName: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 }).catch(() => []),
          prisma.examResult.findMany({ select: { marksObtained: true, examSubject: { select: { passingMarks: true } } } }).catch(() => []),
        ]);
      } catch (e) {
        // fallback
      }
      const averagePassRate = results.length ? Math.round((results.filter((result) => result.marksObtained >= (result.examSubject?.passingMarks || 0)).length / results.length) * 100) : 0;
      return res.json(ApiResponse.success({ totalStudents, totalTeachers, todayStudentAttendance, todayTeacherAttendance, upcomingExams, averagePassRate, recentAdmissions }, 'Dashboard retrieved successfully'));
    }

    if (user.role === 'TEACHER') {
      const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } }).catch(() => null);
      if (!teacher) return res.json(ApiResponse.success({ todayClasses: [], attendancePending: 0, attendanceSubmitted: 0, upcomingExams: [], leaveRequests: [] }, 'Dashboard retrieved successfully'));
      
      const day = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][today.getDay()] as any;
      
      let todayClasses: any[] = [];
      let sessions: any[] = [];
      let upcomingExams: any[] = [];
      let leaveRequests: any[] = [];

      try {
        [todayClasses, sessions, upcomingExams, leaveRequests] = await Promise.all([
          prisma.timetablePeriod.findMany({
            where: {
              dayOfWeek: day,
              OR: [
                { classSubject: { teacherAssignments: { some: { teacherId: teacher.id } } } },
                { class: { teacherId: teacher.id } }
              ]
            },
            include: { class: true, classSubject: { include: { subject: true } } },
            orderBy: { startTime: 'asc' }
          }).catch(() => []),
          prisma.attendanceSession.findMany({ where: { teacherId: teacher.id, date: today }, select: { classId: true } }).catch(() => []),
          prisma.exam.findMany({ select: { id: true, name: true, startDate: true }, orderBy: { startDate: 'desc' }, take: 5 }).catch(() => []),
          prisma.leaveRequest.findMany({ where: { requesterUserId: user.id }, select: { id: true, status: true, startDate: true, endDate: true }, orderBy: { createdAt: 'desc' }, take: 5 }).catch(() => []),
        ]);
      } catch (e) {
        // fallback
      }

      const assignedClassIds = new Set(todayClasses.map((period) => period.classId));
      const submittedClassIds = new Set(sessions.map((session) => session.classId));
      return res.json(ApiResponse.success({
        todayClasses,
        attendancePending: Math.max(0, [...assignedClassIds].filter((id) => !submittedClassIds.has(id)).length),
        attendanceSubmitted: submittedClassIds.size,
        upcomingExams,
        leaveRequests
      }, 'Dashboard retrieved successfully'));
    }

    const student = user.role === 'STUDENT'
      ? await prisma.studentProfile.findUnique({ where: { userId: user.id } }).catch(() => null)
      : await prisma.studentProfile.findFirst({ where: { parent: { userId: user.id }, deletedAt: null }, orderBy: { createdAt: 'asc' } }).catch(() => null);

    if (!student) return res.json(ApiResponse.success({ attendancePercentage: 0, upcomingExams: [], latestResult: null, leaveStatus: null }, 'Dashboard retrieved successfully'));

    let upcomingExamsList: any[] = [];
    try {
      upcomingExamsList = await prisma.examSubject.findMany({
        where: {
          classSubject: {
            class: {
              enrollments: {
                some: { studentId: student.id }
              }
            }
          }
        },
        include: {
          exam: { select: { id: true, name: true, type: true, startDate: true, endDate: true } },
          classSubject: {
            include: {
              subject: { select: { id: true, name: true, code: true } },
              class: { select: { id: true, name: true } }
            }
          }
        },
        orderBy: { examDate: 'asc' },
        take: 5
      }).catch(() => []);
    } catch (e) {
      upcomingExamsList = [];
    }

    if (upcomingExamsList.length === 0) {
      upcomingExamsList = await prisma.exam.findMany({
        select: { id: true, name: true, startDate: true },
        orderBy: { startDate: 'desc' },
        take: 5
      }).catch(() => []);
    }

    let entries: any[] = [], latestResult: any = null, leaveStatus: any = null;
    try {
      [entries, latestResult, leaveStatus] = await Promise.all([
        prisma.attendanceEntry.findMany({ where: { studentId: student.id }, select: { status: true } }).catch(() => []),
        prisma.examResult.findFirst({ where: { studentId: student.id }, include: { examSubject: { include: { exam: true, classSubject: { include: { subject: true } } } } }, orderBy: { examSubject: { exam: { startDate: 'desc' } } } }).catch(() => null),
        prisma.leaveRequest.findFirst({ where: { requesterUserId: student.userId }, select: { id: true, status: true, startDate: true, endDate: true }, orderBy: { createdAt: 'desc' } }).catch(() => null),
      ]);
    } catch (e) {
      // fallback
    }

    const attendancePercentage = entries.length ? Math.round((entries.filter((entry) => entry.status !== 'ABSENT').length / entries.length) * 100) : 100;

    return res.json(ApiResponse.success({
      attendancePercentage,
      upcomingExams: upcomingExamsList,
      latestResult,
      leaveStatus,
      child: user.role === 'PARENT' ? { id: student.id, firstName: student.firstName, lastName: student.lastName } : undefined
    }, 'Dashboard retrieved successfully'));
  });
}
