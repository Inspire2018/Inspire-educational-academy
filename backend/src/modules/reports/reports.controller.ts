import { Request, Response } from 'express';
import { ReportsService } from './reports.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';

export class ReportsController {
  static getStudentReportCard = catchAsync(async (req: any, res: Response) => {
    const reportData = await ReportsService.getStudentReportCard(req.params.studentId as string, req.query.academicYearId as string);
    res.status(200).json(ApiResponse.success(reportData, 'Report card data retrieved'));
  });
}
