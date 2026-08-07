import { Router } from 'express';
import { AttendanceController } from './attendance.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/', authorize(P.ATTENDANCE_MARK), AttendanceController.markAttendance);
router.get('/', authorize(P.ATTENDANCE_VIEW), AttendanceController.getAttendance);
router.get('/my', AttendanceController.getMyAttendance);
router.get('/course-summary', AttendanceController.getCourseSummary);
router.get('/course-detail', AttendanceController.getCourseDetail);
router.get('/today-status', AttendanceController.getTodayAttendanceStatus);
router.get('/report', AttendanceController.getMonthlyReport);
router.get('/official-report', AttendanceController.getOfficialReport);
router.post('/:id/lock', authorize(P.ATTENDANCE_UPDATE), AttendanceController.lockAttendance);

export default router;
