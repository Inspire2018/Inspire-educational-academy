import { Role } from '@prisma/client';

export const Roles = {
  ADMIN: Role.ADMIN,
  TEACHER: Role.TEACHER,
  STUDENT: Role.STUDENT,
  PARENT: Role.PARENT,
} as const;

export type AppRole = typeof Roles[keyof typeof Roles];
