import { z } from 'zod';

export const SchoolSettingsSchema = z.object({
  schoolName: z.string().min(1, 'School name is required').optional(),
  schoolAddress: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email('Invalid email').optional().or(z.literal('')),
});

export const AcademicSettingsSchema = z.object({
  currentAcademicYear: z.string().optional(),
  attendanceThreshold: z.string().regex(/^\d+$/, 'Must be a number').optional(),
});

export const BrandingSettingsSchema = z.object({
  primaryColor: z.string().regex(/^#([0-9A-F]{3}){1,2}$/i, 'Invalid hex color').optional(),
  logoUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
});

export const EmailSettingsSchema = z.object({
  smtpHost: z.string().optional(),
  smtpPort: z.string().regex(/^\d+$/, 'Must be a port number').optional(),
  smtpUser: z.string().optional(),
  smtpPassword: z.string().optional(),
});

export const SecuritySettingsSchema = z.object({
  passwordMinLength: z.string().regex(/^\d+$/, 'Must be a number').optional(),
  sessionTimeout: z.string().regex(/^\d+$/, 'Must be a number').optional(),
});

export const SettingsSchemas: Record<string, z.ZodObject<any>> = {
  SCHOOL: SchoolSettingsSchema,
  ACADEMIC: AcademicSettingsSchema,
  BRANDING: BrandingSettingsSchema,
  EMAIL: EmailSettingsSchema,
  SECURITY: SecuritySettingsSchema,
};
