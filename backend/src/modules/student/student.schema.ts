import { z } from 'zod';
import { BloodGroup, Gender } from '@prisma/client';

export const createStudentSchema = z.object({
  body: z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email format").optional(),
    dateOfBirth: z.string().datetime("Must be a valid ISO date string"),
    gender: z.nativeEnum(Gender),
    bloodGroup: z.nativeEnum(BloodGroup).optional(),
    admissionDate: z.string().datetime("Must be a valid ISO date string").optional(),
    
    fatherName: z.string().min(2),
    motherName: z.string().optional(),
    parentPhone: z.string().min(10),
    houseAddress: z.string().min(5),
    aadhaarNumber: z.string().optional(),
    previousClass: z.string().optional(),
    previousResult: z.enum(['PASS', 'FAIL', 'DROPOUT', 'DISCONTINUED']).optional(),
  }),
});

export const updateStudentSchema = z.object({
  params: z.object({
    id: z.string(),
  }),
  body: z.object({
    firstName: z.string().min(2).optional(),
    lastName: z.string().min(1).optional(),
    email: z.string().email().optional(),
    dateOfBirth: z.string().datetime().optional(),
    gender: z.nativeEnum(Gender).optional(),
    bloodGroup: z.nativeEnum(BloodGroup).optional(),
    fatherName: z.string().min(2).optional(),
    motherName: z.string().optional(),
    parentPhone: z.string().min(10).optional(),
    houseAddress: z.string().min(5).optional(),
    aadhaarNumber: z.string().optional(),
    previousClass: z.string().optional(),
    previousResult: z.enum(['PASS', 'FAIL', 'DROPOUT', 'DISCONTINUED']).optional(),
  }),
});
