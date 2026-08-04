import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { teacherKeys } from '../queries/teacherKeys';

export function useTeachers(filters: Record<string, any> = {}) {
  const queryKey = teacherKeys.list(JSON.stringify(filters));
  return useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams(filters).toString();
      const { data } = await apiClient.get(`/teachers?${params}`);
      return data.data;
    },
  });
}

export function useTeacher(id: string) {
  return useQuery({
    queryKey: teacherKeys.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get(`/teachers/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useCreateTeacher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (teacherData: any) => {
      const { data } = await apiClient.post('/teachers', teacherData);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.lists() });
    },
  });
}

export function useUpdateTeacher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiClient.put(`/teachers/${id}`, data);
      return response.data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: teacherKeys.lists() });
    },
  });
}

export function useDeleteTeacher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/teachers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.lists() });
    },
  });
}

export function useToggleTeacherStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.patch(`/teachers/${id}/toggle-status`);
      return data.data;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.lists() });
      queryClient.invalidateQueries({ queryKey: teacherKeys.detail(id) });
    },
  });
}

export function useResetTeacherPassword() {
  return useMutation({
    mutationFn: async (payload: string | { id: string; customPassword?: string }) => {
      const id = typeof payload === 'string' ? payload : payload.id;
      const customPassword = typeof payload === 'string' ? undefined : payload.customPassword;
      const { data } = await apiClient.post(`/teachers/${id}/reset-password`, { customPassword });
      return data.data;
    },
  });
}
