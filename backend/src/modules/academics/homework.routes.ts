import { Router } from 'express';
import { HomeworkController } from './homework.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createHomeworkSchema, updateHomeworkSchema } from './homework.schema';

const router = Router();

router.use(authenticate);

router.get('/', HomeworkController.getHomework);
router.post('/', validate(createHomeworkSchema), HomeworkController.createHomework);
router.put('/:id', validate(updateHomeworkSchema), HomeworkController.updateHomework);
router.delete('/:id', HomeworkController.deleteHomework);

export default router;
