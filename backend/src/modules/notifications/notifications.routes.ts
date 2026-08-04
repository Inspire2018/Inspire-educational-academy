import { Router } from 'express';
import { NotificationsController } from './notifications.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/', authorize(P.SYSTEM_MANAGE), NotificationsController.createNotification);
router.patch('/:id/deactivate', authorize(P.SYSTEM_MANAGE), NotificationsController.deactivateNotification);
router.get('/', NotificationsController.getNotifications); // All roles can view

export default router;
