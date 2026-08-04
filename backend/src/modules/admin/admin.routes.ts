import { Router } from 'express';
import { adminController } from './admin.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions } from '../../permissions/permissions';

const router = Router();

// Protect all admin routes
router.use(authenticate);
router.use(authorize(Permissions.SYSTEM_MANAGE));

router.get('/', adminController.getAdmins);
router.post('/', adminController.createAdmin);
router.patch('/:id/toggle-status', adminController.toggleStatus);
router.post('/:id/reset-password', adminController.resetPassword);
router.post('/:id/regenerate-username', adminController.regenerateUsername);
router.delete('/:id', adminController.deleteAdmin);

export const adminRoutes = router;
