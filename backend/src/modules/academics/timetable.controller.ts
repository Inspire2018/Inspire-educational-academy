import { Request, Response } from 'express';
import { TimetableService } from './timetable.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';

export class TimetableController {
  static createPeriod = catchAsync(async (req: any, res: Response) => {
    const period = await TimetableService.createPeriod(req.body);
    res.status(201).json(ApiResponse.success(period, 'Timetable period created successfully'));
  });

  static getTimetableForClass = catchAsync(async (req: any, res: Response) => {
    const timetable = await TimetableService.getTimetableForClass(req.params.classId as string);
    res.status(200).json(ApiResponse.success(timetable, 'Timetable retrieved successfully'));
  });

  static getTimetableForTeacher = catchAsync(async (req: any, res: Response) => {
    const timetable = await TimetableService.getTimetableForTeacher(req.params.teacherId as string);
    res.status(200).json(ApiResponse.success(timetable, 'Teacher timetable retrieved successfully'));
  });

  static deletePeriod = catchAsync(async (req: any, res: Response) => {
    await TimetableService.deletePeriod(req.params.id as string);
    res.status(204).send();
  });
}
