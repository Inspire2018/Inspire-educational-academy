export const appConfig = {
  jwt: {
    expiresIn: '1d', // Access token expiration
    refreshExpiresIn: '7d', // Refresh token expiration
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100, // per IP
  },
  attendance: {
    minPercentageForPromotion: 75,
  },
  marks: {
    minPercentageForPromotion: 40,
  },
  cache: {
    dashboardDurationSeconds: 60 * 5, // 5 minutes
    sessionDurationSeconds: 60 * 60 * 24, // 1 day
  },
  security: {
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 15,
  }
};
