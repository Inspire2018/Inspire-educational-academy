import { Request, Response, NextFunction } from 'express';
import { HomeworkService } from './homework.service';
import { ApiResponse } from '../../utils/ApiResponse';

export class HomeworkController {
  static async createHomework(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.id;
      const homework = await HomeworkService.createHomework(req.body, userId);
      res.status(201).json(ApiResponse.success(homework, 'Homework posted successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async getHomework(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const filters = req.query;
      const homeworkList = await HomeworkService.getHomework(filters, user);
      res.status(200).json(ApiResponse.success(homeworkList, 'Homework retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async updateHomework(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const id = req.params.id as string;
      const updated = await HomeworkService.updateHomework(id, req.body, user);
      res.status(200).json(ApiResponse.success(updated, 'Homework updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteHomework(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const id = req.params.id as string;
      const result = await HomeworkService.deleteHomework(id, user);
      res.status(200).json(ApiResponse.success(result, 'Homework deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}
