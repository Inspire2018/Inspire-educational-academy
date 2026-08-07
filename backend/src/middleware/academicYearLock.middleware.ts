import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export const checkAcademicYearLock = async (req: Request, res: Response, Next: NextFunction) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return Next();
  }

  try {
    const academicYearId = (req.body?.academicYearId || req.query?.academicYearId || req.params?.academicYearId) as string;

    if (academicYearId) {
      const ay = await prisma.academicYear.findUnique({ where: { id: academicYearId } });
      if (ay && (!ay.isActive || (ay as any).isLocked)) {
        return Next(new AppError(400, 'BAD_REQUEST_001', `Academic Year ${ay.name} is locked. Historical records are read-only.`));
      }
    }

    Next();
  } catch (error) {
    Next(error);
  }
};
