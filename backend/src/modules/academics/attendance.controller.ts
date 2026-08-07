import { Request, Response } from 'express';
import { AttendanceService } from './attendance.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { prisma } from '../../config/prisma';

export class AttendanceController {
  static markAttendance = catchAsync(async (req: any, res: Response) => {
    const session = await AttendanceService.markAttendance(req.body, req.user!.id, req.user!.role);
    res.status(200).json(ApiResponse.success(session, 'Attendance marked successfully'));
  });

  static getAttendance = catchAsync(async (req: any, res: Response) => {
    const { classId, date } = req.query;
    if (!classId || !date) throw new AppError(400, 'VALIDATION_001', 'Class and date are required.');
    const session = await AttendanceService.getAttendance(
      classId as string,
      date as string
    );
    res.status(200).json(ApiResponse.success(session, 'Attendance retrieved successfully'));
  });

  static getMyAttendance = catchAsync(async (req: any, res: Response) => {
    let studentId = req.query.studentId as string;
    if (req.user!.role === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({ where: { userId: req.user!.id } });
      if (!student) throw new AppError(404, 'NOT_FOUND_001', 'Student profile not found');
      studentId = student.id;
    } else if (req.user!.role === 'PARENT') {
      const student = await prisma.studentProfile.findFirst({
        where: { parent: { userId: req.user!.id }, deletedAt: null },
        orderBy: { createdAt: 'asc' }
      });
      if (!student) throw new AppError(404, 'NOT_FOUND_001', 'Child student profile not found');
      studentId = student.id;
    } else if (!studentId) {
      throw new AppError(400, 'VALIDATION_001', 'studentId is required for non-student users');
    }

    const data = await AttendanceService.getStudentAttendance(studentId);
    res.status(200).json(ApiResponse.success(data, 'Student attendance retrieved successfully'));
  });

  static lockAttendance = catchAsync(async (req: any, res: Response) => {
    const { id } = req.params;
    const session = await AttendanceService.lockAttendance(id as string);
    res.status(200).json(ApiResponse.success(session, 'Attendance locked successfully'));
  });

  static getCourseSummary = catchAsync(async (req: any, res: Response) => {
    const studentId = req.query.studentId as string;
    const summary = await AttendanceService.getCourseSummary(req.user!, studentId);
    res.status(200).json(ApiResponse.success(summary, 'Course attendance summary retrieved successfully'));
  });

  static getCourseDetail = catchAsync(async (req: any, res: Response) => {
    const { studentId, classSubjectId } = req.query;
    if (!studentId || !classSubjectId) {
      throw new AppError(400, 'VALIDATION_001', 'studentId and classSubjectId are required.');
    }
    const detail = await AttendanceService.getCourseDetail(studentId as string, classSubjectId as string);
    res.status(200).json(ApiResponse.success(detail, 'Course attendance detail retrieved successfully'));
  });

  static getTodayAttendanceStatus = catchAsync(async (req: any, res: Response) => {
    const status = await AttendanceService.getTodayAttendanceStatus(req.query.date as string);
    res.status(200).json(ApiResponse.success(status, 'Today attendance status retrieved successfully'));
  });

  static getMonthlyReport = catchAsync(async (req: any, res: Response) => {
    const { month, classId } = req.query;
    const report = await AttendanceService.getMonthlyReport(month as string, classId as string);
    res.status(200).json(ApiResponse.success(report, 'Monthly attendance report retrieved successfully'));
  });

  static getOfficialReport = catchAsync(async (req: any, res: Response) => {
    const { academicYearId, classId, subjectId, startDate, endDate } = req.query;
    const report = await AttendanceService.getOfficialReport({
      academicYearId: academicYearId as string,
      classId: classId as string,
      subjectId: subjectId as string,
      startDateStr: startDate as string,
      endDateStr: endDate as string
    });
    res.status(200).json(ApiResponse.success(report, 'Official attendance report generated successfully'));
  });
}
