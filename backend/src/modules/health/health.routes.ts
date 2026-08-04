import { Router } from 'express';
import { HealthController } from './health.controller';

const router = Router();

router.get('/', HealthController.checkBasic);
router.get('/database', HealthController.checkDatabase);
router.get('/storage', HealthController.checkStorage);
router.get('/version', HealthController.getVersion);
router.get('/system', HealthController.checkSystem);

export default router;
