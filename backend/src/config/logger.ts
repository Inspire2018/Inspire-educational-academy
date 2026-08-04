import winston from 'winston';
import 'winston-daily-rotate-file';
import { env } from './env';

// Enforce standard structure: Timestamp, Request ID, Correlation ID, User, Role, Module, Action, Entity, HTTP Method, Endpoint, HTTP Status, Execution Time
const structuredFormat = winston.format.printf(({ level, message, timestamp, ...meta }) => {
  return JSON.stringify({
    timestamp,
    level,
    message,
    reqId: meta.reqId || null,
    correlationId: meta.correlationId || null,
    user: meta.user || null,
    role: meta.role || null,
    module: meta.module || null,
    action: meta.action || null,
    entity: meta.entity || null,
    method: meta.method || null,
    endpoint: meta.endpoint || null,
    status: meta.status || null,
    executionTimeMs: meta.executionTimeMs || null,
    ...meta // Spread any remaining meta fields like stack trace
  });
});

const logFormat = winston.format.combine(
  winston.format.timestamp(),
  structuredFormat
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(
    (info) => {
      const parts = [
        `${info.timestamp} ${info.level}: ${info.message}`,
        info.reqId ? `[ReqID: ${info.reqId}]` : '',
        info.module ? `[Mod: ${info.module}]` : '',
        info.action ? `[Act: ${info.action}]` : '',
      ];
      return parts.filter(Boolean).join(' ');
    }
  )
);

const transportDailyRotateFile = new winston.transports.DailyRotateFile({
  filename: 'logs/application-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
});

export const logger = winston.createLogger({
  level: env.NODE_ENV === 'development' ? 'debug' : 'info',
  format: logFormat,
  transports: [
    transportDailyRotateFile,
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
  ],
});

if (env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat,
  }));
}
