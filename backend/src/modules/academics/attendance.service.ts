import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { Role, DayType, DayOfWeek } from '@prisma/client';

export class AttendanceService {
  static async validatePrerequisites(
    classId: string,
    dateStr: string,
    timetablePeriodId: string,
    currentUserId: string,
    currentUserRole: string
  ) {
    const sessionDate = new Date(dateStr);
    sessionDate.setHours(0, 0, 0, 0);

    // 1. Active Academic Year
    let activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    if (!activeYear) {
      activeYear = await prisma.academicYear.findFirst({ orderBy: { startDate: 'desc' } });
    }
    if (!activeYear) {
      throw new AppError(400, 'VALIDATION_001', 'No active academic year found in system.');
    }

    // 2 & 3. Academic Calendar & DayType Check
    const calEntry = await prisma.academicCalendar.findUnique({
      where: { date: sessionDate }
    });

    if (calEntry && calEntry.dayType !== DayType.INSTRUCTIONAL) {
      const dayTypeLabel = calEntry.dayType === DayType.HOLIDAY
        ? 'Holiday'
        : calEntry.dayType === DayType.EXAM_DAY
        ? 'Examination Day'
        : 'Event Day';
      throw new AppError(
        400,
        'VALIDATION_001',
        `Attendance cannot be marked today. Today is a ${dayTypeLabel} (${calEntry.title || 'No Scheduled Classes'}).`
      );
    }

    // 4 & 5. Timetable Period & Teacher Assignment Check
    const period = await prisma.timetablePeriod.findUnique({
      where: { id: timetablePeriodId },
      include: {
        classSubject: {
          include: {
            subject: true,
            teacherAssignments: { include: { teacher: true } }
          }
        },
        class: { include: { teacher: true } }
      }
    });

    if (!period || period.classId !== classId) {
      throw new AppError(400, 'VALIDATION_001', 'Selected timetable period does not exist for this class.');
    }

    let teacherProfileId = '';
    if (currentUserRole === Role.TEACHER) {
      const teacher = await prisma.teacherProfile.findUnique({ where: { userId: currentUserId } });
      if (!teacher || teacher.deletedAt) {
        throw new AppError(403, 'ATTENDANCE_001', 'Teacher profile not found.');
      }
      teacherProfileId = teacher.id;

      const isAssigned = period.classSubject.teacherAssignments.some(ta => ta.teacherId === teacher.id) ||
                         period.class.teacherId === teacher.id;
      if (!isAssigned) {
        throw new AppError(403, 'ATTENDANCE_001', 'You are not assigned to teach this timetable slot.');
      }
    } else if (currentUserRole === Role.ADMIN) {
      const primaryTeacher = period.classSubject.teacherAssignments[0]?.teacher || period.class.teacher;
      teacherProfileId = primaryTeacher?.id || '';
      if (!teacherProfileId) {
        const anyTeacher = await prisma.teacherProfile.findFirst({ where: { status: 'ACTIVE', deletedAt: null } });
        teacherProfileId = anyTeacher?.id || '';
      }
    }

    // 6. Student Enrollments Check
    const enrollmentsCount = await prisma.studentEnrollment.count({
      where: { classId, student: { deletedAt: null } }
    });
    if (enrollmentsCount === 0) {
      throw new AppError(400, 'VALIDATION_001', 'No active students are enrolled in this class.');
    }

    // 7. Duplicate Check
    const existingSession = await prisma.attendanceSession.findFirst({
      where: {
        classId,
        date: sessionDate,
        timetablePeriodId
      }
    });

    return {
      activeYear,
      sessionDate,
      period,
      teacherProfileId,
      existingSession
    };
  }

