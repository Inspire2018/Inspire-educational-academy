import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { generateUniqueUsername, generatePassword } from '../auth/auth.service';
import bcrypt from 'bcrypt';
import { Role } from '@prisma/client';

export class TeacherService {
  async getTeachers(filters: any = {}) {
    let where: any = { deletedAt: null };

    if (filters.statusFilter === 'deleted' || filters.isDeleted === 'true') {
      where = { deletedAt: { not: null } };
    } else if (filters.statusFilter === 'all' || filters.isDeleted === 'all') {
      where = {};
    }

    if (filters.search) {
      where.OR = [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { employeeId: { contains: filters.search, mode: 'insensitive' } },
        { department: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.teacherProfile.findMany({
      where,
      include: {
        user: { select: { username: true, email: true, isActive: true } },
        classesManaged: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTeacherById(id: string) {
    return prisma.teacherProfile.findUnique({
      where: { id },
      include: {
        user: { select: { username: true, email: true, isActive: true } },
        classesManaged: { select: { id: true, name: true } },
      },
    });
  }

  async createTeacher(data: any) {
    return await prisma.$transaction(async (tx) => {
      // Validate phone uniqueness
      const phoneVal = data.phone?.trim() || null;
      if (phoneVal) {
        const existingPhone = await tx.teacherProfile.findFirst({
          where: { phone: phoneVal }
        });
        if (existingPhone) {
          throw new AppError(400, 'CONFLICT_001', `Phone number "${phoneVal}" is already registered to another teacher (${existingPhone.firstName} ${existingPhone.lastName}).`);
        }
      }

      // Validate email uniqueness
      const emailVal = data.email?.trim() || null;
      if (emailVal) {
        const existingEmail = await tx.user.findFirst({
          where: { email: emailVal }
        });
        if (existingEmail) {
          throw new AppError(400, 'CONFLICT_001', `Email address "${emailVal}" is already registered to another account.`);
        }
      }

      // Validate class availability
      if (data.classId) {
        const targetClass = await tx.class.findUnique({
          where: { id: data.classId },
          include: { teacher: true }
        });
        if (!targetClass) {
          throw new AppError(400, 'VALIDATION_001', 'Selected class does not exist.');
        }
        if (targetClass.teacherId) {
          throw new AppError(400, 'CONFLICT_001', `Class "${targetClass.name}" is already allotted to Class Teacher ${targetClass.teacher?.firstName} ${targetClass.teacher?.lastName}.`);
        }
      }

      // 1. Generate credentials
      const username = await generateUniqueUsername(data.firstName, data.lastName, tx);
      let passwordPlain = generatePassword();
      while (passwordPlain === username) passwordPlain = generatePassword();
      const passwordHash = await bcrypt.hash(passwordPlain, 12);

      // 2. Generate employee ID
      const employeeId = `T${new Date().getFullYear()}${Math.floor(1000 + Math.random() * 9000)}`;

      // 3. Create User account
      const user = await tx.user.create({
        data: {
          username,
          email: emailVal,
          password: passwordHash,
          role: Role.TEACHER,
        }
      });

      // 4. Create Teacher Profile
      const teacher = await tx.teacherProfile.create({
        data: {
          userId: user.id,
          employeeId,
          firstName: data.firstName,
          lastName: data.lastName,
          email: emailVal,
          phone: phoneVal,
          department: data.department,
          designation: data.designation,
          qualification: data.qualification,
          experience: data.experience,
          address: data.address,
          joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
          status: 'ACTIVE',
        },
        include: { user: { select: { username: true, email: true, isActive: true } } },
      });

      // 5. Assign as Class Teacher if classId provided
      if (data.classId) {
        await tx.class.update({
          where: { id: data.classId },
          data: { teacherId: teacher.id }
        });
      }

      return {
        ...teacher,
        credentials: {
          username,
          password: passwordPlain
        }
      };
    });
  }

  async updateTeacher(id: string, data: any) {
    return await prisma.$transaction(async (tx) => {
      const updateData: any = {
        firstName: data.firstName,
        lastName: data.lastName,
        department: data.department,
        designation: data.designation,
        qualification: data.qualification,
        experience: data.experience,
        address: data.address,
        status: data.status,
      };

      // Validate phone uniqueness (excluding this teacher)
      if (data.phone) {
        const phoneVal = data.phone.trim();
        const existingPhone = await tx.teacherProfile.findFirst({
          where: { phone: phoneVal, NOT: { id } }
        });
        if (existingPhone) {
          throw new AppError(400, 'CONFLICT_001', `Phone number "${phoneVal}" is already registered to another teacher (${existingPhone.firstName} ${existingPhone.lastName}).`);
        }
        updateData.phone = phoneVal;
      }

      if (data.joiningDate) {
        updateData.joiningDate = new Date(data.joiningDate);
      }

      // Validate email uniqueness (excluding this teacher's user)
      if (data.email) {
        const emailVal = data.email.trim();
        const currentTeacher = await tx.teacherProfile.findUnique({ where: { id } });
        const existingEmail = await tx.user.findFirst({
          where: { email: emailVal, NOT: { id: currentTeacher?.userId } }
        });
        if (existingEmail) {
          throw new AppError(400, 'CONFLICT_001', `Email address "${emailVal}" is already registered to another account.`);
        }
        updateData.email = emailVal;
        updateData.user = { update: { email: emailVal } };
      }

      const updatedTeacher = await tx.teacherProfile.update({
        where: { id },
        data: updateData,
        include: { user: { select: { username: true, email: true, isActive: true } } },
      });

      // Handle Class Teacher Allotment Update
      if (data.classId !== undefined) {
        // Clear any existing class assignment for this teacher
        await tx.class.updateMany({
          where: { teacherId: id },
          data: { teacherId: null }
        });

        if (data.classId) {
          const targetClass = await tx.class.findUnique({
            where: { id: data.classId },
            include: { teacher: true }
          });

          if (targetClass && targetClass.teacherId && targetClass.teacherId !== id) {
            throw new AppError(400, 'CONFLICT_001', `Class "${targetClass.name}" is already allotted to Class Teacher ${targetClass.teacher?.firstName} ${targetClass.teacher?.lastName}.`);
          }

          await tx.class.update({
            where: { id: data.classId },
            data: { teacherId: id }
          });
        }
      }

      return updatedTeacher;
    });
  }

  async deleteTeacher(id: string) {
    const teacher = await prisma.teacherProfile.findUnique({ where: { id } });
    if (!teacher) return { success: true };

    const now = new Date();

    await prisma.$transaction([
      prisma.leaveRequest.deleteMany({ where: { requesterUserId: teacher.userId } }),
      prisma.teacherAttendance.deleteMany({ where: { teacherId: id } }),
      prisma.subjectTeacher.deleteMany({ where: { teacherId: id } }),
      prisma.class.updateMany({ where: { teacherId: id }, data: { teacherId: null } }),
      prisma.teacherProfile.update({
        where: { id },
        data: { deletedAt: now, status: 'INACTIVE' }
      }),
      prisma.user.update({
        where: { id: teacher.userId },
        data: { deletedAt: now, isActive: false }
      })
    ]);

    return { success: true };
  }

  async toggleTeacherStatus(id: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id },
      include: { user: true }
    });
    if (!teacher) throw new Error('Teacher not found');

    const newIsActive = !teacher.user.isActive;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: teacher.userId },
        data: { isActive: newIsActive }
      }),
      prisma.teacherProfile.update({
        where: { id },
        data: { status: newIsActive ? 'ACTIVE' : 'INACTIVE' }
      })
    ]);

    return { id, isActive: newIsActive, status: newIsActive ? 'ACTIVE' : 'INACTIVE' };
  }

  async resetTeacherPassword(id: string, customPassword?: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id },
      include: { user: true }
    });
    if (!teacher) throw new Error('Teacher not found');

    let newPasswordPlain = customPassword?.trim() || generatePassword();
    if (!customPassword) {
      while (newPasswordPlain === teacher.user.username) newPasswordPlain = generatePassword();
    }
    const passwordHash = await bcrypt.hash(newPasswordPlain, 12);

    await prisma.user.update({
      where: { id: teacher.userId },
      data: { password: passwordHash, mustChangePassword: true }
    });

    return {
      message: 'Teacher password reset successfully',
      credentials: {
        username: teacher.user.username,
        password: newPasswordPlain
      }
    };
  }
}
