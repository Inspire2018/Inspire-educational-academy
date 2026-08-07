import { Request, Response } from 'express';
import { SubjectsService } from './subjects.service';
import { ApiResponse } from '../../utils/ApiResponse';

export class SubjectsController {
  static async createSubject(req: Request, res: Response) {
    try {
      const subject = await SubjectsService.createSubject(req.body);
      res.status(201).json(ApiResponse.success(subject, 'Subject created successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getSubjects(req: Request, res: Response) {
    try {
      const subjects = await SubjectsService.getSubjects(req.query);
      res.status(200).json(ApiResponse.success(subjects, 'Subjects retrieved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async updateSubject(req: Request, res: Response) {
    try {
      const subject = await SubjectsService.updateSubject(req.params.id as string, req.body);
      res.status(200).json(ApiResponse.success(subject, 'Subject updated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async assignToClass(req: Request, res: Response) {
    try {
      const { classId, subjectId, isOptional } = req.body;
      const assignment = await SubjectsService.assignToClass(classId as string, subjectId as string, isOptional === 'true' || isOptional === true);
      res.status(201).json(ApiResponse.success(assignment, 'Subject assigned to class'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async assignTeacher(req: Request, res: Response) {
    try {
      const { classSubjectId, teacherId, role } = req.body;
      const assignment = await SubjectsService.assignTeacher(classSubjectId as string, teacherId as string, role as string);
      res.status(201).json(ApiResponse.success(assignment, 'Teacher assigned to subject'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async unmapFromClass(req: Request, res: Response) {
    try {
      await SubjectsService.unmapFromClass(req.params.classSubjectId as string);
      res.status(200).json(ApiResponse.success(null, 'Class subject unmapped successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async deleteSubject(req: Request, res: Response) {
    try {
      await SubjectsService.deleteSubject(req.params.id as string);
      res.status(200).json(ApiResponse.success(null, 'Subject deleted successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getRoster(req: Request, res: Response) {
    try {
      const roster = await SubjectsService.getRoster();
      res.status(200).json(ApiResponse.success(roster, 'Teacher roster retrieved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}
