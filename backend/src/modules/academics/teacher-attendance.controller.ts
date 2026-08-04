import { Request, Response } from 'express';
import { TeacherAttendanceService } from './teacher-attendance.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';

export class TeacherAttendanceController {
  static markAttendance = catchAsync(async (req: any, res: Response) => {
    const session = await TeacherAttendanceService.markAttendance(req.body, req.user!.id);
    res.status(200).json(ApiResponse.success(session, 'Teacher attendance marked successfully'));
  });

  static getAttendance = catchAsync(async (req: any, res: Response) => {
    const { date } = req.query;
    const session = await TeacherAttendanceService.getAttendance(date as string);
    res.status(200).json(ApiResponse.success(session, 'Teacher attendance retrieved successfully'));
  });
}
