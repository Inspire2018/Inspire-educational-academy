import { Router } from 'express';
import { TimetableController } from './timetable.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/period', authorize(P.TIMETABLE_MANAGE), TimetableController.createPeriod);
router.delete('/period/:id', authorize(P.TIMETABLE_MANAGE), TimetableController.deletePeriod);
router.get('/class/:classId', TimetableController.getTimetableForClass);
router.get('/teacher/:teacherId', TimetableController.getTimetableForTeacher);

export default router;
