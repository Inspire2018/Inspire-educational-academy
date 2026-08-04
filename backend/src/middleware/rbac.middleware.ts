import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { PermissionType } from '../permissions/permissions';
import { hasPermission } from '../permissions/ability';
import { AppRole } from '../permissions/roles';

export const authorize = (permission: PermissionType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // req.user must be populated by auth.middleware.ts beforehand
    const userRole = (req as any).user?.role as AppRole;

    if (!userRole) {
      return next(new AppError(401, 'AUTH_004', 'Unauthorized. User role not found.'));
    }

    if (!hasPermission(userRole, permission)) {
      return next(new AppError(403, 'RBAC_001', `Insufficient permissions. Requires: ${permission}`));
    }

    next();
  };
};
