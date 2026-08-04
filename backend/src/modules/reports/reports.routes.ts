import { Router } from 'express';
import { ReportsController } from './reports.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.get('/student/:studentId', authorize(P.REPORTS_VIEW), ReportsController.getStudentReportCard);

export default router;
