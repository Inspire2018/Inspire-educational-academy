import { Router } from 'express';
import { SettingsController } from './settings.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();
const controller = new SettingsController();

// All settings operations should typically be restricted to ADMIN
router.use(authenticate);

router.get('/', authorize(P.SETTINGS_VIEW), controller.getSettings);
router.patch('/:category', authorize(P.SETTINGS_MANAGE), controller.updateSettings);

export default router;
