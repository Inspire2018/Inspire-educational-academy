import { Response } from 'express';
import { CalendarService } from './calendar.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { Role } from '@prisma/client';

export class CalendarController {
  static getCalendar = catchAsync(async (req: any, res: Response) => {
    const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;
    const month = req.query.month ? parseInt(req.query.month as string, 10) : undefined;

    const entries = await CalendarService.getCalendarEntries(year, month);
    res.status(200).json(ApiResponse.success(entries, 'Academic calendar entries retrieved successfully'));
  });

  static getCalendarDate = catchAsync(async (req: any, res: Response) => {
    const { date } = req.query;
    if (!date) throw new AppError(400, 'VALIDATION_001', 'Date parameter is required.');
    const entry = await CalendarService.getCalendarDate(date as string);
    res.status(200).json(ApiResponse.success(entry, 'Calendar date entry retrieved successfully'));
  });

  static upsertCalendarDate = catchAsync(async (req: any, res: Response) => {
    if (req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'RBAC_001', 'Only Administrators can configure the academic calendar.');
    }
    const updated = await CalendarService.upsertCalendarDate(req.body, req.user!.id);
    res.status(200).json(ApiResponse.success(updated, 'Calendar date entry configured successfully'));
  });

  static getAcademicYears = catchAsync(async (req: any, res: Response) => {
    const years = await CalendarService.getAcademicYears();
    res.status(200).json(ApiResponse.success(years, 'Academic years retrieved successfully'));
  });

  static createAcademicYear = catchAsync(async (req: any, res: Response) => {
    if (req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'RBAC_001', 'Only Administrators can create academic years.');
    }
    const created = await CalendarService.createAcademicYear(req.body);
    res.status(201).json(ApiResponse.success(created, 'Academic year created successfully'));
  });

  static activateAcademicYear = catchAsync(async (req: any, res: Response) => {
    if (req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'RBAC_001', 'Only Administrators can activate academic years.');
    }
    const activated = await CalendarService.activateAcademicYear(req.params.id);
    res.status(200).json(ApiResponse.success(activated, 'Academic year activated successfully'));
  });

  static updateAcademicYear = catchAsync(async (req: any, res: Response) => {
    if (req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'RBAC_001', 'Only Administrators can update academic years.');
    }
    const updated = await CalendarService.updateAcademicYear(req.params.id, req.body);
    res.status(200).json(ApiResponse.success(updated, 'Academic year updated successfully'));
  });
}
