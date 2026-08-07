import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useAuth } from '../../../contexts/AuthContext';
import { Calendar, Plus, Edit3, Loader2, X, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export const AcademicYearsPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '2026–2027',
    startDate: '2026-04-01',
    endDate: '2027-03-31',
    isActive: true
  });

  // Query Academic Years
  const { data: academicYears = [], isLoading } = useQuery({
    queryKey: ['academic-years-page'],
    queryFn: async () => (await apiClient.get('/calendar/academic-years')).data.data || []
  });

  // Mutation: Create Academic Year
  const createMutation = useMutation({
    mutationFn: async () => {
      return (await apiClient.post('/calendar/academic-years', form)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years-page'] });
      queryClient.invalidateQueries({ queryKey: ['calendar-academic-years'] });
      toast.success('Academic Year created successfully!');
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create Academic Year');
    }
  });

  // Mutation: Update Academic Year
  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingId) return;
      return (await apiClient.put(`/calendar/academic-years/${editingId}`, form)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years-page'] });
      queryClient.invalidateQueries({ queryKey: ['calendar-academic-years'] });
      toast.success('Academic Year updated successfully!');
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update Academic Year');
    }
  });

  // Mutation: Activate Academic Year
  const activateMutation = useMutation({
    mutationFn: async (id: string) => {
      return (await apiClient.patch(`/calendar/academic-years/${id}/activate`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years-page'] });
      queryClient.invalidateQueries({ queryKey: ['calendar-academic-years'] });
      toast.success('Academic Session activated successfully!');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to activate session');
    }
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '2026–2027',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      isActive: false
    });
  };

  const handleEditClick = (ay: any) => {
    setEditingId(ay.id);
    setForm({
      name: ay.name,
      startDate: ay.startDate ? new Date(ay.startDate).toISOString().slice(0, 10) : '2026-04-01',
      endDate: ay.endDate ? new Date(ay.endDate).toISOString().slice(0, 10) : '2027-03-31',
      isActive: ay.isActive
    });
    setIsModalOpen(true);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6 animate-fade-in pb-12 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Academic <span className="gradient-text">Years</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Define institutional academic sessions, set active operational years, and configure academic start/end dates.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="flex items-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-all shadow-soft shrink-0"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Academic Year
          </button>
        )}
      </div>

      {/* Main List Table */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            Configured Academic Sessions
          </h2>
          <span className="text-xs font-mono font-semibold px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full">
            {academicYears.length} Sessions Found
          </span>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center p-16">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          </div>
        ) : academicYears.length === 0 ? (
          <div className="p-12 text-center text-slate-400 italic">No academic years found.</div>
        ) : (
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden p-3 space-y-3">
              {academicYears.map((ay: any) => (
                <div key={ay.id} className="p-4 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-xs space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white text-base">{ay.name}</p>
                      <div className="space-y-0.5 text-xs font-mono text-slate-500 mt-1">
                        <p><span className="text-slate-400 font-sans">Start Date:</span> {format(new Date(ay.startDate), 'dd-MMM-yyyy')}</p>
                        <p><span className="text-slate-400 font-sans">End Date:</span> {format(new Date(ay.endDate), 'dd-MMM-yyyy')}</p>
                      </div>
                    </div>

                    <div>
                      {ay.isActive ? (
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-full font-extrabold text-[10px] inline-flex items-center gap-1 shrink-0">
                          <Sparkles className="w-3 h-3 text-emerald-600" /> Active
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 rounded-full font-bold text-[10px] shrink-0">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {!ay.isActive && (
                        <button
                          onClick={() => activateMutation.mutate(ay.id)}
                          disabled={activateMutation.isPending}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 rounded-xl font-bold text-xs transition-colors"
                        >
                          Set Active
                        </button>
                      )}
                      <button
                        onClick={() => handleEditClick(ay)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5">Academic Session Name</th>
                    <th className="px-6 py-3.5">Start Date</th>
                    <th className="px-6 py-3.5">End Date</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                    {isAdmin && <th className="px-6 py-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {academicYears.map((ay: any) => (
                    <tr key={ay.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-6 py-4 font-extrabold text-slate-900 dark:text-white text-sm">
                        {ay.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-600 dark:text-slate-400">
                        {format(new Date(ay.startDate), 'dd-MMM-yyyy')}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-600 dark:text-slate-400">
                        {format(new Date(ay.endDate), 'dd-MMM-yyyy')}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {ay.isActive ? (
                          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-full font-extrabold text-[11px] inline-flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Active Session
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 rounded-full font-bold text-[11px]">
                            Inactive
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {!ay.isActive && (
                              <button
                                onClick={() => activateMutation.mutate(ay.id)}
                                disabled={activateMutation.isPending}
                                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 rounded-xl font-bold text-xs transition-colors"
                              >
                                Set Active
                              </button>
                            )}
                            <button
                              onClick={() => handleEditClick(ay)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Create or Edit Academic Year */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                {editingId ? 'Edit Academic Year' : 'Add Academic Year'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editingId) {
                  updateMutation.mutate();
                } else {
                  createMutation.mutate();
                }
              }}
              className="space-y-4 text-xs font-semibold"
            >
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Academic Session Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2026–2027"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">End Date *</label>
                <input
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <label htmlFor="isActive" className="text-slate-800 dark:text-slate-200">
                  Set as Active Session immediately
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-soft flex items-center gap-2"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Save Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicYearsPage;
