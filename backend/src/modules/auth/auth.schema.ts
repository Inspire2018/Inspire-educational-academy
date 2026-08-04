import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    username: z.string().min(1, 'Username is required'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

export const passwordSecuritySchema = z.string()
  .min(6, 'Password must be at least 6 characters')
  .max(50, 'Password must not exceed 50 characters');

export const changeCredentialsSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newUsername: z.string().optional().nullable().transform(v => (v && v.trim() !== '' ? v.trim() : undefined)),
    newPassword: z.string().optional().nullable().transform(v => (v && v.trim() !== '' ? v.trim() : undefined)),
  }).refine(data => !!data.newUsername || !!data.newPassword, {
    message: 'Either new username or new password must be provided',
    path: ['newUsername'],
  }),
});
