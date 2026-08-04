import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class LeaveService {
  static async submitLeaveRequest(data: any, userId: string, userRole?: string) {
    if (userRole === 'PARENT') {
      throw new AppError(403, 'RBAC_001', 'Parents cannot submit leave requests. Leave applications must be submitted by the student.');
    }

    const { requesterType, startDate, endDate, type, reason } = data;

    return prisma.leaveRequest.create({
      data: {
        requesterType: requesterType || 'STUDENT',
        requesterUserId: userId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        type,
        reason
      }
    });
  }

  static async getLeaveRequests(filters: any) {
    const whereClause: any = {
      ...filters,
      requesterUser: {
        deletedAt: null
      }
    };

    return prisma.leaveRequest.findMany({
      where: whereClause,
      include: {
        requesterUser: {
          select: {
            id: true,
            email: true,
            role: true,
            username: true,
            studentProfile: {
              select: { firstName: true, lastName: true }
            },
            teacherProfile: {
              select: { firstName: true, lastName: true }
            }
          }
        },
        approvedBy: {
          select: { id: true, email: true, role: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async updateLeaveStatus(id: string, status: 'APPROVED' | 'REJECTED', approvedById: string) {
    const leave = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new AppError(404, 'NOT_FOUND_001', 'Leave request not found');

    return prisma.leaveRequest.update({
      where: { id },
      data: { status, approvedById }
    });
  }
}
