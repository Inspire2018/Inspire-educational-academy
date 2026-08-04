import { Request, Response } from 'express';
import { TeacherService } from './teacher.service';
import { ApiResponse } from '../../utils/ApiResponse';

const teacherService = new TeacherService();

export class TeacherController {
  static async getTeachers(req: Request, res: Response) {
    try {
      const filters = req.query;
      const teachers = await teacherService.getTeachers(filters);
      res.status(200).json(ApiResponse.success(teachers, 'Teachers retrieved successfully'));
    } catch (error: any) {
      res.status(500).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getTeacherById(req: Request, res: Response) {
    try {
      const teacher = await teacherService.getTeacherById(req.params.id as string);
      if (!teacher) {
        return res.status(404).json(ApiResponse.error('NOT_FOUND', 'Teacher not found'));
      }
      res.status(200).json(ApiResponse.success(teacher, 'Teacher retrieved successfully'));
    } catch (error: any) {
      res.status(500).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async createTeacher(req: Request, res: Response) {
    try {
      const teacher = await teacherService.createTeacher(req.body);
      res.status(201).json(ApiResponse.success(teacher, 'Teacher created successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async updateTeacher(req: Request, res: Response) {
    try {
      const teacher = await teacherService.updateTeacher(req.params.id as string, req.body);
      res.status(200).json(ApiResponse.success(teacher, 'Teacher updated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async deleteTeacher(req: Request, res: Response) {
    try {
      await teacherService.deleteTeacher(req.params.id as string);
      res.status(200).json(ApiResponse.success(null, 'Teacher deleted successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async toggleStatus(req: Request, res: Response) {
    try {
      const result = await teacherService.toggleTeacherStatus(req.params.id as string);
      res.status(200).json(ApiResponse.success(result, 'Teacher status toggled successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async resetPassword(req: Request, res: Response) {
    try {
      const customPassword = req.body?.customPassword || req.body?.password;
      const result = await teacherService.resetTeacherPassword(req.params.id as string, customPassword);
      res.status(200).json(ApiResponse.success(result, 'Teacher password reset successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}
