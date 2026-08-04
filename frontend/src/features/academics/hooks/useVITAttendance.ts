import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';

export function useCourseAttendanceSummary(studentId?: string) {
  return useQuery({
    queryKey: ['attendance-course-summary', studentId || 'default'],
    queryFn: async () => {
      const { data } = await apiClient.get('/attendance/course-summary', {
        params: studentId ? { studentId } : {}
      });
      return data.data;
    }
  });
}

export function useCourseAttendanceDetail(studentId?: string, classSubjectId?: string) {
  return useQuery({
    queryKey: ['attendance-course-detail', studentId, classSubjectId],
    queryFn: async () => {
      if (!studentId || !classSubjectId) return null;
      const { data } = await apiClient.get('/attendance/course-detail', {
        params: { studentId, classSubjectId }
      });
      return data.data;
    },
    enabled: !!studentId && !!classSubjectId
  });
}
