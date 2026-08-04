import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class SubjectsService {
  static async createSubject(data: any) {
    const existing = await prisma.subject.findUnique({ where: { code: data.code } });
    if (existing) throw new AppError(400, 'BAD_REQUEST_001', 'Subject with this code already exists');
    return prisma.subject.create({ data });
  }

  static async getSubjects(filters?: any) {
    return prisma.subject.findMany({
      where: filters,
      include: {
        classSubjects: {
          include: {
            class: true
          }
        }
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  static async assignToClass(classId: string, subjectId: string, isOptional: boolean = false) {
    const existing = await prisma.classSubject.findUnique({
      where: { classId_subjectId: { classId, subjectId } }
    });
    if (existing) throw new AppError(400, 'BAD_REQUEST_001', 'Subject is already assigned to this class');

    return prisma.classSubject.create({
      data: { classId, subjectId, isOptional }
    });
  }

  static async assignTeacher(classSubjectId: string, teacherId: string, role: string = 'PRIMARY') {
    // Clear existing assignment for this classSubject + role to allow updating assigned teacher
    await prisma.subjectTeacher.deleteMany({
      where: { classSubjectId, role }
    });

    return prisma.subjectTeacher.create({
      data: { classSubjectId, teacherId, role }
    });
  }

  static async unmapFromClass(classSubjectId: string) {
    const existing = await prisma.classSubject.findUnique({ where: { id: classSubjectId } });
    if (!existing) throw new AppError(404, 'NOT_FOUND_001', 'Class-Subject mapping not found');

    return prisma.classSubject.delete({
      where: { id: classSubjectId }
    });
  }

  static async deleteSubject(id: string) {
    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'NOT_FOUND_001', 'Subject not found');
    return prisma.subject.delete({ where: { id } });
  }

  static async getRoster() {
    return prisma.classSubject.findMany({
      include: {
        class: { select: { id: true, name: true, academicYear: { select: { name: true } } } },
        subject: { select: { id: true, name: true, code: true } },
        teacherAssignments: {
          include: {
            teacher: { select: { id: true, firstName: true, lastName: true, employeeId: true, department: true } }
          }
        }
      },
      orderBy: [
        { class: { name: 'asc' } },
        { subject: { name: 'asc' } }
      ]
    });
  }
}
