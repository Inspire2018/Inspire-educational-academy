import { Request, Response } from 'express';
import { NotificationsService } from './notifications.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';

export class NotificationsController {
  static createNotification = catchAsync(async (req: any, res: Response) => {
    const notification = await NotificationsService.createNotification(req.body, req.user!.id);
    res.status(201).json(ApiResponse.success(notification, 'Notification created'));
  });

  static getNotifications = catchAsync(async (req: any, res: Response) => {
    const notifications = await NotificationsService.getActiveNotifications();
    res.status(200).json(ApiResponse.success(notifications, 'Notifications retrieved'));
  });

  static deactivateNotification = catchAsync(async (req: any, res: Response) => {
    const notification = await NotificationsService.deactivateNotification(req.params.id as string);
    res.status(200).json(ApiResponse.success(notification, 'Notification deactivated'));
  });
}
