import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppRole } from '../permissions/roles';
import { AppError } from '../utils/AppError';

export interface AuthRequest extends Request {
  user?: { id: string; role: AppRole; email: string };
  jti?: string;
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'AUTH_004', 'Unauthorized. Token missing.'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as any;
    const userId = decoded.userId || decoded.sub || decoded.id;

    if (!userId) {
      return next(new AppError(401, 'AUTH_002', 'Invalid access token payload'));
    }

    req.user = { id: userId, role: decoded.role, email: decoded.email };
    req.jti = decoded.jti;
    next();
  } catch (error) {
    return next(new AppError(401, 'AUTH_002', 'Invalid or expired access token'));
  }
};
