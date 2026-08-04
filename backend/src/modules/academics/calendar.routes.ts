import { Router } from 'express';
import { CalendarController } from './calendar.controller';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', CalendarController.getCalendar);
router.get('/academic-years', CalendarController.getAcademicYears);
router.post('/academic-years', CalendarController.createAcademicYear);
router.put('/academic-years/:id', CalendarController.updateAcademicYear);
router.patch('/academic-years/:id/activate', CalendarController.activateAcademicYear);
router.get('/date', CalendarController.getCalendarDate);
router.post('/date', CalendarController.upsertCalendarDate);

export default router;
