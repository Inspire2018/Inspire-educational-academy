import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { AuditAction, Role } from '@prisma/client';

export async function generateUniqueUsername(firstName?: any, lastName?: any, dbClient?: any): Promise<string> {
  let client = dbClient;
  let f = 'user';
  let l = 'acc';

  if (typeof firstName === 'string') {
    f = firstName;
  } else if (firstName && typeof firstName === 'object' && !dbClient) {
    client = firstName;
  }

  if (typeof lastName === 'string') {
    l = lastName;
  } else if (lastName && typeof lastName === 'object' && !dbClient) {
    client = lastName;
  }

  const cleanFirst = f.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanLast = l.toLowerCase().replace(/[^a-z0-9]/g, '');
  const targetClient = client || prisma;

  let username = '';
  let exists = true;
  let attempts = 0;

  while (exists && attempts < 50) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    username = `${cleanFirst || 'user'}${cleanLast.slice(0, 1) || 'a'}${randomNum}`;
    
    // Check against ALL existing accounts in database (STUDENT, PARENT, TEACHER, ADMIN)
    const existing = await targetClient.user.findFirst({
      where: {
        username: { equals: username, mode: 'insensitive' }
      }
    });

    if (!existing) {
      exists = false;
    }
    attempts++;
  }

  return username;
}

