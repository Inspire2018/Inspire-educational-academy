import api from '../../../services/api';

export const adminApi = {
  getAdmins: async (filters: any = {}) => {
    const response = await api.get('/admins', { params: filters });
    return response.data.data;
  },

  createAdmin: async (data: any) => {
    const response = await api.post('/admins', data);
    return response.data.data;
  },

  toggleStatus: async (id: string) => {
    const response = await api.patch(`/admins/${id}/toggle-status`);
    return response.data.data;
  },

  resetPassword: async (payload: string | { id: string; customPassword?: string }) => {
    const id = typeof payload === 'string' ? payload : payload.id;
    const customPassword = typeof payload === 'string' ? undefined : payload.customPassword;
    const response = await api.post(`/admins/${id}/reset-password`, { customPassword });
    return response.data.data;
  },

  deleteAdmin: async (id: string) => {
    const response = await api.delete(`/admins/${id}`);
    return response.data;
  }
};
