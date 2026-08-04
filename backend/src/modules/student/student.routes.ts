import { Router } from 'express';
import { StudentController } from './student.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { Permissions as P } from '../../permissions/permissions';

export const studentRoutes = Router();

// Protect all student routes
studentRoutes.use(authenticate);

studentRoutes.post(
  '/',
  authorize(P.STUDENT_CREATE),
  StudentController.createStudent
);

studentRoutes.get(
  '/',
  authorize(P.STUDENT_VIEW),
  StudentController.getStudents
);

studentRoutes.get(
  '/:id',
  authorize(P.STUDENT_VIEW),
  StudentController.getStudentById
);

studentRoutes.put(
  '/:id',
  authorize(P.STUDENT_UPDATE),
  StudentController.updateStudent
);

studentRoutes.delete(
  '/:id',
  authorize(P.STUDENT_DELETE),
  StudentController.softDeleteStudent
);

studentRoutes.patch(
  '/:id/toggle-status',
  authorize(P.STUDENT_UPDATE),
  StudentController.toggleStatus
);

studentRoutes.post(
  '/:id/reset-password',
  authorize(P.STUDENT_UPDATE),
  StudentController.resetPassword
);

studentRoutes.post(
  '/promote',
  authorize(P.STUDENT_UPDATE),
  StudentController.promoteStudents
);

