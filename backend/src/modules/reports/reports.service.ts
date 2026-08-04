import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class ReportsService {
  static async getStudentReportCard(studentId: string, academicYearId?: string) {
    // Basic report card fetch
    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: {
        parent: true,
        enrollments: {
          where: academicYearId ? { academicYearId } : undefined,
          include: {
            class: true,
            academicYear: true
          },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!student) {
      throw new AppError(404, 'NOT_FOUND_001', 'Student not found');
    }

    // Get attendance summary
    const attendanceRecords = await prisma.attendanceEntry.findMany({
      where: { studentId }
    });

    const totalDays = attendanceRecords.length;
    const presentDays = attendanceRecords.filter(r => r.status === 'PRESENT').length;
    const attendancePercentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0;

    // Get exam results
    const results = await prisma.examResult.findMany({
      where: { studentId },
      include: {
        examSubject: {
          include: {
            classSubject: { include: { subject: true } },
            exam: { include: { academicYear: true } }
          }
        }
      }
    });

    return {
      student,
      attendance: {
        totalDays,
        presentDays,
        percentage: attendancePercentage.toFixed(2)
      },
      results
    };
  }
}
