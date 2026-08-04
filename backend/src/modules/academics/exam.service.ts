import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { Role } from '@prisma/client';

export class ExamService {
  static async createGradingScheme(data: any) {
    return prisma.gradingScheme.create({
      data: {
        name: data.name,
        description: data.description,
        grades: {
          create: data.grades
        }
      }
    });
  }

  static async getGradingSchemes() {
    return prisma.gradingScheme.findMany({
      include: { grades: true }
    });
  }

  static async createExam(data: any) {
    let { academicYearId, name, type, gradingSchemeId, startDate, endDate, examSubjects = [] } = data;

    if (!academicYearId) {
      const year = await prisma.academicYear.findFirst({ where: { isActive: true } }) 
        || await prisma.academicYear.findFirst({ orderBy: { startDate: 'desc' } });
      if (!year) throw new AppError(400, 'VALIDATION_001', 'Please create an Academic Year before scheduling exams.');
      academicYearId = year.id;
    }

    if (!gradingSchemeId) {
      let scheme = await prisma.gradingScheme.findFirst();
      if (!scheme) {
        scheme = await prisma.gradingScheme.create({
          data: {
            name: 'Standard Percentage Grading',
            description: 'Default 100-mark grading scale',
            grades: {
              create: [
                { grade: 'A+', minPercentage: 90, maxPercentage: 100 },
                { grade: 'A', minPercentage: 80, maxPercentage: 89 },
                { grade: 'B', minPercentage: 70, maxPercentage: 79 },
                { grade: 'C', minPercentage: 60, maxPercentage: 69 },
                { grade: 'D', minPercentage: 40, maxPercentage: 59 },
                { grade: 'F', minPercentage: 0, maxPercentage: 39 },
              ]
            }
          }
        });
      }
      gradingSchemeId = scheme.id;
    }

    const examStart = new Date(startDate);
    const examEnd = new Date(endDate);

    // Process exam subjects
    const processedSubjects: any[] = [];
    const classSubjectTracker = new Set<string>();

    for (const es of examSubjects) {
      let classSubjectId = es.classSubjectId;
      if (!classSubjectId && es.classId && es.subjectId) {
        let classSubject = await prisma.classSubject.findUnique({
          where: { classId_subjectId: { classId: es.classId, subjectId: es.subjectId } },
          include: { class: true, subject: true }
        });
        if (!classSubject) {
          classSubject = await prisma.classSubject.create({
            data: { classId: es.classId, subjectId: es.subjectId },
            include: { class: true, subject: true }
          });
        }
        classSubjectId = classSubject.id;
      }

      if (classSubjectId) {
        if (classSubjectTracker.has(classSubjectId)) {
          throw new AppError(400, 'VALIDATION_001', 'A class cannot have the same subject scheduled multiple times in the same examination.');
        }
        classSubjectTracker.add(classSubjectId);

        const paperDate = new Date(es.examDate || startDate);
        if (paperDate < examStart || paperDate > examEnd) {
          throw new AppError(400, 'VALIDATION_001', 'Exam paper dates must fall strictly within the start and end dates of the examination.');
        }

        processedSubjects.push({
          classSubjectId,
          examDate: paperDate,
          maxMarks: Number(es.maxMarks) || 100,
          passingMarks: Number(es.passingMarks) || 35
        });
      }
    }

    return prisma.exam.create({
      data: {
        academicYearId,
        name,
        type: type || 'MID_TERM',
        gradingSchemeId,
        startDate: examStart,
        endDate: examEnd,
        examSubjects: {
          create: processedSubjects
        }
      },
      include: {
        examSubjects: {
          include: { classSubject: { include: { subject: true, class: true } } }
        },
        gradingScheme: true,
        academicYear: true
      }
    });
  }

  static async getExams(filters: any) {
    return prisma.exam.findMany({
      where: filters,
      include: {
        examSubjects: {
          include: { classSubject: { include: { subject: true, class: true } } }
        },
        gradingScheme: true,
        academicYear: true
      }
    });
  }

  static async updateExam(id: string, data: any) {
    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) throw new AppError(404, 'NOT_FOUND_001', 'Exam not found');

