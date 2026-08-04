import { Router } from 'express';
import { TeacherAttendanceController } from './teacher-attendance.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/', authorize(P.TEACHER_ATTENDANCE_MARK), TeacherAttendanceController.markAttendance);
router.get('/', authorize(P.TEACHER_ATTENDANCE_VIEW), TeacherAttendanceController.getAttendance);

export default router;
