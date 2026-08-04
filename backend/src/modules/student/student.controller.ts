import { Request, Response } from 'express';
import { StudentService } from './student.service';
import { ApiResponse } from '../../utils/ApiResponse';

export class StudentController {
  static async createStudent(req: Request, res: Response) {
    try {
      const student = await StudentService.createStudent(req.body);
      res.status(201).json(ApiResponse.success(student, 'Student created successfully'));
    } catch (error: any) {
      res.status(500).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getStudents(req: Request, res: Response) {
    try {
      const filters = req.query;
      const students = await StudentService.getStudents(filters, (req as any).user);
      res.status(200).json(ApiResponse.success(students, 'Students retrieved successfully'));
    } catch (error: any) {
      res.status(error.statusCode || 500).json(ApiResponse.error(error.code || 'ERROR', error.message));
    }
  }

  static async getStudentById(req: Request, res: Response) {
    try {
      const student = await StudentService.getStudentById(req.params.id as string, (req as any).user);
      res.status(200).json(ApiResponse.success(student, 'Student retrieved successfully'));
    } catch (error: any) {
      res.status(error.statusCode || 404).json(ApiResponse.error(error.code || 'NOT_FOUND', error.message));
    }
  }

  static async updateStudent(req: Request, res: Response) {
    try {
      const student = await StudentService.updateStudent(req.params.id as string, req.body);
      res.status(200).json(ApiResponse.success(student, 'Student updated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async softDeleteStudent(req: Request, res: Response) {
    try {
      await StudentService.softDeleteStudent(req.params.id as string);
      res.status(200).json(ApiResponse.success(null, 'Student deleted successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async toggleStatus(req: Request, res: Response) {
    try {
      const result = await StudentService.toggleStatus(req.params.id as string);
      res.status(200).json(ApiResponse.success(result, 'Student status toggled successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async resetPassword(req: Request, res: Response) {
    try {
      const customPassword = req.body?.customPassword || req.body?.password;
      const target = req.body?.target || 'student';
      const result = await StudentService.resetPassword(req.params.id as string, customPassword, target);
      res.status(200).json(ApiResponse.success(result, 'Credentials reset successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async promoteStudents(req: Request, res: Response) {
    try {
      const result = await StudentService.promoteStudents(req.body);
      res.status(200).json(ApiResponse.success(result, 'Year-end promotion executed successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}
