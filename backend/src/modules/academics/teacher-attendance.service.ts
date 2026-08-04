import { prisma } from '../../config/prisma';

export class TeacherAttendanceService {
  static async markAttendance(data: any, adminId: string) {
    const { teacherId, date, status, remarks, modificationReason } = data;
    const sessionDate = new Date(date);

    let session = await prisma.teacherAttendance.findUnique({
      where: {
        teacherId_date: {
          teacherId,
          date: sessionDate,
        }
      }
    });

    if (session) {
      session = await prisma.teacherAttendance.update({
        where: { id: session.id },
        data: {
          status,
          remarks,
          modifiedById: adminId,
          modifiedAt: new Date(),
          modificationReason: modificationReason || null
        }
      });
    } else {
      session = await prisma.teacherAttendance.create({
        data: {
          teacherId,
          date: sessionDate,
          status,
          remarks,
          markedById: adminId,
        }
      });
    }

    return session;
  }

  static async getAttendance(date: string) {
    return prisma.teacherAttendance.findMany({
      where: {
        date: new Date(date),
      },
      include: {
        teacher: {
          select: { id: true, firstName: true, lastName: true, employeeId: true }
        },
        markedBy: {
          select: { id: true, username: true }
        },
        modifiedBy: {
          select: { id: true, username: true }
        }
      }
    });
  }
}
