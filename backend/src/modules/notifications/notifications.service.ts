import { prisma } from '../../config/prisma';

export class NotificationsService {
  static async createNotification(data: any, currentUserId: string) {
    return prisma.notification.create({
      data: {
        title: data.title,
        message: data.message,
        type: data.type || 'GENERAL',
        createdById: currentUserId,
      }
    });
  }

  static async getActiveNotifications() {
    return prisma.notification.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 20
    });
  }

  static async deactivateNotification(id: string) {
    return prisma.notification.update({
      where: { id },
      data: { isActive: false }
    });
  }
}
