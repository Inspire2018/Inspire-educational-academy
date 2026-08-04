import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuditAction } from '@prisma/client';

export const auditLogMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const originalSend = res.send;

  res.send = function (body) {
    res.send = originalSend;

    // Only log write operations
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      // Execute logging asynchronously to not block the response
      setTimeout(async () => {
        try {
          const actorId = (req as any).user?.id || null;
          
          let entity = req.baseUrl.split('/').pop() || 'system';
          let action: AuditAction = AuditAction.UPDATE;
          
          if (req.method === 'POST') action = AuditAction.CREATE;
          if (req.method === 'DELETE') action = AuditAction.DELETE;

          // Mask sensitive body fields
          const safeBody = { ...req.body };
          if (safeBody.password) safeBody.password = '***';
          if (safeBody.oldPassword) safeBody.oldPassword = '***';

          await prisma.auditLog.create({
            data: {
              actorId,
              action,
              entity,
              newValue: safeBody,
              ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
              userAgent: req.headers['user-agent'] || null
            }
          });
        } catch (error) {
          console.error('Audit Log Error:', error);
        }
      }, 0);
    }

    return res.send(body);
  };

  next();
};