  static async markAttendance(data: any, currentUserId: string, currentUserRole: string) {
    const { classId, date, timetablePeriodId, entries, modificationReason } = data;
    if (!classId || !date || !timetablePeriodId || !Array.isArray(entries) || entries.length === 0) {
      throw new AppError(400, 'VALIDATION_001', 'Class, date, timetable period, and student entries are required.');
    }

    const { sessionDate, period, teacherProfileId, existingSession } = await this.validatePrerequisites(
      classId,
      date,
      timetablePeriodId,
      currentUserId,
      currentUserRole
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isPastDate = sessionDate < today;

    let session: any;

    if (existingSession) {
      if (existingSession.isLocked || isPastDate) {
        if (currentUserRole !== Role.ADMIN) {
          throw new AppError(403, 'ATTENDANCE_001', 'Attendance session is locked. Only an Administrator can edit it.');
        }
        if (!modificationReason) {
          throw new AppError(400, 'VALIDATION_001', 'Admin must provide a modification reason when altering locked attendance.');
        }
      }

      session = await prisma.attendanceSession.update({
        where: { id: existingSession.id },
        data: {
          lastModifiedById: currentUserId,
          lastModifiedAt: new Date(),
          modificationReason: modificationReason || null,
          isLocked: isPastDate || existingSession.isLocked,
        }
      });
    } else {
      session = await prisma.attendanceSession.create({
        data: {
          classId,
          date: sessionDate,
          classSubjectId: period.classSubjectId,
          timetablePeriodId: period.id,
          teacherId: teacherProfileId,
          isLocked: isPastDate,
        }
      });
    }

    // Upsert Entries with Original Status logging
    for (const entry of entries) {
      const existingEntry = await prisma.attendanceEntry.findUnique({
        where: {
          sessionId_studentId: {
            sessionId: session.id,
            studentId: entry.studentId
          }
        }
      });

      if (existingEntry) {
        await prisma.attendanceEntry.update({
          where: { id: existingEntry.id },
          data: {
            status: entry.status,
            originalStatus: existingEntry.originalStatus || existingEntry.status,
            remarks: entry.remarks
          }
        });
      } else {
        await prisma.attendanceEntry.create({
          data: {
            sessionId: session.id,
            studentId: entry.studentId,
            status: entry.status,
            originalStatus: entry.status,
            remarks: entry.remarks
          }
        });
      }
    }

    return prisma.attendanceSession.findUnique({
      where: { id: session.id },
      include: {
        entries: { include: { student: true } },
        teacher: { select: { firstName: true, lastName: true } },
        classSubject: { include: { subject: true } }
      }
    });
  }

  static async getAttendance(classId: string, date: string, timetablePeriodId?: string) {
    const sessionDate = new Date(date);
    sessionDate.setHours(0, 0, 0, 0);

    let session: any = null;
    if (timetablePeriodId) {
      session = await prisma.attendanceSession.findFirst({
        where: { classId, date: sessionDate, timetablePeriodId },
        include: {
          entries: { include: { student: { select: { id: true, firstName: true, lastName: true, admissionNumber: true } } } },
          teacher: { select: { id: true, firstName: true, lastName: true } },
          classSubject: { include: { subject: true } },
          timetablePeriod: true
        }
      });
    } else {
      session = await prisma.attendanceSession.findFirst({
        where: { classId, date: sessionDate },
        include: {
          entries: { include: { student: { select: { id: true, firstName: true, lastName: true, admissionNumber: true } } } },
          teacher: { select: { id: true, firstName: true, lastName: true } },
          classSubject: { include: { subject: true } },
          timetablePeriod: true
        }
      });
    }

    if (session) return session;

    const enrolled = await prisma.studentEnrollment.findMany({
      where: { classId, student: { deletedAt: null } },
      include: { student: { select: { id: true, firstName: true, lastName: true, admissionNumber: true } } },
      orderBy: { rollNumber: 'asc' },
    });

    return {
      id: null,
      classId,
      date: sessionDate,
      isLocked: false,
      entries: enrolled.map((enrollment) => ({
        studentId: enrollment.studentId,
        status: 'PRESENT' as const,
        remarks: null,
        student: { ...enrollment.student, rollNumber: enrollment.rollNumber }
      })),
    };
  }

  static async getStudentAttendance(studentId: string) {
    return prisma.attendanceEntry.findMany({
      where: { studentId },
      include: {
        session: {
          include: {
            class: true,
            teacher: { select: { id: true, firstName: true, lastName: true, employeeId: true } },
            classSubject: { include: { subject: true } },
            timetablePeriod: true
          }
        }
      },
      orderBy: { session: { date: 'desc' } }
    });
  }

  static async lockAttendance(sessionId: string) {
    return prisma.attendanceSession.update({
      where: { id: sessionId },
      data: { isLocked: true }
    });
  }

  static async getTodayAttendanceStatus(dateStr?: string) {
    let targetDate = new Date();
    if (dateStr) {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        targetDate = parsed;
      }
    }

    const daysMap: Record<number, DayOfWeek> = {
      1: DayOfWeek.MONDAY,
      2: DayOfWeek.TUESDAY,
      3: DayOfWeek.WEDNESDAY,
      4: DayOfWeek.THURSDAY,
      5: DayOfWeek.FRIDAY,
      6: DayOfWeek.SATURDAY,
      0: DayOfWeek.SUNDAY
    };

    const currentDayOfWeek = daysMap[targetDate.getDay()];

    const scheduledPeriods = await prisma.timetablePeriod.findMany({
      where: { dayOfWeek: currentDayOfWeek },
      include: {
        class: { select: { id: true, name: true } },
        classSubject: {
          include: {
            subject: true,
            teacherAssignments: { include: { teacher: true } }
          }
        }
      },
      orderBy: [{ class: { displayOrder: 'asc' } }, { startTime: 'asc' }]
    });

    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();
    const day = targetDate.getDate();

    const dayStart = new Date(year, month, day, 0, 0, 0);
    const dayEnd = new Date(year, month, day, 23, 59, 59, 999);
    const utcStart = new Date(Date.UTC(year, month, day, 0, 0, 0));
    const utcEnd = new Date(Date.UTC(year, month, day, 23, 59, 59));

    const sessionsToday = await prisma.attendanceSession.findMany({
      where: {
        OR: [
          { date: { gte: dayStart, lte: dayEnd } },
          { date: { gte: utcStart, lte: utcEnd } }
        ]
      },
      include: {
        teacher: { select: { firstName: true, lastName: true } }
      }
    });

    const sessionsMap = new Map();
    sessionsToday.forEach(s => {
      if (s.timetablePeriodId) {
        sessionsMap.set(s.timetablePeriodId, s);
      }
    });

    return scheduledPeriods.map(period => {
      const assignedTeacher = period.classSubject.teacherAssignments[0]?.teacher;
      const teacherName = assignedTeacher ? `${assignedTeacher.firstName} ${assignedTeacher.lastName}` : 'Unassigned';
      const session = sessionsMap.get(period.id);

      return {
        periodId: period.id,
        classId: period.class.id,
        className: period.class.name,
        classSubjectId: period.classSubjectId,
        subjectName: period.classSubject.subject.name,
        subjectCode: period.classSubject.subject.code,
        slotTime: `${period.startTime} - ${period.endTime}`,
        teacherName: session?.teacher ? `${session.teacher.firstName} ${session.teacher.lastName}` : teacherName,
        assignedFaculty: session?.teacher ? `${session.teacher.firstName} ${session.teacher.lastName}` : teacherName,
        status: session ? 'SUBMITTED' : 'PENDING',
        markedAt: session ? (session.lastModifiedAt || session.updatedAt || session.markedAt || session.createdAt) : null,
      };
    });
  }

