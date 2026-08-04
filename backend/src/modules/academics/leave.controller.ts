import { Request, Response } from 'express';
import { LeaveService } from './leave.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { prisma } from '../../config/prisma';

export class LeaveController {
  static async submitLeaveRequest(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const userRole = (req as any).user.role;
      const leave = await LeaveService.submitLeaveRequest(req.body, userId, userRole);
      res.status(201).json(ApiResponse.success(leave, 'Leave request submitted successfully'));
    } catch (error: any) {
      res.status(error.statusCode || 400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async getLeaveRequests(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const filters: any = { ...req.query };

      if (user && user.role !== 'ADMIN') {
        if (user.role === 'PARENT') {
          const childStudent = await prisma.studentProfile.findFirst({
            where: { parent: { userId: user.id }, deletedAt: null },
            orderBy: { createdAt: 'asc' }
          });
          if (childStudent) {
            filters.requesterUserId = childStudent.userId;
          } else {
            filters.requesterUserId = 'non-existent-user-id';
          }
        } else {
          filters.requesterUserId = user.id;
        }
      }

      const leaves = await LeaveService.getLeaveRequests(filters);
      res.status(200).json(ApiResponse.success(leaves, 'Leave requests retrieved successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async updateLeaveStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const approvedById = (req as any).user.id;
      
      const leave = await LeaveService.updateLeaveStatus(id as string, status, approvedById);
      res.status(200).json(ApiResponse.success(leave, 'Leave status updated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}
