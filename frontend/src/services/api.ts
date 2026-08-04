// Unified API client - single source of truth for all HTTP calls
// Uses 'accessToken' from localStorage (set by AuthContext.login)
// Handles token refresh automatically on 401

import { apiClient } from './apiClient';

export default apiClient;