    return prisma.exam.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      }
    });
  }

  static async deleteExam(id: string) {
    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) throw new AppError(404, 'NOT_FOUND_001', 'Exam not found');

    const examSubjects = await prisma.examSubject.findMany({ where: { examId: id }, select: { id: true } });
    const esIds = examSubjects.map(es => es.id);

    await prisma.$transaction([
      prisma.examResult.deleteMany({ where: { examSubjectId: { in: esIds } } }),
      prisma.examSubject.deleteMany({ where: { examId: id } }),
      prisma.exam.delete({ where: { id } }),
    ]);

    return { success: true };
  }

  static async addExamSubject(data: { examId: string; classId: string; subjectId: string; examDate: string; maxMarks?: number; passingMarks?: number }) {
    const { examId, classId, subjectId, examDate, maxMarks = 100, passingMarks = 35 } = data;

    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new AppError(404, 'NOT_FOUND_001', 'Exam not found');

    const targetDate = new Date(examDate);
    const startDate = new Date(exam.startDate || Date.now());
    const endDate = new Date(exam.endDate || Date.now());

    const formatDateStr = (d: Date) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;

    // Constraint 1: Exam Date must fall strictly within the Exam Window
    if (targetDate < startDate || targetDate > endDate) {
      throw new AppError(
        400,
        'VALIDATION_001',
        `Exam paper date (${formatDateStr(targetDate)}) must fall within the exam window (${formatDateStr(startDate)} to ${formatDateStr(endDate)}).`
      );
    }

    // Constraint 2: Same class cannot have the same subject scheduled twice in the same exam
    let classSubject = await prisma.classSubject.findUnique({
      where: { classId_subjectId: { classId, subjectId } },
      include: { class: true, subject: true }
    });

    if (!classSubject) {
      classSubject = await prisma.classSubject.create({
        data: { classId, subjectId },
        include: { class: true, subject: true }
      });
    }

    const existingPaper = await prisma.examSubject.findFirst({
      where: {
        examId,
        classSubjectId: classSubject.id
      }
    });

    if (existingPaper) {
      throw new AppError(
        400,
        'VALIDATION_001',
        `${classSubject.class.name} already has an exam scheduled for ${classSubject.subject.name} in this examination.`
      );
    }

    return prisma.examSubject.create({
      data: {
        examId,
        classSubjectId: classSubject.id,
        examDate: targetDate,
        maxMarks: Number(maxMarks),
        passingMarks: Number(passingMarks)
      },
      include: {
        classSubject: { include: { subject: true, class: true } }
      }
    });
  }

  static async deleteExamSubject(id: string) {
    await prisma.examResult.deleteMany({ where: { examSubjectId: id } });
    return prisma.examSubject.delete({ where: { id } });
  }

  static async enterMarks(examSubjectId: string, results: any[], currentUserId?: string, userRole?: string) {
    // Determine grades based on grading scheme
    const examSubject = await prisma.examSubject.findUnique({
      where: { id: examSubjectId },
      include: {
        classSubject: {
          include: {
            class: true,
            teacherAssignments: true
          }
        },
        exam: { include: { gradingScheme: { include: { grades: true } } } }
      }
    });

    if (!examSubject) throw new AppError(404, 'BAD_REQUEST_001', 'Exam subject not found');

    if (userRole === Role.STUDENT || userRole === Role.PARENT) {
      throw new AppError(403, 'RBAC_001', 'Students and Parents cannot enter or edit marks.');
    }

    // RBAC check for TEACHER role: must be assigned subject teacher
    if (userRole === Role.TEACHER && currentUserId) {
      const teacher = await prisma.teacherProfile.findUnique({ where: { userId: currentUserId } });
      if (!teacher || teacher.deletedAt) throw new AppError(403, 'RBAC_001', 'Teacher profile not found.');

      const isAssigned = examSubject.classSubject.class.teacherId === teacher.id
        || examSubject.classSubject.teacherAssignments.some(ta => ta.teacherId === teacher.id);

      if (!isAssigned) {
        throw new AppError(403, 'RBAC_001', 'You may only enter or edit marks for your assigned subjects.');
      }
    }

    const gradeScale = examSubject.exam.gradingScheme?.grades || [];
    const maxMarks = examSubject.maxMarks;

    const dataToSave = results.map((r: any) => {
      let grade = null;
      if (gradeScale.length > 0) {
        const percentage = (r.marksObtained / maxMarks) * 100;
        const matchedGrade = gradeScale.find(g => percentage >= g.minPercentage && percentage <= g.maxPercentage);
        if (matchedGrade) grade = matchedGrade.grade;
      }

      return {
        examSubjectId,
        studentId: r.studentId,
        marksObtained: Number(r.marksObtained) || 0,
        grade: grade || r.grade,
        remarks: r.remarks
      };
    });

    // Delete existing to override
    await prisma.examResult.deleteMany({
      where: { examSubjectId }
    });

    await prisma.examResult.createMany({
      data: dataToSave
    });

    return prisma.examResult.findMany({
      where: { examSubjectId },
      include: { student: true }
    });
  }

  static async getClassMarkSheet(classId: string, examId: string) {
    const classRecord = await prisma.class.findUnique({
      where: { id: classId },
      include: { teacher: { select: { id: true, firstName: true, lastName: true } } }
    });

    const exam = await prisma.exam.findUnique({
      where: { id: examId }
    });

    if (!classRecord || !exam) throw new AppError(404, 'NOT_FOUND_001', 'Class or Exam not found');

    const enrollments = await prisma.studentEnrollment.findMany({
      where: { classId },
      include: {
        student: {
          select: { id: true, firstName: true, lastName: true, admissionNumber: true }
        }
      },
      orderBy: { rollNumber: 'asc' }
    });

    const examSubjects = await prisma.examSubject.findMany({
      where: {
        examId,
        classSubject: { classId }
      },
      include: {
        classSubject: { include: { subject: true } }
      }
    });

    const esIds = examSubjects.map(es => es.id);

    const results = await prisma.examResult.findMany({
      where: { examSubjectId: { in: esIds } },
      include: { student: { select: { id: true, firstName: true, lastName: true, admissionNumber: true } } }
    });

    const studentMarksMap: Record<string, {
      student: any;
      subjectMarks: Record<string, { marksObtained: number; maxMarks: number; grade?: string | null }>;
      totalObtained: number;
      totalMax: number;
      percentage: number;
      rank?: number;
    }> = {};

    enrollments.forEach(e => {
      studentMarksMap[e.studentId] = {
        student: e.student,
        subjectMarks: {},
        totalObtained: 0,
        totalMax: 0,
        percentage: 0
      };
    });

    results.forEach(r => {
      if (studentMarksMap[r.studentId]) {
        const es = examSubjects.find(s => s.id === r.examSubjectId);
        if (es) {
          studentMarksMap[r.studentId].subjectMarks[es.id] = {
            marksObtained: r.marksObtained,
            maxMarks: es.maxMarks,
            grade: r.grade
          };
          studentMarksMap[r.studentId].totalObtained += r.marksObtained;
          studentMarksMap[r.studentId].totalMax += es.maxMarks;
        }
      }
    });

    const studentSummaries = Object.values(studentMarksMap).map(s => {
      const percentage = s.totalMax > 0 ? (s.totalObtained / s.totalMax) * 100 : 0;
      return { ...s, percentage };
    });

    studentSummaries.sort((a, b) => b.percentage - a.percentage);

    studentSummaries.forEach((s, idx) => {
      s.rank = s.totalMax > 0 ? idx + 1 : undefined;
    });

    const toppers = studentSummaries.filter(s => s.totalMax > 0).slice(0, 3);

    return {
      class: classRecord,
      exam,
      examSubjects,
      studentMarks: studentSummaries,
      toppers
    };
  }

  static async getReportCard(studentId: string, examId: string) {
    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: true, enrollments: { include: { class: true } } }
    });

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: { academicYear: true }
    });

    if (!student || !exam) throw new AppError(404, 'BAD_REQUEST_001', 'Student or Exam not found');

    const results = await prisma.examResult.findMany({
      where: {
        studentId,
        examSubject: { examId }
      },
      include: {
        examSubject: {
          include: { classSubject: { include: { subject: true } } }
        }
      }
    });

    let totalObtained = 0;
    let totalMax = 0;
    
    results.forEach(r => {
      totalObtained += r.marksObtained;
      totalMax += r.examSubject.maxMarks;
    });

    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;

    return {
      student,
      exam,
      results,
      summary: {
        totalObtained,
        totalMax,
        percentage
      }
    };
  }
}
