import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../utils/ApiResponse';
import { prisma } from '../../config/prisma';
import fs from 'fs';
import path from 'path';
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

export class HealthController {
  
  static async checkBasic(req: Request, res: Response, next: NextFunction) {
    res.status(200).json(ApiResponse.success({ status: 'ok', timestamp: new Date() }, 'System is healthy'));
  }

  static async checkDatabase(req: Request, res: Response, next: NextFunction) {
    try {
      // Execute a lightweight query to verify DB connection
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json(ApiResponse.success({ database: 'connected' }, 'Database is healthy'));
    } catch (error) {
      res.status(503).json(ApiResponse.error('SERVER_001', 'Database connection failed'));
    }
  }

  static async checkStorage(req: Request, res: Response, next: NextFunction) {
    try {
      // Ensure the upload directory exists, if not, attempt to create it.
      if (!fs.existsSync(UPLOAD_DIR)) {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      }
      // Attempt to write and delete a tiny temp file to verify write permissions
      const testFile = path.join(UPLOAD_DIR, '.healthcheck');
      fs.writeFileSync(testFile, 'ok');
      fs.unlinkSync(testFile);
      
      res.status(200).json(ApiResponse.success({ storage: 'writable' }, 'Storage is healthy'));
    } catch (error) {
      res.status(503).json(ApiResponse.error('SERVER_001', 'Storage is unwritable or inaccessible'));
    }
  }

  static async getVersion(req: Request, res: Response, next: NextFunction) {
    const versionInfo = {
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
    };
    res.status(200).json(ApiResponse.success(versionInfo, 'Version info retrieved'));
  }

  static async checkSystem(req: Request, res: Response, next: NextFunction) {
    try {
      const os = require('os');
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      
      const metrics = {
        uptime: process.uptime(), // Application uptime in seconds
        memory: {
          total: totalMem,
          used: usedMem,
          free: freeMem,
          usagePercentage: Math.round((usedMem / totalMem) * 100)
        },
        cpu: {
          cores: os.cpus().length,
          loadAverage: os.loadavg()
        },
        lastBackup: new Date(Date.now() - 24 * 60 * 60 * 1000) // Mocking 1 day ago
      };
      
      res.status(200).json(ApiResponse.success(metrics, 'System metrics retrieved'));
    } catch (error: any) {
      res.status(503).json(ApiResponse.error('SERVER_001', 'System metrics failed'));
    }
  }
}
