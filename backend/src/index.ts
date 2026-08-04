import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { auditLogMiddleware } from './middleware/audit.middleware';
import { requestIdMiddleware } from './middleware/requestId.middleware';
import { logger } from './config/logger';
import { prisma } from './config/prisma';
import { appConfig } from './config/appConfig';
import healthRoutes from './modules/health/health.routes';
import authRoutes from './modules/auth/auth.routes';
import { studentRoutes } from './modules/student/student.routes';
import settingsRoutes from './modules/settings/settings.routes';
import teacherRoutes from './modules/teacher/teacher.routes';
import subjectsRoutes from './modules/academics/subjects.routes';
import timetableRoutes from './modules/academics/timetable.routes';
import attendanceRoutes from './modules/academics/attendance.routes';
import leaveRoutes from './modules/academics/leave.routes';
import examRoutes from './modules/academics/exam.routes';
import { adminRoutes } from './modules/admin/admin.routes';
import teacherAttendanceRoutes from './modules/academics/teacher-attendance.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import reportsRoutes from './modules/reports/reports.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import classesRoutes from './modules/academics/classes.routes';
import homeworkRoutes from './modules/academics/homework.routes';
import calendarRoutes from './modules/academics/calendar.routes';


const app = express();

// Security Headers
app.use(helmet());

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(compression());

// Request ID injection (single source of truth)
app.use(requestIdMiddleware);
app.use(morgan('dev', {
  stream: { write: (message) => logger.info(message.trim()) }
}));

if (env.NODE_ENV !== 'production') {
  logger.warn('Rate limiting is disabled in development mode');
}

const limiter = env.NODE_ENV !== 'production'
  ? (req: any, res: any, next: any) => next()
  : rateLimit({
      windowMs: appConfig.rateLimit.windowMs,
      max: appConfig.rateLimit.maxRequests,
      standardHeaders: true,
      legacyHeaders: false,
    });
app.use('/api', limiter);

// API Routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use(auditLogMiddleware); // Audit logs for anything below (mutations)
app.use('/api/v1/students', studentRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/teachers', teacherRoutes);
app.use('/api/v1/classes', classesRoutes);
app.use('/api/v1/subjects', subjectsRoutes);
app.use('/api/v1/timetable', timetableRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/leave', leaveRoutes);
app.use('/api/v1/exams', examRoutes);
app.use('/api/v1/homework', homeworkRoutes);
app.use('/api/v1/calendar', calendarRoutes);
app.use('/api/v1/admins', adminRoutes);
app.use('/api/v1/teacher-attendance', teacherAttendanceRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

import { AppError } from './utils/AppError';

// 404 Fallback Handler
app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND_001', `Route not found: ${req.method} ${req.originalUrl}`));
});

// Global Error Handler
app.use(errorHandler);

const PORT = env.PORT || 5000;

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected successfully');
    
    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    // Graceful Shutdown
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        console.log('HTTP server closed.');
        await prisma.$disconnect();
        console.log('Database disconnected.');
        process.exit(0);
      });
      
      // Force shutdown after 10 seconds if graceful close fails
      setTimeout(() => {
        console.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    console.error('❌ Failed to connect to the database:', error);
    process.exit(1);
  }
}

bootstrap();
