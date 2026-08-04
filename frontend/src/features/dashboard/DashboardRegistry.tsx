import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { RoleDashboard } from './RoleDashboard';

export const DashboardDispatcher = () => {
  const { user } = useAuth();
  
  if (!user) return <div className="p-6">Please log in to view your dashboard.</div>;

  if (!['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'].includes(user.role)) {
    return <div className="p-6 text-red-500">No dashboard configured for role: {user.role}</div>;
  }

  return <RoleDashboard />;
};
