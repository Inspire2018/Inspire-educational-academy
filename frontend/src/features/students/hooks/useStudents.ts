import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { studentKeys } from '../queries/studentKeys';

// API Fetchers
const fetchStudents = async (filters: Record<string, any>) => {
  const { data } = await apiClient.get('/students', { params: filters });
  return data.data; // our API response wraps in data: { success, data, message }
};

const fetchStudentById = async (id: string) => {
  const { data } = await apiClient.get(`/students/${id}`);
  return data.data;
};

// React Query Hooks
export function useStudents(filters: Record<string, any> = {}) {
  return useQuery({
    queryKey: studentKeys.list(filters),
    queryFn: () => fetchStudents(filters),
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: studentKeys.detail(id),
    queryFn: () => fetchStudentById(id),
    enabled: !!id,
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (newStudent: any) => {
      const { data } = await apiClient.post('/students', newStudent);
      return data.data;
    },
    onSuccess: () => {
      // Invalidate list queries so new data is fetched
      queryClient.invalidateQueries({ queryKey: studentKeys.lists() });
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      const { data: response } = await apiClient.put(`/students/${id}`, data);
      return response.data?.data ?? response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: studentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: studentKeys.detail(variables.id) });
    },
  });
}

export function useDeleteStudent() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/students/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.lists() });
    },
  });
}

export function useToggleStudentStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.patch(`/students/${id}/toggle-status`);
      return data.data;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: studentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: studentKeys.detail(id) });
    },
  });
}

export function useResetStudentPassword() {
  return useMutation({
    mutationFn: async (payload: string | { id: string; customPassword?: string; target?: 'student' | 'parent' }) => {
      const id = typeof payload === 'string' ? payload : payload.id;
      const customPassword = typeof payload === 'string' ? undefined : payload.customPassword;
      const target = typeof payload === 'string' ? 'student' : payload.target || 'student';
      const { data } = await apiClient.post(`/students/${id}/reset-password`, { customPassword, target });
      return data.data;
    },
  });
}