  static async getCourseSummary(reqUser: { id: string; role: string }, studentIdQuery?: string) {
    let studentId = studentIdQuery;

    if (reqUser.role === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: reqUser.id }
      });
      if (!student) return { studentInfo: null, courses: [] };
      studentId = student.id;
    } else if (reqUser.role === 'PARENT') {
      const student = await prisma.studentProfile.findFirst({
        where: { parent: { userId: reqUser.id }, deletedAt: null },
        orderBy: { createdAt: 'asc' }
      });
      if (!student) return { studentInfo: null, courses: [] };
      studentId = student.id;
    }

    if (!studentId) {
      const firstStudent = await prisma.studentProfile.findFirst({ where: { deletedAt: null } });
      if (!firstStudent) return { studentInfo: null, courses: [] };
      studentId = firstStudent.id;
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: {
        enrollments: {
          include: {
            class: {
              include: {
                teacher: { select: { firstName: true, lastName: true } },
                classSubjects: {
                  include: {
                    subject: true,
                    teacherAssignments: {
                      include: {
                        teacher: { select: { firstName: true, lastName: true, department: true } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!studentProfile || !studentProfile.enrollments.length) {
      return { studentInfo: null, courses: [] };
    }

    const activeEnrollment = studentProfile.enrollments[0];
    const classObj = activeEnrollment.class;
    const classSubjects = classObj.classSubjects || [];

    const studentEntries = await prisma.attendanceEntry.findMany({
      where: { studentId },
      include: {
        session: {
          include: {
            classSubject: { include: { subject: true } },
            timetablePeriod: { include: { classSubject: { include: { subject: true } } } },
            teacher: { select: { firstName: true, lastName: true, department: true } }
          }
        }
      }
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const utcStart = new Date(Date.UTC(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate(), 0, 0, 0));
    const utcEnd = new Date(Date.UTC(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate(), 23, 59, 59));

    const sessionsToday = await prisma.attendanceSession.findMany({
      where: {
        classId: classObj.id,
        OR: [
          { date: { gte: todayStart, lte: todayEnd } },
          { date: { gte: utcStart, lte: utcEnd } }
        ]
      },
      include: {
        entries: { where: { studentId } },
        classSubject: { include: { subject: true } },
        timetablePeriod: { include: { classSubject: { include: { subject: true } } } }
      }
    });

    const coursesSummary = classSubjects.map((cs, idx) => {
      const subject = cs.subject;
      const assignedTeacher = cs.teacherAssignments?.[0]?.teacher || classObj.teacher;
      const facultyName = assignedTeacher ? `${assignedTeacher.firstName} ${assignedTeacher.lastName}` : 'Class Teacher';

      const subjectEntries = studentEntries.filter(
        e => e.session?.classSubjectId === cs.id || 
             e.session?.classSubject?.subjectId === subject.id ||
             e.session?.timetablePeriod?.classSubjectId === cs.id ||
             e.session?.timetablePeriod?.classSubject?.subjectId === subject.id
      );

      const totalClasses = subjectEntries.length;
      const presentCount = subjectEntries.filter(e => e.status === 'PRESENT').length;
      const absentCount = subjectEntries.filter(e => e.status === 'ABSENT').length;
      const lateCount = subjectEntries.filter(e => e.status === 'LATE').length;
      const attendedClasses = presentCount + lateCount;
      const percentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;

      const todaySession = sessionsToday.find(
        s => s.classSubjectId === cs.id || 
             s.classSubject?.subjectId === subject.id ||
             s.timetablePeriod?.classSubjectId === cs.id ||
             s.timetablePeriod?.classSubject?.subjectId === subject.id
      );

      let todayStatus = 'PENDING';
      if (todaySession) {
        if ((todaySession as any).isConducted === false || (todaySession as any).status === 'CANCELLED') {
          todayStatus = 'NOT CONDUCTED';
        } else if (todaySession.entries && todaySession.entries.length > 0) {
          todayStatus = todaySession.entries[0].status;
        } else {
          todayStatus = 'SUBMITTED';
        }
      }

      return {
        slNo: idx + 1,
        classSubjectId: cs.id,
        subjectId: subject.id,
        subjectCode: subject.code,
        subjectName: subject.name,
        subjectType: subject.type || 'THEORY',
        className: `${classObj.name}`,
        classDetail: `${classObj.name}`,
        facultyName: facultyName,
        facultyDetail: facultyName,
        attendedSessions: attendedClasses,
        attendedClasses,
        totalSessions: totalClasses,
        totalClasses,
        presentCount,
        absentCount,
        lateCount,
        percentage,
        todayStatus,
        debarStatus: percentage < 75 ? 'Below 75% Warning' : 'Eligible',
      };
    });

    return {
      studentInfo: {
        id: studentProfile.id,
        studentName: `${studentProfile.firstName} ${studentProfile.lastName}`,
        name: `${studentProfile.firstName} ${studentProfile.lastName}`,
        admissionNumber: studentProfile.admissionNumber,
        className: classObj.name
      },
      courses: coursesSummary
    };
  }

  static async getCourseDetail(studentId: string, classSubjectId: string) {
    const classSubject = await prisma.classSubject.findUnique({
      where: { id: classSubjectId },
      include: {
        subject: true,
        class: { include: { teacher: true } },
        teacherAssignments: { include: { teacher: true } }
      }
    });

    const assignedTeacher = classSubject?.teacherAssignments?.[0]?.teacher || classSubject?.class?.teacher;
    const facultyName = assignedTeacher ? `${assignedTeacher.firstName} ${assignedTeacher.lastName}` : 'Class Teacher';

    const entries = await prisma.attendanceEntry.findMany({
      where: {
        studentId,
        session: {
          OR: [
            { classSubjectId },
            { classSubject: { subjectId: classSubject?.subjectId } }
          ]
        }
      },
      include: {
        session: {
          include: {
            teacher: true,
            timetablePeriod: true
          }
        }
      },
      orderBy: {
        session: { date: 'desc' }
      }
    });

    const totalClasses = entries.length;
    const presentCount = entries.filter(e => e.status === 'PRESENT').length;
    const lateCount = entries.filter(e => e.status === 'LATE').length;
    const absentCount = entries.filter(e => e.status === 'ABSENT').length;
    const attendedCount = presentCount + lateCount;
    const percentage = totalClasses > 0 ? Math.round((attendedCount / totalClasses) * 100) : 100;

    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    const logs = entries.map((entry, idx) => {
      const sessionDate = new Date(entry.session.date);
      const dayName = days[sessionDate.getDay()];
      const dateStr = sessionDate.toISOString().split('T')[0];
      const slotTime = entry.session.timetablePeriod ? `${entry.session.timetablePeriod.startTime} - ${entry.session.timetablePeriod.endTime}` : '08:30 - 09:30 AM';

      return {
        slNo: idx + 1,
        date: dateStr,
        slot: `Period ${idx + 1}`,
        dayTime: `${dayName} / ${slotTime}`,
        status: entry.status === 'PRESENT' ? 'Present' : entry.status === 'LATE' ? 'Late' : 'Absent'
      };
    });

    return {
      courseInfo: {
        courseDetail: `${classSubject?.subject?.code || ''} - ${classSubject?.subject?.name || ''}`,
        classDetail: classSubject?.class?.name || '',
        facultyDetail: facultyName,
        attendanceStatus: {
          present: presentCount,
          absent: absentCount,
          attended: attendedCount,
          total: totalClasses,
          percentage
        }
      },
      logs
    };
  }

  static async getMonthlyReport(monthStr?: string, classId?: string) {
    const targetMonth = monthStr || new Date().toISOString().slice(0, 7);
    const [yearStr, monthNumStr] = targetMonth.split('-');
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthNumStr, 10) || (new Date().getMonth() + 1);

    const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59));

    const enrollments = await prisma.studentEnrollment.findMany({
      where: {
        status: 'ACTIVE',
        ...(classId ? { classId } : {}),
        student: { deletedAt: null }
      },
      include: {
        student: true,
        class: true
      },
      orderBy: [
        { class: { name: 'asc' } },
        { student: { rollNumber: 'asc' } },
        { student: { firstName: 'asc' } }
      ]
    });

    const reportRows = await Promise.all(
      enrollments.map(async (en, idx) => {
        const student = en.student;
        const entries = await prisma.attendanceEntry.findMany({
          where: {
            studentId: student.id,
            session: {
              date: { gte: startDate, lte: endDate }
            }
          }
        });

        const totalConducted = entries.length;
        const presentCount = entries.filter(e => e.status === 'PRESENT').length;
        const absentCount = entries.filter(e => e.status === 'ABSENT').length;
        const lateCount = entries.filter(e => e.status === 'LATE').length;
        const attended = presentCount + lateCount;
        const percentage = totalConducted > 0 ? Math.round((attended / totalConducted) * 100) : 100;

        return {
          slNo: idx + 1,
          studentId: student.id,
          admissionNumber: student.admissionNumber,
          studentName: `${student.firstName} ${student.lastName}`,
          className: en.class.name,
          totalConducted,
          presentCount,
          absentCount,
          lateCount,
          percentage,
          debarStatus: percentage < 75 ? 'Below 75% Warning' : 'Eligible'
        };
      })
    );

    return reportRows;
  }

  static async getOfficialReport(query: {
    academicYearId?: string;
    classId: string;
    subjectId?: string;
    startDateStr: string;
    endDateStr: string;
  }) {
    const { academicYearId, classId, subjectId, startDateStr, endDateStr } = query;

    if (!classId || !startDateStr || !endDateStr) {
      throw new AppError(400, 'VALIDATION_001', 'Class, Start Date, and End Date are required.');
    }

    const classRecord = await prisma.class.findUnique({
      where: { id: classId },
      include: { academicYear: true }
    });
    if (!classRecord) {
      throw new AppError(404, 'NOT_FOUND_001', 'Selected Class not found.');
    }

    if (academicYearId && classRecord.academicYearId !== academicYearId) {
      throw new AppError(400, 'VALIDATION_001', 'Selected Class does not belong to the selected Academic Year.');
    }

    const [sYear, sMonth, sDay] = startDateStr.split('-').map(Number);
    const [eYear, eMonth, eDay] = endDateStr.split('-').map(Number);

    const startDate = new Date(Date.UTC(sYear, sMonth - 1, sDay, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(eYear, eMonth - 1, eDay, 23, 59, 59, 999));

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new AppError(400, 'VALIDATION_001', 'Invalid Date Range.');
    }

    let targetSubjectName = 'ALL SUBJECTS';
    let subjectFilter: any = {};

    if (subjectId && subjectId !== 'ALL') {
      const classSub = await prisma.classSubject.findFirst({
        where: {
          classId,
          OR: [
            { id: subjectId },
            { subjectId: subjectId }
          ]
        },
        include: { subject: true }
      });
      if (classSub) {
        targetSubjectName = classSub.subject.name;
        subjectFilter = {
          OR: [
            { classSubjectId: classSub.id },
            { classSubject: { subjectId: classSub.subjectId } }
          ]
        };
      } else {
        const directSub = await prisma.subject.findUnique({ where: { id: subjectId } });
        if (directSub) {
          targetSubjectName = directSub.name;
          subjectFilter = {
            classSubject: { subjectId: directSub.id }
          };
        }
      }
    }

    const sessions = await prisma.attendanceSession.findMany({
      where: {
        classId,
        date: { gte: startDate, lte: endDate },
        ...subjectFilter
      },
      select: { id: true }
    });

    const sessionIds = sessions.map(s => s.id);

    if (sessionIds.length === 0) {
      return {
        meta: {
          academicYearName: classRecord.academicYear?.name || 'Session',
          className: classRecord.name,
          subjectName: targetSubjectName,
          startDate: startDateStr,
          endDate: endDateStr,
          totalConductedSessions: 0,
          generatedAt: new Date().toISOString()
        },
        rows: []
      };
    }

    const entries = await prisma.attendanceEntry.findMany({
      where: {
        sessionId: { in: sessionIds }
      },
      include: {
        student: true
      }
    });

    const enrollments = await prisma.studentEnrollment.findMany({
      where: { classId, student: { deletedAt: null } },
      include: { student: true },
      orderBy: [{ rollNumber: 'asc' }]
    });

    const enrolledStudents = await prisma.studentProfile.findMany({
      where: {
        enrollments: { some: { classId } },
        deletedAt: null
      },
      include: {
        enrollments: { where: { classId } }
      },
      orderBy: [{ firstName: 'asc' }]
    });

    const studentMap = new Map<string, { id: string; admissionNumber: string; rollNumber: string; name: string }>();

    enrollments.forEach((en, idx) => {
      if (en.student && !studentMap.has(en.studentId)) {
        studentMap.set(en.studentId, {
          id: en.studentId,
          admissionNumber: en.student.admissionNumber,
          rollNumber: en.rollNumber || String(idx + 1),
          name: `${en.student.firstName} ${en.student.lastName}`.trim()
        });
      }
    });

    enrolledStudents.forEach((st, idx) => {
      if (!studentMap.has(st.id)) {
        studentMap.set(st.id, {
          id: st.id,
          admissionNumber: st.admissionNumber,
          rollNumber: st.enrollments[0]?.rollNumber || String(studentMap.size + 1),
          name: `${st.firstName} ${st.lastName}`.trim()
        });
      }
    });

    entries.forEach((e) => {
      if (e.student && !studentMap.has(e.studentId)) {
        studentMap.set(e.studentId, {
          id: e.studentId,
          admissionNumber: e.student.admissionNumber,
          rollNumber: String(studentMap.size + 1),
          name: `${e.student.firstName} ${e.student.lastName}`.trim()
        });
      }
    });

    const studentList = Array.from(studentMap.values());

    const rows = studentList.map((st, idx) => {
      const studentEntries = entries.filter(e => e.studentId === st.id);

      const presentCount = studentEntries.filter(e => e.status === 'PRESENT').length;
      const absentCount = studentEntries.filter(e => e.status === 'ABSENT').length;
      const lateCount = studentEntries.filter(e => e.status === 'LATE').length;
      const totalClasses = sessionIds.length;
      const attended = presentCount + lateCount;

      const percentage = totalClasses > 0 ? parseFloat(((attended / totalClasses) * 100).toFixed(2)) : 0;

      return {
        slNo: idx + 1,
        studentId: st.id,
        admissionNumber: st.admissionNumber,
        rollNumber: st.rollNumber || String(idx + 1),
        studentName: st.name,
        presentCount,
        absentCount,
        lateCount,
        totalClasses,
        percentage
      };
    });

    return {
      meta: {
        academicYearName: classRecord.academicYear?.name || 'Session',
        className: classRecord.name,
        subjectName: targetSubjectName,
        startDate: startDateStr,
        endDate: endDateStr,
        totalConductedSessions: sessionIds.length,
        generatedAt: new Date().toISOString()
      },
      rows
    };
  }
}
