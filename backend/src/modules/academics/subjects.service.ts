import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class SubjectsService {
  static async createSubject(data: any) {
    const { classIds, ...subjectData } = data;

    const existing = await prisma.subject.findUnique({ where: { code: subjectData.code } });
    if (existing) throw new AppError(400, 'BAD_REQUEST_001', 'Subject with this course code already exists');

    return prisma.$transaction(async (tx) => {
      const subject = await tx.subject.create({ data: subjectData });

      if (Array.isArray(classIds) && classIds.length > 0) {
        for (const classId of classIds) {
          await tx.classSubject.create({
            data: {
              subjectId: subject.id,
              classId
            }
          });
        }
      }

      return tx.subject.findUnique({
        where: { id: subject.id },
        include: {
          classSubjects: {
            include: {
              class: {
                include: { academicYear: true }
              }
            }
          }
        }
      });
    });
  }

  static async getSubjects(filters?: any) {
    return prisma.subject.findMany({
      where: filters,
      include: {
        classSubjects: {
          include: {
            class: {
              include: {
                academicYear: true
              }
            }
          }
        }
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  static async updateSubject(id: string, data: any) {
    const { classIds, ...subjectData } = data;

    const existing = await prisma.subject.findUnique({
      where: { id },
      include: {
        classSubjects: {
          include: {
            class: true,
            teacherAssignments: true,
            timetablePeriods: true,
            attendanceSessions: true,
            examSubjects: true
          }
        }
      }
    });

    if (!existing) throw new AppError(404, 'NOT_FOUND_001', 'Subject not found');

    if (subjectData.code && subjectData.code !== existing.code) {
      const duplicate = await prisma.subject.findUnique({ where: { code: subjectData.code } });
      if (duplicate) throw new AppError(400, 'BAD_REQUEST_001', 'Subject course code already in use');
    }

    return prisma.$transaction(async (tx) => {
      const updatedSubject = await tx.subject.update({
        where: { id },
        data: subjectData
      });

      if (Array.isArray(classIds)) {
        const currentClassIds = existing.classSubjects.map(cs => cs.classId);
        const toAdd = classIds.filter(cId => !currentClassIds.includes(cId));
        const toRemove = existing.classSubjects.filter(cs => !classIds.includes(cs.classId));

        // Validate safe removal
        for (const cs of toRemove) {
          const item: any = cs;
          const usageDetails: string[] = [];
          if (item.teacherAssignments?.length > 0) usageDetails.push('Teacher Assignment');
          if (item.timetablePeriods?.length > 0) usageDetails.push('Class Timetable');
          if (item.attendanceSessions?.length > 0) usageDetails.push('Attendance Records');
          if (item.examSubjects?.length > 0) usageDetails.push('Exams & Marks');

          if (usageDetails.length > 0) {
            const formattedList = usageDetails.map(u => `✓ ${u}`).join('\n');
            throw new AppError(
              400,
              'BAD_REQUEST_001',
              `Cannot unassign ${existing.name} from Class ${item.class?.name || 'Class'}.\n\nCurrently used in:\n${formattedList}\n\nPlease remove these dependencies before unassigning.`
            );
          }

          await tx.classSubject.delete({ where: { id: item.id } });
        }

        // Add new class mappings
        for (const cId of toAdd) {
          await tx.classSubject.create({
            data: {
              subjectId: id,
              classId: cId
            }
          });
        }
      }

      return tx.subject.findUnique({
        where: { id },
        include: {
          classSubjects: {
            include: {
              class: {
                include: { academicYear: true }
              }
            }
          }
        }
      });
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
    await prisma.subjectTeacher.deleteMany({
      where: { classSubjectId, role }
    });

    return prisma.subjectTeacher.create({
      data: { classSubjectId, teacherId, role }
    });
  }

  static async unmapFromClass(classSubjectId: string) {
    const existing = await prisma.classSubject.findUnique({
      where: { id: classSubjectId },
      include: {
        class: true,
        subject: true,
        teacherAssignments: true,
        timetablePeriods: true,
        attendanceSessions: true,
        examSubjects: true
      }
    });

    if (!existing) throw new AppError(404, 'NOT_FOUND_001', 'Class-Subject mapping not found');

    const item: any = existing;
    const usageDetails: string[] = [];
    if (item.teacherAssignments?.length > 0) usageDetails.push('Teacher Assignment');
    if (item.timetablePeriods?.length > 0) usageDetails.push('Class Timetable');
    if (item.attendanceSessions?.length > 0) usageDetails.push('Attendance Records');
    if (item.examSubjects?.length > 0) usageDetails.push('Exams & Marks');

    if (usageDetails.length > 0) {
      const formattedList = usageDetails.map(u => `✓ ${u}`).join('\n');
      throw new AppError(
        400,
        'BAD_REQUEST_001',
        `Cannot remove ${existing.subject?.name || 'Subject'} from Class ${existing.class?.name || 'Class'}.\n\nCurrently used in:\n${formattedList}\n\nPlease remove these dependencies before unassigning.`
      );
    }

    return prisma.classSubject.delete({
      where: { id: classSubjectId }
    });
  }

  static async deleteSubject(id: string) {
    const existing = await prisma.subject.findUnique({
      where: { id },
      include: {
        classSubjects: {
          include: {
            teacherAssignments: true,
            timetablePeriods: true,
            attendanceSessions: true,
            examSubjects: true
          }
        }
      }
    });

    if (!existing) throw new AppError(404, 'NOT_FOUND_001', 'Subject not found');

    const usageDetails: string[] = [];

    const classSubjectsList: any[] = existing.classSubjects || [];

    const hasTeacherAssignments = classSubjectsList.some((cs: any) => cs.teacherAssignments?.length > 0);
    if (hasTeacherAssignments) usageDetails.push('Teacher Assignment');

    const hasTimetable = classSubjectsList.some((cs: any) => cs.timetablePeriods?.length > 0);
    if (hasTimetable) usageDetails.push('Class Timetable');

    const hasAttendance = classSubjectsList.some((cs: any) => cs.attendanceSessions?.length > 0);
    if (hasAttendance) usageDetails.push('Attendance Records');

    const hasExams = classSubjectsList.some((cs: any) => cs.examSubjects?.length > 0);
    if (hasExams) usageDetails.push('Exams & Marks');

    if (classSubjectsList.length > 0 && usageDetails.length === 0) {
      usageDetails.push('Class Curriculum Mappings');
    }

    if (usageDetails.length > 0) {
      const formattedList = usageDetails.map(u => `✓ ${u}`).join('\n');
      throw new AppError(
        400, 
        'BAD_REQUEST_001', 
        `Cannot delete ${existing.name}.\n\nCurrently used in:\n${formattedList}\n\nPlease remove these references before deleting.`
      );
    }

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
