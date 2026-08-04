import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';

export const settingKeys = {
  all: ['settings'] as const,
  grouped: () => [...settingKeys.all, 'grouped'] as const,
};

const fetchSettings = async () => {
  const { data } = await apiClient.get('/settings');
  return data.data; // returns grouped settings: { SCHOOL: { name: '...' }, SYSTEM: { ... } }
};

export function useSettings() {
  return useQuery({
    queryKey: settingKeys.grouped(),
    queryFn: fetchSettings,
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ category, updates }: { category: string; updates: Record<string, string> }) => {
      const { data } = await apiClient.patch(`/settings/${category}`, updates);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingKeys.grouped() });
    },
  });
}

export function useChangeCredentials() {
  return useMutation({
    mutationFn: async (credentials: any) => {
      const { data } = await apiClient.post('/auth/change-credentials', credentials);
      return data;
    },
  });
}
