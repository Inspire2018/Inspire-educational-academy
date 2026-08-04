import { Request, Response } from 'express';
import { ExamService } from './exam.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class ExamController {
  static async createGradingScheme(req: Request, res: Response) {
    try {
      const scheme = await ExamService.createGradingScheme(req.body);
      res.status(201).json(ApiResponse.success(scheme, 'Grading scheme created successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getGradingSchemes(req: Request, res: Response) {
    try {
      const schemes = await ExamService.getGradingSchemes();
      res.status(200).json(ApiResponse.success(schemes, 'Grading schemes retrieved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async createExam(req: Request, res: Response) {
    try {
      const exam = await ExamService.createExam(req.body);
      res.status(201).json(ApiResponse.success(exam, 'Exam scheduled successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getExams(req: Request, res: Response) {
    try {
      const exams = await ExamService.getExams(req.query);
      res.status(200).json(ApiResponse.success(exams, 'Exams retrieved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async updateExam(req: Request, res: Response) {
    try {
      const exam = await ExamService.updateExam(req.params.id as string, req.body);
      res.status(200).json(ApiResponse.success(exam, 'Exam updated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async deleteExam(req: Request, res: Response) {
    try {
      await ExamService.deleteExam(req.params.id as string);
      res.status(200).json(ApiResponse.success(null, 'Exam deleted successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async addExamSubject(req: Request, res: Response) {
    try {
      const subject = await ExamService.addExamSubject(req.body);
      res.status(201).json(ApiResponse.success(subject, 'Subject paper added to date-sheet'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async deleteExamSubject(req: Request, res: Response) {
    try {
      await ExamService.deleteExamSubject(req.params.id as string);
      res.status(200).json(ApiResponse.success(null, 'Subject paper removed from date-sheet'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async enterMarks(req: Request, res: Response) {
    try {
      const { examSubjectId, results } = req.body;
      const currentUser = (req as any).user;
      const savedResults = await ExamService.enterMarks(examSubjectId, results, currentUser?.id, currentUser?.role);
      res.status(200).json(ApiResponse.success(savedResults, 'Marks saved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getClassMarkSheet(req: Request, res: Response) {
    try {
      const { classId, examId } = req.query as any;
      if (!classId || !examId) {
        throw new AppError(400, 'VALIDATION_001', 'Class ID and Exam ID are required');
      }
      const data = await ExamService.getClassMarkSheet(classId as string, examId as string);
      res.status(200).json(ApiResponse.success(data, 'Class mark sheet retrieved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getReportCard(req: Request, res: Response) {
    try {
      let { studentId, examId } = req.query as any;
      const currentUser = (req as any).user;

      if (!studentId && currentUser?.role === 'STUDENT') {
        const studentProfile = await prisma.studentProfile.findUnique({
          where: { userId: currentUser.id }
        });
        if (studentProfile) {
          studentId = studentProfile.id;
        }
      } else if (!studentId && currentUser?.role === 'PARENT') {
        const studentProfile = await prisma.studentProfile.findFirst({
          where: { parent: { userId: currentUser.id }, deletedAt: null },
          orderBy: { createdAt: 'asc' }
        });
        if (studentProfile) {
          studentId = studentProfile.id;
        }
      }

      if (!studentId || !examId) {
        throw new AppError(400, 'VALIDATION_001', 'Student ID and Exam ID are required');
      }

      const report = await ExamService.getReportCard(studentId as string, examId as string);
      res.status(200).json(ApiResponse.success(report, 'Report card generated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}
