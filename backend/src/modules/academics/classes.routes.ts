import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';
import { classesController } from './classes.controller';

const router = Router();
router.use(authenticate);
router.get('/academic-years', authorize(P.CLASS_VIEW), classesController.academicYears);
router.get('/', authorize(P.CLASS_VIEW), classesController.list);
router.post('/', authorize(P.CLASS_CREATE), classesController.create);
router.put('/enrollments/:studentId', authorize(P.STUDENT_UPDATE), classesController.enroll);
router.put('/:id', authorize(P.CLASS_UPDATE), classesController.update);
router.delete('/:id', authorize(P.CLASS_DELETE), classesController.delete);
export default router;
