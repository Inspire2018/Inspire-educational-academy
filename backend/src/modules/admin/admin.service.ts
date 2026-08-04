import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { generateUniqueUsername, generatePassword } from '../auth/auth.service';
import bcrypt from 'bcrypt';
import { Role } from '@prisma/client';

export class AdminService {
  async getAdmins() {
    return prisma.user.findMany({
      where: { role: Role.ADMIN, deletedAt: null },
      select: {
        id: true,
        username: true,
        email: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAdmin(data: { email?: string }) {
    return await prisma.$transaction(async (tx) => {
      const username = await generateUniqueUsername('admin', 'user');
      let passwordPlain = generatePassword();
      while (passwordPlain === username) passwordPlain = generatePassword();
      const passwordHash = await bcrypt.hash(passwordPlain, 12);

      const user = await tx.user.create({
        data: {
          username,
          email: data.email || null,
          password: passwordHash,
          role: Role.ADMIN,
        },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        }
      });

      return {
        admin: user,
        credentials: {
          username,
          password: passwordPlain
        }
      };
    });
  }

  async toggleAdminStatus(adminId: string, currentUserId: string) {
    if (adminId === currentUserId) {
      throw new AppError(400, 'ADMIN_001', 'You cannot deactivate your own account.');
    }

    const target = await prisma.user.findUnique({ where: { id: adminId, role: Role.ADMIN } });
    if (!target) throw new AppError(404, 'NOT_FOUND_001', 'Admin not found');

    const updated = await prisma.user.update({
      where: { id: adminId },
      data: { isActive: !target.isActive },
      select: { id: true, username: true, isActive: true }
    });

    return updated;
  }

  async resetAdminPassword(adminId: string, currentUserId: string, customPassword?: string) {
    if (adminId === currentUserId) {
      throw new AppError(400, 'ADMIN_001', 'You cannot reset your own password from this screen. Use account settings instead.');
    }

    const target = await prisma.user.findUnique({ where: { id: adminId, role: Role.ADMIN } });
    if (!target) throw new AppError(404, 'NOT_FOUND_001', 'Admin not found');

    let newPasswordPlain = customPassword?.trim() || generatePassword();
    if (!customPassword) {
      while (newPasswordPlain === target.username) newPasswordPlain = generatePassword();
    }
    const passwordHash = await bcrypt.hash(newPasswordPlain, 12);

    await prisma.user.update({
      where: { id: adminId },
      data: { password: passwordHash, mustChangePassword: true }
    });

    return {
      message: 'Password reset successfully',
      credentials: {
        username: target.username,
        password: newPasswordPlain
      }
    };
  }

  async regenerateAdminUsername(adminId: string, currentUserId: string) {
    if (adminId === currentUserId) {
      throw new AppError(400, 'ADMIN_001', 'You cannot regenerate your own username from this screen.');
    }

    const target = await prisma.user.findUnique({ where: { id: adminId, role: Role.ADMIN } });
    if (!target) throw new AppError(404, 'NOT_FOUND_001', 'Admin not found');

    const newUsername = await generateUniqueUsername('admin', 'user');

    const updated = await prisma.user.update({
      where: { id: adminId },
      data: { username: newUsername },
      select: { id: true, username: true, email: true }
    });

    return updated;
  }

  async deleteAdmin(adminId: string, currentUserId: string) {
    if (adminId === currentUserId) {
      throw new AppError(400, 'ADMIN_001', 'You cannot delete your own account.');
    }

    const target = await prisma.user.findUnique({ where: { id: adminId, role: Role.ADMIN } });
    if (!target) throw new AppError(404, 'NOT_FOUND_001', 'Admin not found');

    const totalAdmins = await prisma.user.count({ where: { role: Role.ADMIN, deletedAt: null } });
    if (totalAdmins <= 1) {
      throw new AppError(400, 'ADMIN_002', 'Cannot delete the last remaining administrator.');
    }

    await prisma.user.delete({ where: { id: adminId } });
    return { success: true };
  }
}
