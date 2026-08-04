import { z } from 'zod';

export const createHomeworkSchema = z.object({
  body: z.object({
    classId: z.string().min(1, 'Class is required'),
    classSubjectId: z.string().optional().nullable(),
    title: z.string().min(1, 'Title is required').max(200, 'Title must not exceed 200 characters'),
    description: z.string().min(1, 'Description is required'),
    submissionDate: z.string().min(1, 'Submission date is required'),
  })
});

export const updateHomeworkSchema = z.object({
  body: z.object({
    classId: z.string().optional(),
    classSubjectId: z.string().optional().nullable(),
    title: z.string().min(1).max(200).optional(),
    description: z.string().min(1).optional(),
    submissionDate: z.string().optional(),
  })
});
