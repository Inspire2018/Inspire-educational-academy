import { Router } from 'express';
import { DashboardController } from './dashboard.controller';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.get('/overview', DashboardController.getOverview);
// Kept as a compatibility alias for deployed clients; it is still restricted in the controller.
router.get('/stats', DashboardController.getOverview);

export default router;
