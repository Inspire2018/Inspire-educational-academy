import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';
import { ApiResponse } from '../utils/ApiResponse';
import { ZodError } from 'zod';
import { env } from '../config/env';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  const reqId = (req as any).reqId;
  const correlationId = req.headers['x-correlation-id'] || reqId;
  
  // Log the error
  logger.error({
    message: err.message || 'Internal Server Error',
    stack: err.stack,
    reqId,
    correlationId,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // Handle known AppErrors
  if (err instanceof AppError) {
    const response = ApiResponse.error(err.errorCode, err.message);
    if (env.NODE_ENV === 'development' && err.details) {
      (response as any).details = err.details;
    }
    return res.status(err.statusCode).json(response);
  }

  // Handle Prisma Unique Constraint Errors (e.g. Duplicate Username)
  if (err?.code === 'P2002' && (err?.meta?.target?.includes('username') || String(err?.meta?.target).includes('username'))) {
    const response = ApiResponse.error('CONFLICT_001', 'Username already exists. Please choose a different username.');
    return res.status(409).json(response);
  }

  // Handle Zod Validation Errors
  if (err instanceof ZodError) {
    const response = ApiResponse.error('VALIDATION_001', 'Validation failed');
    if (env.NODE_ENV === 'development') {
      (response as any).details = err.issues;
    }
    return res.status(400).json(response);
  }

  // Fallback for unexpected errors
  const response = ApiResponse.error('SERVER_001', 'Internal Server Error');
  if (env.NODE_ENV === 'development') {
    (response as any).details = err.message;
    (response as any).stack = err.stack;
  }
  
  return res.status(500).json(response);
};
