import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { Role } from '@prisma/client';

export class HomeworkService {
  static async createHomework(data: any, userId: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { userId }
    });

    if (!teacher) {
      throw new AppError(403, 'RBAC_001', 'Only teaching staff can post homework.');
    }

    const { classId, classSubjectId, title, description, submissionDate } = data;

    return prisma.homework.create({
      data: {
        classId,
        classSubjectId: classSubjectId || null,
        teacherId: teacher.id,
        title,
        description,
        submissionDate: new Date(submissionDate),
      },
      include: {
        class: { select: { id: true, name: true } },
        classSubject: {
          include: { subject: { select: { id: true, name: true, code: true } } }
        },
        teacher: { select: { id: true, firstName: true, lastName: true } }
      }
    });
  }

  static async getHomework(filters: any = {}, user: { id: string; role: any }) {
    const where: any = { deletedAt: null };
    const roleStr = String(user?.role || '').toUpperCase();

    if (roleStr === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: user?.id },
        include: { enrollments: true }
      });
      const classId = student?.enrollments?.[0]?.classId;
      if (classId) {
        where.classId = classId;
      } else {
        return [];
      }
    } else if (roleStr === 'PARENT') {
      const parent = await prisma.parentProfile.findUnique({
        where: { userId: user?.id },
        include: { students: { include: { enrollments: true } } }
      });
      const classId = parent?.students?.[0]?.enrollments?.[0]?.classId;
      if (classId) {
        where.classId = classId;
      } else {
        return [];
      }
    } else {
      // ADMIN or TEACHER
      if (filters.classId) {
        where.classId = filters.classId;
      }
    }

    if (filters.subjectId) {
      where.classSubject = { subjectId: filters.subjectId };
    }

    if (!(prisma as any).homework) {
      return [];
    }

    return prisma.homework.findMany({
      where,
      include: {
        class: { select: { id: true, name: true } },
        classSubject: {
          include: { subject: { select: { id: true, name: true, code: true } } }
        },
        teacher: { select: { id: true, firstName: true, lastName: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async updateHomework(id: string, data: any, user: { id: string; role: any }) {
    const homework = await prisma.homework.findUnique({
      where: { id },
      include: { teacher: true }
    });

    if (!homework || homework.deletedAt) {
      throw new AppError(404, 'NOT_FOUND_001', 'Homework assignment not found.');
    }

    const roleStr = String(user?.role || '').toUpperCase();
    if (roleStr === 'TEACHER' && homework.teacher.userId !== user?.id) {
      throw new AppError(403, 'RBAC_001', 'You can only update homework assigned by you.');
    }

    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.description) updateData.description = data.description;
    if (data.classId) updateData.classId = data.classId;
    if (data.classSubjectId !== undefined) updateData.classSubjectId = data.classSubjectId || null;
    if (data.submissionDate) updateData.submissionDate = new Date(data.submissionDate);

    return prisma.homework.update({
      where: { id },
      data: updateData,
      include: {
        class: { select: { id: true, name: true } },
        classSubject: {
          include: { subject: { select: { id: true, name: true, code: true } } }
        },
        teacher: { select: { id: true, firstName: true, lastName: true } }
      }
    });
  }

  static async deleteHomework(id: string, user: { id: string; role: any }) {
    const homework = await prisma.homework.findUnique({
      where: { id },
      include: { teacher: true }
    });

    if (!homework || homework.deletedAt) {
      throw new AppError(404, 'NOT_FOUND_001', 'Homework assignment not found.');
    }

    const roleStr = String(user?.role || '').toUpperCase();
    if (roleStr === 'TEACHER' && homework.teacher.userId !== user?.id) {
      throw new AppError(403, 'RBAC_001', 'You can only delete homework assigned by you.');
    }

    await prisma.homework.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return { success: true, message: 'Homework assignment deleted successfully.' };
  }
}