export function generatePassword(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

export function generateAdmissionNumber(year: number, sequence?: number): string {
  if (sequence !== undefined) {
    return `INS-${year}-${String(sequence).padStart(4, '0')}`;
  }
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `ADM${year}${randomNum}`;
}

export function validatePassword(password: string, username?: string): string[] {
  const errors: string[] = [];
  if (password.length < 8) errors.push('Password must be at least 8 characters long');
  if (password.length > 20) errors.push('Password must not exceed 20 characters');
  if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('Password must contain at least one number');
  if (/\s/.test(password)) errors.push('Password cannot contain spaces');
  if (username && password.toLowerCase().includes(username.toLowerCase())) {
    errors.push('Password cannot contain the username');
  }
  return errors;
}

export function validateUsername(username: string): string[] {
  const errors: string[] = [];
  if (username.length < 3) errors.push('Username must be at least 3 characters long');
  if (username.length > 30) errors.push('Username must not exceed 30 characters');
  if (!/^[a-zA-Z0-9_.]+$/.test(username)) {
    errors.push('Username can only contain letters, numbers, underscores, and dots');
  }
  return errors;
}

export class AuthService {
  private static async logAuthEvent(userId: string, actionDesc: string, ipAddress: string, userAgent: string) {
    await prisma.auditLog.create({
      data: {
        actorId: userId,
        entity: 'Authentication',
        action: AuditAction.LOGIN,
        newValue: { event: actionDesc },
        ipAddress,
        userAgent,
      }
    });
  }

  async login(username: string, password: string, ipAddress: string = 'unknown', userAgent: string = 'unknown') {
    const cleanUsername = username ? username.trim() : '';

    const user = await prisma.user.findFirst({
      where: {
        username: { equals: cleanUsername, mode: 'insensitive' },
      },
      include: {
        studentProfile: {
          include: {
            enrollments: {
              include: { class: true }
            }
          }
        },
        teacherProfile: true,
        parentProfile: {
          include: {
            students: {
              include: {
                enrollments: {
                  include: { class: true }
                }
              }
            }
          }
        }
      }
    });

    // 1. If user is deleted or does not exist, completely deny access
    if (!user || user.deletedAt) {
      throw new AppError(401, 'AUTH_001', 'Invalid username or password');
    }

    // 2. If user account is deactivated by admin, return clear explicit error message
    if (!user.isActive) {
      throw new AppError(403, 'AUTH_004', 'Your account has been deactivated by the Administrator. Please contact your Class Teacher or Administrator.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesRemaining = Math.ceil((user.lockedUntil.getTime() - Date.now()) / (60 * 1000));
      throw new AppError(423, 'AUTH_002', `Account is locked due to too many failed login attempts. Try again in ${minutesRemaining} minutes.`);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      const newFailedAttempts = user.failedLoginAttempts + 1;
      const updateData: any = { failedLoginAttempts: newFailedAttempts };

      if (newFailedAttempts >= 5) {
        updateData.lockedUntil = new Date(Date.now() + 30 * 60 * 1000);
      }

      await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });

      if (newFailedAttempts >= 5) {
        throw new AppError(423, 'AUTH_002', 'Account has been locked for 30 minutes due to 5 consecutive failed login attempts.');
      }

      throw new AppError(401, 'AUTH_001', `Invalid username or password. ${5 - newFailedAttempts} attempts remaining.`);
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    const payload = {
      sub: user.id,
      userId: user.id,
      username: user.username,
      role: user.role,
      tokenType: 'ACCESS' as const,
    };

    const accessToken = jwt.sign(payload, env.JWT_SECRET, { expiresIn: '1d' });
    const refreshToken = jwt.sign(
      { userId: user.id, tokenType: 'REFRESH' as const },
      env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    if ((prisma as any).refreshToken) {
      await (prisma as any).refreshToken.create({
        data: {
          userId: user.id,
          token: refreshToken,
          expiresAt,
        },
      });
    }

    await AuthService.logAuthEvent(user.id, 'User Login', ipAddress, userAgent);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        studentProfile: user.studentProfile,
        teacherProfile: user.teacherProfile,
        parentProfile: user.parentProfile,
      },
    };
  }

  async refresh(refreshTokenStr: string, ipAddress: string = 'unknown', userAgent: string = 'unknown') {
    let decoded: any;
    try {
      decoded = jwt.verify(refreshTokenStr, env.JWT_REFRESH_SECRET);
    } catch (err) {
      throw new AppError(401, 'AUTH_003', 'Invalid or expired refresh token');
    }

    if (decoded.tokenType !== 'REFRESH') {
      throw new AppError(401, 'AUTH_003', 'Invalid token type');
    }

    let storedToken: any = null;
    if ((prisma as any).refreshToken) {
      storedToken = await (prisma as any).refreshToken.findUnique({
        where: { token: refreshTokenStr },
        include: { user: true },
      });
    }

    if (storedToken) {
      if (storedToken.isRevoked || storedToken.expiresAt < new Date()) {
        await (prisma as any).refreshToken.updateMany({
          where: { userId: decoded.userId },
          data: { isRevoked: true },
        });
        throw new AppError(401, 'AUTH_003', 'Refresh token is invalid or has been revoked');
      }

      await (prisma as any).refreshToken.update({
        where: { id: storedToken.id },
        data: { isRevoked: true },
      });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || user.deletedAt) throw new AppError(401, 'AUTH_003', 'User not found');
    if (!user.isActive) throw new AppError(403, 'AUTH_004', 'Your account has been deactivated by the Administrator.');

    const newPayload = {
      userId: user.id,
      username: user.username,
      role: user.role,
      tokenType: 'ACCESS' as const,
    };

    const newAccessToken = jwt.sign(newPayload, env.JWT_SECRET, { expiresIn: '1d' });
    const newRefreshToken = jwt.sign(
      { userId: user.id, tokenType: 'REFRESH' as const },
      env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    if ((prisma as any).refreshToken) {
      await (prisma as any).refreshToken.create({
        data: {
          userId: user.id,
          token: newRefreshToken,
          expiresAt,
        },
      });
    }

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  async logout(userId: string, jti: string, ipAddress: string = 'unknown', userAgent: string = 'unknown') {
    if ((prisma as any).refreshToken) {
      await (prisma as any).refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
      });
    }

    await AuthService.logAuthEvent(userId, 'User Logout', ipAddress, userAgent);

    return { message: 'Logged out successfully' };
  }

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        role: true,
        mustChangePassword: true,
        isActive: true,
        deletedAt: true,
        createdAt: true,
        studentProfile: {
          include: {
            enrollments: {
              include: { class: true }
            }
          }
        },
        teacherProfile: true,
        parentProfile: {
          include: {
            students: {
              include: {
                enrollments: {
                  include: { class: true }
                }
              }
            }
          }
        }
      },
    });

    if (!user || user.deletedAt) {
      throw new AppError(404, 'NOT_FOUND_001', 'User not found');
    }

    if (!user.isActive) {
      throw new AppError(403, 'AUTH_004', 'Your account has been deactivated by the Administrator.');
    }

    return user;
  }

  async changeCredentials(userId: string, currentPassword: string, newUsername?: string, newPassword?: string, ipAddress: string = 'unknown', userAgent: string = 'unknown') {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt) throw new AppError(404, 'NOT_FOUND_001', 'User not found');
    if (!user.isActive) throw new AppError(403, 'AUTH_004', 'Your account has been deactivated by the Administrator.');

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new AppError(400, 'AUTH_001', 'Current password is incorrect');
    }

    const updates: any = { mustChangePassword: false };
    const events: string[] = [];

    if (newUsername && newUsername.trim() && newUsername.trim().toLowerCase() !== user.username.toLowerCase()) {
      const trimmedName = newUsername.trim();
      const existing = await prisma.user.findFirst({
        where: {
          username: { equals: trimmedName, mode: 'insensitive' },
          id: { not: userId }
        }
      });
      if (existing) throw new AppError(409, 'CONFLICT_001', 'Username already exists. Please choose a different username.');

      updates.username = trimmedName;
      events.push('Username Changed');
    }

    if (newPassword && newPassword.trim()) {
      const trimmedPass = newPassword.trim();
      const isSame = await bcrypt.compare(trimmedPass, user.password);
      if (isSame) throw new AppError(400, 'VALIDATION_001', 'New password cannot be the same as current password');

      updates.password = await bcrypt.hash(trimmedPass, 12);
      events.push('Password Changed');
    }

    await prisma.user.update({ where: { id: userId }, data: updates });

    for (const event of events) {
      await AuthService.logAuthEvent(userId, event, ipAddress, userAgent);
    }

    return { message: 'Account credentials updated successfully' };
  }
}
