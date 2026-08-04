import { Router } from 'express';
import { TeacherController } from './teacher.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.get('/',     authorize(P.TEACHER_VIEW),   TeacherController.getTeachers);
router.get('/:id',  authorize(P.TEACHER_VIEW),   TeacherController.getTeacherById);
router.post('/',    authorize(P.TEACHER_CREATE),  TeacherController.createTeacher);
router.put('/:id',  authorize(P.TEACHER_UPDATE),  TeacherController.updateTeacher);
router.delete('/:id', authorize(P.TEACHER_DELETE), TeacherController.deleteTeacher);
router.patch('/:id/toggle-status', authorize(P.TEACHER_UPDATE), TeacherController.toggleStatus);
router.post('/:id/reset-password', authorize(P.TEACHER_UPDATE), TeacherController.resetPassword);

export default router;
