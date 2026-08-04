import { z } from 'zod';

export const createTeacherSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  qualification: z.string().optional(),
  experience: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  address: z.string().optional(),
  joiningDate: z.string(), // ISO date string
});

export const updateTeacherSchema = createTeacherSchema.partial().extend({
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'RESIGNED', 'RETIRED']).optional(),
});
