import { Router } from 'express';
import { LeaveController } from './leave.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/', authorize(P.LEAVE_CREATE), LeaveController.submitLeaveRequest);
router.get('/', LeaveController.getLeaveRequests);    // All authenticated users
router.patch('/:id/status', authorize(P.LEAVE_APPROVE), LeaveController.updateLeaveStatus);

export default router;
