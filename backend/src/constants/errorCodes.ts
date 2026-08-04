export const ErrorCodes = {
  // Authentication Errors
  AUTH_001: 'INVALID_CREDENTIALS',
  AUTH_002: 'TOKEN_EXPIRED',
  AUTH_003: 'TOKEN_INVALID',
  AUTH_004: 'UNAUTHORIZED',
  AUTH_005: 'ACCOUNT_LOCKED',
  
  // Authorization Errors
  RBAC_001: 'INSUFFICIENT_PERMISSIONS',
  
  // Validation Errors
  VALIDATION_001: 'VALIDATION_FAILED',
  
  // Bad Request
  BAD_REQUEST_001: 'BAD_REQUEST',
  
  // Business Logic
  BUSINESS_001: 'DUPLICATE_ENTRY',
  BUSINESS_002: 'INVALID_OPERATION',
  
  // Resource Errors
  NOT_FOUND_001: 'RESOURCE_NOT_FOUND',
  CONFLICT_001: 'RESOURCE_CONFLICT',
  
  // Admin Errors
  ADMIN_001: 'ADMIN_ERROR_1',
  ADMIN_002: 'ADMIN_ERROR_2',
  
  // Attendance Errors
  ATTENDANCE_001: 'ATTENDANCE_ERROR_1',
  
  // Server Errors
  SERVER_001: 'INTERNAL_SERVER_ERROR',
} as const;

export type ErrorCode = keyof typeof ErrorCodes;
