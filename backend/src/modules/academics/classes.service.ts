import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class ClassesService {
  static async list() {
    return prisma.class.findMany({
      where: { deletedAt: null },
      include: {
        academicYear: true,
        teacher: { select: { id: true, firstName: true, lastName: true } },
        _count: {
          select: {
            enrollments: {
              where: {
                student: {
                  deletedAt: null
                }
              }
            }
          }
        },
      },
      orderBy: [{ academicYear: { startDate: 'desc' } }, { displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  static async create(data: { academicYearId: string; name: string; teacherId?: string; startTime?: string; endTime?: string }) {
    const { academicYearId, name, teacherId, startTime, endTime } = data;

    const academicYear = await prisma.academicYear.findUnique({ where: { id: academicYearId } });
    if (!academicYear) throw new AppError(404, 'NOT_FOUND_001', 'Academic year not found');

    const cleanTeacherId = teacherId && teacherId.trim() !== '' ? teacherId.trim() : null;

    if (cleanTeacherId) {
      const teacher = await prisma.teacherProfile.findUnique({ where: { id: cleanTeacherId } });
      if (!teacher || teacher.deletedAt) throw new AppError(404, 'NOT_FOUND_001', 'Teacher not found');
    }

    const trimmedName = name.trim();

    // Check if class with same name already exists in selected academic year
    const existingClass = await prisma.class.findFirst({
      where: { academicYearId, name: trimmedName }
    });

    if (existingClass) {
      if (existingClass.deletedAt) {
        // Restore soft-deleted class
        return prisma.class.update({
          where: { id: existingClass.id },
          data: {
            deletedAt: null,
            teacherId: cleanTeacherId,
            startTime: startTime || null,
            endTime: endTime || null,
          },
          include: {
            academicYear: true,
            teacher: { select: { id: true, firstName: true, lastName: true } },
            _count: { select: { enrollments: true } },
          }
        });
      }
      throw new AppError(409, 'CONFLICT_001', 'A class with this name already exists in the selected academic year.');
    }

    return prisma.class.create({
      data: {
        academicYearId,
        name: trimmedName,
        teacherId: cleanTeacherId,
        startTime: startTime || null,
        endTime: endTime || null,
      },
      include: {
        academicYear: true,
        teacher: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { enrollments: true } },
      }
    });
  }

  static async enroll(studentId: string, classId: string) {
    const classRecord = await prisma.class.findUnique({ where: { id: classId } });
    if (!classRecord || classRecord.deletedAt) throw new AppError(404, 'NOT_FOUND_001', 'Class not found');
    return prisma.studentEnrollment.upsert({
      where: { studentId_academicYearId: { studentId, academicYearId: classRecord.academicYearId } },
      create: { studentId, classId, academicYearId: classRecord.academicYearId },
      update: { classId },
    });
  }

  static async update(id: string, data: { academicYearId?: string; name?: string; teacherId?: string; startTime?: string; endTime?: string }) {
    const classRecord = await prisma.class.findUnique({ where: { id, deletedAt: null } });
    if (!classRecord) throw new AppError(404, 'NOT_FOUND_001', 'Class not found');

    const cleanTeacherId = data.teacherId && data.teacherId.trim() !== '' ? data.teacherId.trim() : null;

    if (cleanTeacherId) {
      const teacher = await prisma.teacherProfile.findUnique({ where: { id: cleanTeacherId } });
      if (!teacher || teacher.deletedAt) throw new AppError(404, 'NOT_FOUND_001', 'Teacher not found');
    }

    return prisma.class.update({
      where: { id },
      data: {
        academicYearId: data.academicYearId || undefined,
        name: data.name ? data.name.trim() : undefined,
        teacherId: cleanTeacherId,
        startTime: data.startTime || null,
        endTime: data.endTime || null,
      },
      include: {
        academicYear: true,
        teacher: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { enrollments: true } },
      }
    });
  }

  static async delete(id: string) {
    const classRecord = await prisma.class.findUnique({ where: { id } });
    if (!classRecord) throw new AppError(404, 'NOT_FOUND_001', 'Class not found');

    return prisma.class.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }
}
