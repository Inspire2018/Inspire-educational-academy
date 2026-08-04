import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class TimetableService {
  static async createPeriod(data: { classId: string; dayOfWeek: any; startTime: string; endTime: string; subjectId: string; teacherId?: string }) {
    // 1. Check Class Clash: Does this class already have a subject during this slot?
    const classClash = await prisma.timetablePeriod.findFirst({
      where: {
        classId: data.classId,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime
      },
      include: {
        class: true,
        classSubject: {
          include: { subject: true }
        }
      }
    });

    if (classClash) {
      const existingSub = classClash.classSubject?.subject?.name || 'a subject';
      throw new AppError(
        400, 
        'BAD_REQUEST_001', 
        `Class clash: ${classClash.class?.name || 'This class'} already has '${existingSub}' scheduled on ${data.dayOfWeek} at ${data.startTime} – ${data.endTime}`
      );
    }

    // 2. Check Teacher Clash: Is this teacher already teaching another class during this slot?
    if (data.teacherId) {
      const teacherClash = await prisma.timetablePeriod.findFirst({
        where: {
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          OR: [
            {
              classSubject: {
                teacherAssignments: {
                  some: { teacherId: data.teacherId }
                }
              }
            },
            {
              class: {
                teacherId: data.teacherId
              }
            }
          ]
        },
        include: {
          class: true,
          classSubject: {
            include: { subject: true }
          }
        }
      });

      if (teacherClash && teacherClash.classId !== data.classId) {
        const teacherObj = await prisma.teacherProfile.findUnique({ where: { id: data.teacherId } });
        const teacherName = teacherObj ? `${teacherObj.firstName} ${teacherObj.lastName}` : 'Teacher';
        const clashSub = teacherClash.classSubject?.subject?.name || 'a period';
        const clashClass = teacherClash.class?.name || 'another class';
        
        throw new AppError(
          400, 
          'BAD_REQUEST_001', 
          `Teacher clash: ${teacherName} is already assigned to '${clashClass}' for '${clashSub}' on ${data.dayOfWeek} at ${data.startTime} – ${data.endTime}`
        );
      }
    }

    // 3. Ensure ClassSubject link exists
    let classSubject = await prisma.classSubject.findUnique({
      where: { classId_subjectId: { classId: data.classId, subjectId: data.subjectId } }
    });

    if (!classSubject) {
      classSubject = await prisma.classSubject.create({
        data: { classId: data.classId, subjectId: data.subjectId }
      });
    }

    // 4. Ensure SubjectTeacher link exists if teacherId provided
    if (data.teacherId) {
      const existingAssignment = await prisma.subjectTeacher.findFirst({
        where: { classSubjectId: classSubject.id, teacherId: data.teacherId }
      });
      if (!existingAssignment) {
        await prisma.subjectTeacher.create({
          data: { classSubjectId: classSubject.id, teacherId: data.teacherId }
        });
      }
    }

    // 5. Create TimetablePeriod
    return prisma.timetablePeriod.create({
      data: {
        classId: data.classId,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        classSubjectId: classSubject.id
      }
    });
  }

  static async getTimetableForClass(classId: string) {
    return prisma.timetablePeriod.findMany({
      where: { classId },
      include: {
        class: true,
        classSubject: {
          include: {
            subject: true,
            teacherAssignments: {
              include: { teacher: { select: { id: true, firstName: true, lastName: true, employeeId: true, department: true } } }
            }
          }
        }
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' }
      ]
    });
  }

  static async getTimetableForTeacher(teacherId: string) {
    return prisma.timetablePeriod.findMany({
      where: {
        OR: [
          {
            classSubject: {
              teacherAssignments: {
                some: { teacherId }
              }
            }
          },
          {
            class: {
              teacherId
            }
          }
        ]
      },
      include: {
        class: true,
        classSubject: {
          include: {
            subject: true,
            teacherAssignments: {
              include: { teacher: { select: { id: true, firstName: true, lastName: true, employeeId: true, department: true } } }
            }
          }
        }
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' }
      ]
    });
  }

  static async deletePeriod(id: string) {
    return prisma.timetablePeriod.delete({
      where: { id }
    });
  }
}
