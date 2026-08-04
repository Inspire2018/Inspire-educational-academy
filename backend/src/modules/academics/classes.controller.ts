import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { ApiResponse } from '../../utils/ApiResponse';
import { ClassesService } from './classes.service';
import { prisma } from '../../config/prisma';

export const classesController = {
  list: catchAsync(async (_req: Request, res: Response) => {
    res.json(ApiResponse.success(await ClassesService.list(), 'Classes retrieved successfully'));
  }),
  academicYears: catchAsync(async (_req: Request, res: Response) => {
    const years = await prisma.academicYear.findMany({ where: { deletedAt: null }, orderBy: { startDate: 'desc' } });
    res.json(ApiResponse.success(years, 'Academic years retrieved successfully'));
  }),
  create: catchAsync(async (req: Request, res: Response) => {
    res.status(201).json(ApiResponse.success(await ClassesService.create(req.body), 'Class created successfully'));
  }),
  enroll: catchAsync(async (req: Request, res: Response) => {
    res.json(ApiResponse.success(await ClassesService.enroll(req.params.studentId as string, req.body.classId), 'Student enrolled successfully'));
  }),
  update: catchAsync(async (req: Request, res: Response) => {
    res.json(ApiResponse.success(await ClassesService.update(req.params.id as string, req.body), 'Class updated successfully'));
  }),
  delete: catchAsync(async (req: Request, res: Response) => {
    await ClassesService.delete(req.params.id as string);
    res.json(ApiResponse.success(null, 'Class deleted successfully'));
  }),
};
