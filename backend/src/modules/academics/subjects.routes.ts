import { Router } from 'express';
import { SubjectsController } from './subjects.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/', authorize(P.SYSTEM_MANAGE), SubjectsController.createSubject);
router.get('/', SubjectsController.getSubjects);  // No auth needed - all roles can view

router.post('/assign-class', authorize(P.SYSTEM_MANAGE), SubjectsController.assignToClass);
router.delete('/class-subject/:classSubjectId', authorize(P.SYSTEM_MANAGE), SubjectsController.unmapFromClass);
router.post('/assign-teacher', authorize(P.SYSTEM_MANAGE), SubjectsController.assignTeacher);
router.get('/roster', SubjectsController.getRoster);
router.put('/:id', authorize(P.SYSTEM_MANAGE), SubjectsController.updateSubject);
router.delete('/:id', authorize(P.SYSTEM_MANAGE), SubjectsController.deleteSubject);

export default router;
