import { Router } from 'express';
import { ExamController } from './exam.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

const router = Router();

router.use(authenticate);

router.post('/grading', authorize(P.EXAM_CREATE), ExamController.createGradingScheme);
router.get('/grading', authorize(P.EXAM_VIEW), ExamController.getGradingSchemes);

router.post('/', authorize(P.EXAM_CREATE), ExamController.createExam);
router.get('/', authorize(P.EXAM_VIEW), ExamController.getExams);
router.put('/:id', authorize(P.EXAM_CREATE), ExamController.updateExam);
router.delete('/:id', authorize(P.EXAM_CREATE), ExamController.deleteExam);

router.post('/subject', authorize(P.EXAM_CREATE), ExamController.addExamSubject);
router.delete('/subject/:id', authorize(P.EXAM_CREATE), ExamController.deleteExamSubject);

router.post('/marks', ExamController.enterMarks);
router.get('/class-marks', authorize(P.EXAM_VIEW), ExamController.getClassMarkSheet);
router.get('/report-card', authorize(P.EXAM_VIEW), ExamController.getReportCard);

export default router;
