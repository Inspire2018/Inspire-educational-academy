import bcrypt from 'bcrypt';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { generateAdmissionNumber, generatePassword, generateUniqueUsername } from '../auth/auth.service';

export class StudentService {
  static async getStudents(filters: any = {}, currentUser?: { id: string; role: string }) {
    const page = Math.max(1, parseInt(filters.page || '1', 10));
    const limit = Math.max(1, parseInt(filters.limit || '10', 10));
    const skip = (page - 1) * limit;

    const { search, classId, status, academicYearId } = filters;
    const where: any = {};

    if (status === 'deleted') {
      where.deletedAt = { not: null };
    } else if (status === 'all') {
      // return all non-deleted unless specified
      where.deletedAt = null;
    } else if (status) {
      where.deletedAt = null;
      where.status = status.toUpperCase();
    } else {
      where.deletedAt = null;
      where.status = 'ACTIVE'; // Default: Active students only
    }

    if (academicYearId) {
      where.enrollments = {
        some: { academicYearId }
      };
    }

    if (classId) {
      where.enrollments = {
        some: { ...(where.enrollments?.some || {}), classId }
      };
    }

    if (currentUser && currentUser.role === 'TEACHER') {
      const teacher = await prisma.teacherProfile.findUnique({ where: { userId: currentUser.id } });
      if (!teacher) {
        throw new AppError(403, 'RBAC_001', 'Teacher profile not found.');
      }

      const classTeacherClasses = await prisma.class.findMany({
        where: { teacherId: teacher.id },
        select: { id: true }
      });

      const subjectTeacherClasses = await prisma.subjectTeacher.findMany({
        where: { teacherId: teacher.id },
        select: { classSubject: { select: { classId: true } } }
      });

      const timetableClasses = await prisma.timetablePeriod.findMany({
        where: {
          classSubject: {
            teacherAssignments: { some: { teacherId: teacher.id } }
          }
        },
        select: { classId: true }
      });

      const allowedClassIds = Array.from(new Set([
        ...classTeacherClasses.map(c => c.id),
        ...subjectTeacherClasses.map((st: any) => st.classSubject.classId),
        ...timetableClasses.map(tp => tp.classId)
      ]));

      where.enrollments = {
        some: { classId: { in: allowedClassIds } }
      };
    } else if (currentUser && currentUser.role === 'STUDENT') {
      where.userId = currentUser.id;
    } else if (currentUser && currentUser.role === 'PARENT') {
      const parent = await prisma.parentProfile.findUnique({ where: { userId: currentUser.id } });
      where.parentId = parent?.id || 'none';
    }

    if (search) {
      const s = search.trim();
      where.OR = [
        { firstName: { contains: s, mode: 'insensitive' } },
        { lastName: { contains: s, mode: 'insensitive' } },
        { admissionNumber: { contains: s, mode: 'insensitive' } },
        { fatherName: { contains: s, mode: 'insensitive' } },
        { motherName: { contains: s, mode: 'insensitive' } },
        { parentPhone: { contains: s, mode: 'insensitive' } },
        { aadhaarNumber: { contains: s, mode: 'insensitive' } },
        { user: { username: { contains: s, mode: 'insensitive' } } },
        { parent: { guardianName: { contains: s, mode: 'insensitive' } } },
        { parent: { phonePrimary: { contains: s, mode: 'insensitive' } } },
        { parent: { user: { username: { contains: s, mode: 'insensitive' } } } },
        { enrollments: { some: { class: { name: { contains: s, mode: 'insensitive' } } } } }
      ];
    }

    if (classId) {
      where.enrollments = {
        some: { classId }
      };
    }

    const [total, data] = await Promise.all([
      prisma.studentProfile.count({ where }),
      prisma.studentProfile.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: { id: true, username: true, email: true, isActive: true }
          },
          parent: {
            include: {
              user: { select: { username: true, email: true, isActive: true } }
            }
          },
          enrollments: {
            include: {
              class: true,
              academicYear: true
            },
            orderBy: { createdAt: 'desc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages
      }
    };
  }

  static async getAllStudents(filters: any = {}, currentUser?: { id: string; role: string }) {
    return this.getStudents(filters, currentUser);
  }

  static async createStudent(data: any) {
    const { 
      firstName, lastName, dateOfBirth, gender, email, 
      guardianName, guardianPhone, guardianEmail, 
      fatherName, motherName, parentPhone,
      classId, section, houseAddress, aadhaarNumber, previousClass, previousResult 
    } = data;

    let user = null;
    let username = await generateUniqueUsername(firstName, lastName);
    let rawPassword = generatePassword();
    while (rawPassword === username) rawPassword = generatePassword();

    const hashedPassword = await bcrypt.hash(rawPassword, 12);

    user = await prisma.user.create({
      data: {
        username,
        email: email || `${username}@inspireacademy.edu.in`,
        password: hashedPassword,
        role: 'STUDENT',
        mustChangePassword: true,
      }
    });

    const parentPrimaryName = fatherName || guardianName || motherName || `${firstName}'s Parent`;
    const parentContactPhone = parentPhone || guardianPhone || '';
    const parentContactEmail = guardianEmail || `${username}.parent@inspireacademy.edu.in`;

    const nameParts = parentPrimaryName.trim().split(' ');
    const parentFirstName = nameParts[0] || 'Parent';
    const parentLastName = nameParts.slice(1).join(' ') || lastName || 'Guardian';

    const parentUsername = await generateUniqueUsername(parentFirstName, parentLastName);
    let parentPassword = generatePassword();
    while (parentPassword === parentUsername) parentPassword = generatePassword();

    const hashedParentPassword = await bcrypt.hash(parentPassword, 12);

    const parentUser = await prisma.user.create({
      data: {
        username: parentUsername,
        email: parentContactEmail,
        password: hashedParentPassword,
        role: 'PARENT',
        mustChangePassword: true,
      }
    });

    const parentProfile = await prisma.parentProfile.create({
      data: {
        userId: parentUser.id,
        fatherName: fatherName || guardianName || '',
        motherName: motherName || '',
        guardianName: parentPrimaryName,
        phonePrimary: parentContactPhone,
      }
    });

    const currentYear = new Date().getFullYear();
    const count = await prisma.studentProfile.count();
    const admissionNumber = generateAdmissionNumber(currentYear, count + 1);

    const studentProfile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        parentId: parentProfile.id,
        admissionNumber,
        firstName,
        lastName,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        admissionDate: new Date(),
        status: 'ACTIVE',
        fatherName: fatherName || guardianName || '',
        motherName: motherName || '',
        parentPhone: parentContactPhone,
        houseAddress: houseAddress || '',
        aadhaarNumber: aadhaarNumber || null,
        previousClass: previousClass || null,
        previousResult: previousResult || null,
      },
      include: {
        user: { select: { username: true, email: true } },
        parent: { include: { user: { select: { username: true } } } }
      }
    });

    if (classId) {
      let currentAcademicYear = await prisma.academicYear.findFirst({
        where: { isActive: true }
      });
      if (!currentAcademicYear) {
        currentAcademicYear = await prisma.academicYear.findFirst({
          orderBy: { startDate: 'desc' }
        });
      }

      if (currentAcademicYear) {
        await prisma.studentEnrollment.create({
          data: {
            studentId: studentProfile.id,
            classId,
            academicYearId: currentAcademicYear.id,
            rollNumber: String(count + 1),
          }
        });
      }
    }

    return {
      student: studentProfile,
      credentials: {
        student: {
          username,
          password: rawPassword,
        },
        parent: {
          username: parentUsername,
          password: parentPassword,
        }
      }
    };
  }

  static async getStudentById(id: string, currentUser?: { id: string; role: string }) {
    const student = await prisma.studentProfile.findUnique({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, username: true, email: true, isActive: true } },
        parent: {
          include: { user: { select: { username: true } } }
        },
        enrollments: {
          include: { class: true, academicYear: true }
        },
      }
    });

    if (!student) {
      throw new AppError(404, 'NOT_FOUND_001', 'Student not found');
    }

    if (currentUser && currentUser.role === 'TEACHER') {
      const teacher = await prisma.teacherProfile.findUnique({ where: { userId: currentUser.id } });
      if (!teacher) throw new AppError(403, 'RBAC_001', 'Teacher profile not found.');

      const classTeacherClasses = await prisma.class.findMany({
        where: { teacherId: teacher.id },
        select: { id: true }
      });

      const subjectTeacherClasses = await prisma.subjectTeacher.findMany({
        where: { teacherId: teacher.id },
        select: { classSubject: { select: { classId: true } } }
      });

      const timetableClasses = await prisma.timetablePeriod.findMany({
        where: {
          classSubject: {
            teacherAssignments: { some: { teacherId: teacher.id } }
          }
        },
        select: { classId: true }
      });

      const allowedClassIds = new Set([
        ...classTeacherClasses.map(c => c.id),
        ...subjectTeacherClasses.map((st: any) => st.classSubject.classId),
        ...timetableClasses.map(tp => tp.classId)
      ]);

      const studentClassIds = student.enrollments.map(e => e.classId);
      const hasAccess = studentClassIds.some(cid => allowedClassIds.has(cid));

      if (!hasAccess) {
        throw new AppError(403, 'RBAC_001', 'Forbidden: You do not have permission to view students outside your assigned classes.');
      }
    } else if (currentUser && currentUser.role === 'STUDENT') {
      if (student.userId !== currentUser.id) {
        throw new AppError(403, 'RBAC_001', 'Forbidden: You can only view your own student record.');
      }
    } else if (currentUser && currentUser.role === 'PARENT') {
      const parent = await prisma.parentProfile.findUnique({ where: { userId: currentUser.id } });
      if (!parent || student.parentId !== parent.id) {
        throw new AppError(403, 'RBAC_001', 'Forbidden: You can only view your ward\'s student record.');
      }
    }

    return student;
  }

  static async updateStudent(id: string, data: any) {
    const student = await this.getStudentById(id);

    const { 
      classId, academicYearId, email, fatherName, motherName, parentPhone, 
      guardianName, guardianPhone, guardianEmail, houseAddress, dateOfBirth, admissionDate,
      ...profileData 
    } = data;

    return await prisma.$transaction(async (tx) => {
      const cleanProfileData: any = { ...profileData };
      if (dateOfBirth) cleanProfileData.dateOfBirth = new Date(dateOfBirth);
      if (admissionDate) cleanProfileData.admissionDate = new Date(admissionDate);
      if (fatherName !== undefined) cleanProfileData.fatherName = fatherName;
      if (motherName !== undefined) cleanProfileData.motherName = motherName;
      if (parentPhone !== undefined) cleanProfileData.parentPhone = parentPhone;
      if (houseAddress !== undefined) cleanProfileData.houseAddress = houseAddress;

      // 1. Update StudentProfile WITHOUT classId
      const updatedProfile = await tx.studentProfile.update({
        where: { id },
        data: cleanProfileData,
        include: {
          user: { select: { id: true, username: true, email: true, isActive: true } },
          parent: { include: { user: { select: { username: true } } } },
          enrollments: { include: { class: true, academicYear: true } }
        }
      });

      // 2. Update ParentProfile if parent attributes passed
      if (student.parentId && (fatherName || motherName || parentPhone)) {
        await tx.parentProfile.update({
          where: { id: student.parentId },
          data: {
            ...(fatherName ? { fatherName, guardianName: fatherName } : {}),
            ...(motherName ? { motherName } : {}),
            ...(parentPhone ? { phonePrimary: parentPhone } : {}),
          }
        });
      }

      // 3. Handle class assignment update inside StudentEnrollment
      if (classId) {
        let targetAcademicYearId = academicYearId;
        if (!targetAcademicYearId) {
          let activeYear = await tx.academicYear.findFirst({ where: { isActive: true } });
          if (!activeYear) activeYear = await tx.academicYear.findFirst({ orderBy: { startDate: 'desc' } });
          targetAcademicYearId = activeYear?.id;
        }

        if (targetAcademicYearId) {
          const existingEnrollment = await tx.studentEnrollment.findFirst({
            where: { studentId: id, academicYearId: targetAcademicYearId }
          });

          if (existingEnrollment) {
            await tx.studentEnrollment.update({
              where: { id: existingEnrollment.id },
              data: { classId }
            });
          } else {
            const count = await tx.studentEnrollment.count({ where: { classId } });
            await tx.studentEnrollment.create({
              data: {
                studentId: id,
                classId,
                academicYearId: targetAcademicYearId,
                rollNumber: String(count + 1)
              }
            });
          }
        }
      }

      // 4. Audit Log
      await tx.auditLog.create({
        data: {
          actorId: student.userId || 'system',
          entity: 'StudentProfile',
          entityId: id,
          action: 'UPDATE',
          newValue: { ...cleanProfileData, classId },
          ipAddress: '127.0.0.1'
        }
      });

      return updatedProfile;
    });
  }

  static async softDeleteStudent(id: string) {
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: { parent: true }
    });

    if (!student) return { success: true };

    const now = new Date();
    const parentId = student.parentId;

    await prisma.$transaction([
      prisma.leaveRequest.deleteMany({ where: { requesterUserId: student.userId } }),
      prisma.studentEnrollment.deleteMany({ where: { studentId: id } }),
      prisma.attendanceEntry.deleteMany({ where: { studentId: id } }),
      prisma.examResult.deleteMany({ where: { studentId: id } }),
      prisma.studentProfile.update({
        where: { id },
        data: { deletedAt: now, status: 'INACTIVE' }
      }),
      prisma.user.update({
        where: { id: student.userId },
        data: { deletedAt: now, isActive: false }
      })
    ]);

    if (parentId && student.parent) {
      const remainingActiveChildren = await prisma.studentProfile.count({
        where: { parentId, deletedAt: null }
      });
      if (remainingActiveChildren === 0) {
        await prisma.parentProfile.update({
          where: { id: parentId },
          data: { deletedAt: now }
        }).catch(() => {});
        await prisma.user.update({
          where: { id: student.parent.userId },
          data: { deletedAt: now, isActive: false }
        }).catch(() => {});
      }
    }

    return { success: true };
  }

  static async toggleStatus(id: string) {
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: { user: true }
    });
    if (!student) throw new AppError(404, 'NOT_FOUND_001', 'Student not found');

    const newIsActive = !student.user.isActive;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: student.userId },
        data: { isActive: newIsActive }
      }),
      prisma.studentProfile.update({
        where: { id },
        data: { status: newIsActive ? 'ACTIVE' : 'INACTIVE' }
      })
    ]);

    return { id, isActive: newIsActive, status: newIsActive ? 'ACTIVE' : 'INACTIVE' };
  }

  static async resetPassword(id: string, customPassword?: string, target: 'student' | 'parent' = 'student') {
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: {
        user: true,
        parent: { include: { user: true } }
      }
    });
    if (!student) throw new AppError(404, 'NOT_FOUND_001', 'Student not found');

    if (target === 'parent') {
      if (!student.parent || !student.parent.user) {
        throw new AppError(404, 'NOT_FOUND_001', 'No parent account linked to this student');
      }

      let parentPasswordPlain = customPassword?.trim() || generatePassword();
      if (!customPassword) {
        while (parentPasswordPlain === student.parent.user.username) parentPasswordPlain = generatePassword();
      }
      const parentPasswordHash = await bcrypt.hash(parentPasswordPlain, 12);

      await prisma.user.update({
        where: { id: student.parent.userId },
        data: { password: parentPasswordHash, mustChangePassword: true }
      });

      return {
        message: 'Parent credentials reset successfully',
        credentials: {
          parent: {
            username: student.parent.user.username,
            password: parentPasswordPlain
          }
        }
      };
    }

    // Default target === 'student'
    let studentPasswordPlain = customPassword?.trim() || generatePassword();
    if (!customPassword) {
      while (studentPasswordPlain === student.user.username) studentPasswordPlain = generatePassword();
    }
    const studentPasswordHash = await bcrypt.hash(studentPasswordPlain, 12);

    await prisma.user.update({
      where: { id: student.userId },
      data: { password: studentPasswordHash, mustChangePassword: true }
    });

    return {
      message: 'Student credentials reset successfully',
      credentials: {
        student: {
          username: student.user.username,
          password: studentPasswordPlain
        }
      }
    };
  }

  static async promoteStudents(payload: {
    targetAcademicYearId: string;
    promotions: Array<{
      studentId: string;
      action: 'PROMOTE' | 'REPEAT' | 'PASSED_OUT' | 'TRANSFERRED' | 'DROPPED_OUT';
      targetClassId?: string;
    }>;
  }) {
    const { targetAcademicYearId, promotions } = payload;
    if (!targetAcademicYearId || !Array.isArray(promotions) || promotions.length === 0) {
      throw new AppError(400, 'VALIDATION_001', 'Invalid promotion payload.');
    }

    return await prisma.$transaction(async (tx) => {
      const processed = [];
      for (const item of promotions) {
        const { studentId, action, targetClassId } = item;
        const student = await tx.studentProfile.findUnique({ where: { id: studentId } });
        if (!student) continue;

        if (action === 'PROMOTE') {
          if (!targetClassId) continue;
          await tx.studentProfile.update({
            where: { id: studentId },
            data: { status: 'ACTIVE' }
          });
          await tx.studentEnrollment.upsert({
            where: {
              studentId_academicYearId: {
                studentId,
                academicYearId: targetAcademicYearId
              }
            },
            create: {
              studentId,
              classId: targetClassId,
              academicYearId: targetAcademicYearId,
              rollNumber: '1',
              status: 'ACTIVE'
            },
            update: {
              classId: targetClassId,
              status: 'ACTIVE'
            }
          });
        } else if (action === 'REPEAT') {
          if (targetClassId) {
            await tx.studentEnrollment.upsert({
              where: {
                studentId_academicYearId: {
                  studentId,
                  academicYearId: targetAcademicYearId
                }
              },
              create: {
                studentId,
                classId: targetClassId,
                academicYearId: targetAcademicYearId,
                rollNumber: '1',
                status: 'REPEAT'
              },
              update: {
                classId: targetClassId,
                status: 'REPEAT'
              }
            });
          }
        } else if (action === 'PASSED_OUT') {
          await tx.studentProfile.update({
            where: { id: studentId },
            data: { status: 'GRADUATED' }
          });
        } else if (action === 'TRANSFERRED') {
          await tx.studentProfile.update({
            where: { id: studentId },
            data: { status: 'TRANSFERRED' }
          });
        } else if (action === 'DROPPED_OUT') {
          await tx.studentProfile.update({
            where: { id: studentId },
            data: { status: 'LEFT' }
          });
        }

        processed.push(studentId);
      }

      await tx.auditLog.create({
        data: {
          actorId: 'system',
          entity: 'StudentEnrollment',
          action: 'CREATE',
          newValue: { targetAcademicYearId, count: processed.length },
          ipAddress: '127.0.0.1'
        }
      });

      return { promotedCount: processed.length };
    });
  }
}
