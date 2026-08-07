import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { BookOpenCheck, Plus, UserPlus, Users, UserCheck, Calendar, Clock, Loader2, Edit, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { getTimeSlots } from '../../../config/timeSlots';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useAuth } from '../../../contexts/AuthContext';

export const ClassesPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  // Queries
  const { data: rawClassesData = [], isLoading: isLoadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => (await apiClient.get('/classes')).data.data
  });

  const rawClasses = Array.isArray(rawClassesData) ? rawClassesData : (rawClassesData?.data || []);

  // For TEACHER role: filter classes to only assigned classes
  const classes = user?.role === 'TEACHER'
    ? rawClasses.filter((c: any) => c.teacherId === (user as any).teacherProfile?.id || c.teacher?.id === (user as any).teacherProfile?.id || c.teacher?.userId === user.id)
    : rawClasses;
  
  const { data: yearsData = [] } = useQuery({
    queryKey: ['academic-years'],
    queryFn: async () => (await apiClient.get('/classes/academic-years')).data.data
  });
  const years = Array.isArray(yearsData) ? yearsData : (yearsData?.data || []);

  const { data: teachersData = [] } = useQuery({
    queryKey: ['teachers'],
    queryFn: async () => (await apiClient.get('/teachers')).data.data
  });
  const teachers = Array.isArray(teachersData) ? teachersData : (teachersData?.data || []);

  const { data: studentsData = [] } = useQuery({
    queryKey: ['students-enroll-list'],
    queryFn: async () => (await apiClient.get('/students?limit=1000')).data.data
  });
  const students = Array.isArray(studentsData) ? studentsData : (studentsData?.data || []);

  // Modal & Form States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [classToDelete, setClassToDelete] = useState<string | null>(null);

  const [form, setForm] = useState({
    academicYearId: '',
    name: '',
    teacherId: ''
  });

  const [enrollForm, setEnrollForm] = useState({
    studentId: '',
    classId: ''
  });

  // Mutations
  const createClassMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        teacherId: form.teacherId || undefined
      };
      return (await apiClient.post('/classes', payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Class created successfully');
      setForm({ academicYearId: '', name: '', teacherId: '' });
      setIsCreateModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create class');
    }
  });

  const updateClassMutation = useMutation({
    mutationFn: async () => {
      if (!editingClass) return;
      const payload = {
        ...form,
        teacherId: form.teacherId || undefined
      };
      return (await apiClient.put(`/classes/${editingClass.id}`, payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Class updated successfully');
      setEditingClass(null);
      setForm({ academicYearId: '', name: '', teacherId: '' });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update class');
    }
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (id: string) => {
      return (await apiClient.delete(`/classes/${id}`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Class deleted successfully');
      setClassToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to delete class');
    }
  });

  const enrollStudentMutation = useMutation({
    mutationFn: async () => {
      return (await apiClient.put(`/classes/enrollments/${enrollForm.studentId}`, {
        classId: enrollForm.classId
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Student enrolled in class successfully');
      setEnrollForm({ studentId: '', classId: '' });
      setIsEnrollModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to enroll student');
    }
  });

  const openEditModal = (item: any) => {
    setEditingClass(item);
    setForm({
      academicYearId: item.academicYearId || '',
      name: item.name || '',
      teacherId: item.teacherId || ''
    });
  };

  // Calculations
  const totalClasses = classes.length;
  const totalEnrolled = classes.reduce((sum: number, c: any) => sum + (c._count?.enrollments || 0), 0);
  const assignedTeachersCount = classes.filter((c: any) => c.teacherId).length;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Class <span className="gradient-text">{isAdmin ? 'Management' : 'Assigned Roster'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin ? 'Create classes, assign class teachers, set timings, and enroll students.' : 'Inspect assigned classes and enrolled student rosters.'}
          </p>
        </div>
        
        {isAdmin && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsEnrollModalOpen(true)}
              className="flex items-center px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors font-medium text-sm shadow-sm"
            >
              <UserPlus className="w-4 h-4 mr-2 text-indigo-600 dark:text-indigo-400" />
              Enroll Student
            </button>
            
            <button
              onClick={() => {
                setForm({ academicYearId: '', name: '', teacherId: '' });
                setIsCreateModalOpen(true);
              }}
              className="flex items-center px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors font-medium text-sm shadow-soft"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Class
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <BookOpenCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Classes</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{totalClasses}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Enrolled</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{totalEnrolled}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4 col-span-2 sm:col-span-1">
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-600">
            <UserCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned Teachers</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{assignedTeachersCount}</p>
          </div>
        </div>
      </div>

      {/* Classes Section */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{isAdmin ? 'Active Classes' : 'Assigned Classes'}</h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">
            {classes.length} Total
          </span>
        </div>

        {isLoadingClasses ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : classes.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpenCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">No Classes Found</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
              {isAdmin ? 'Create your first class to start assigning teachers, timetables, and students.' : 'You have not been assigned as a class teacher to any active class yet.'}
            </p>
            {isAdmin && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors inline-flex items-center"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                <Plus className="w-4 h-4 mr-2" /> Create Class
              </button>
            )}
          </div>
        ) : (
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden p-3 space-y-3">
              {classes.map((item: any) => (
                <div key={item.id} className="mobile-card-box space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm shrink-0">
                        {item.name[0]}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                        <p className="text-xs text-slate-400 font-mono">Academic Year: {item.academicYear?.name || 'Default'}</p>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setClassToDelete(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-600 dark:text-slate-300">
                      Teacher: <span className="font-semibold text-slate-900 dark:text-white">{item.teacher ? `${item.teacher.firstName} ${item.teacher.lastName}` : 'Unassigned'}</span>
                    </span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {item._count?.enrollments ?? 0} Students
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5">Class Name</th>
                    <th className="px-6 py-3.5">Academic Year</th>
                    <th className="px-6 py-3.5">Class Teacher</th>
                    <th className="px-6 py-3.5">Enrolled Students</th>
                    {isAdmin && <th className="px-6 py-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {classes.map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                          {item.name[0]}
                        </div>
                        {item.name}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300">
                          <Calendar className="w-3 h-3 mr-1" />
                          {item.academicYear?.name || 'Default'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {item.teacher ? (
                          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                            <UserCheck className="w-4 h-4 text-emerald-500" />
                            {item.teacher.firstName} {item.teacher.lastName}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item._count?.enrollments ?? 0}
                        </span>{' '}
                        <span className="text-slate-400 text-xs">students</span>
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Edit Class"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setClassToDelete(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                              title="Delete Class"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* Create / Edit Class Modal (Admin only) */}
      {isAdmin && (isCreateModalOpen || !!editingClass) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { setIsCreateModalOpen(false); setEditingClass(null); }} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpenCheck className="w-5 h-5 text-indigo-600" />
                {editingClass ? 'Edit Class' : 'Create New Class'}
              </h3>
              <button onClick={() => { setIsCreateModalOpen(false); setEditingClass(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (editingClass) {
                  updateClassMutation.mutate();
                } else {
                  createClassMutation.mutate();
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Academic Year *</label>
                <select
                  required
                  className="input-field"
                  value={form.academicYearId}
                  onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
                >
                  <option value="">Select Academic Year</option>
                  {years.map((year: any) => (
                    <option key={year.id} value={year.id}>{year.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Class Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Class 10-A, Batch 2026, Physics Masters"
                  className="input-field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Class Teacher (Optional)</label>
                <select
                  className="input-field"
                  value={form.teacherId}
                  onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                >
                  <option value="">Select Class Teacher</option>
                  {teachers.map((t: any) => {
                    const assignedClass = classes.find((c: any) => (c.teacherId === t.id || c.teacher?.id === t.id) && c.id !== editingClass?.id);
                    const isAssigned = !!assignedClass;
                    return (
                      <option key={t.id} value={t.id} disabled={isAssigned}>
                        {t.firstName} {t.lastName} ({t.department || 'Staff'}) {isAssigned ? `(Allotted to ${assignedClass.name})` : ''}
                      </option>
                    );
                  })}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Teachers already allotted as Class Teacher to another class are disabled.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => { setIsCreateModalOpen(false); setEditingClass(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createClassMutation.isPending || updateClassMutation.isPending}
                  className="px-5 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors shadow-soft flex items-center"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {(createClassMutation.isPending || updateClassMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingClass ? 'Update Class' : 'Save Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enroll Student Modal (Admin only) */}
      {isAdmin && isEnrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsEnrollModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-600" />
                Enroll Student in Class
              </h3>
              <button onClick={() => setIsEnrollModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                enrollStudentMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Select Student *</label>
                <select
                  required
                  className="input-field"
                  value={enrollForm.studentId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, studentId: e.target.value })}
                >
                  <option value="">Choose Student</option>
                  {students.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} ({s.admissionNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Assign to Class *</label>
                <select
                  required
                  className="input-field"
                  value={enrollForm.classId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, classId: e.target.value })}
                >
                  <option value="">Choose Class</option>
                  {classes.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.academicYear?.name || 'Default'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsEnrollModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enrollStudentMutation.isPending}
                  className="px-5 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-soft flex items-center"
                >
                  {enrollStudentMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Confirm Enrollment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isAdmin && (
        <ConfirmModal
          isOpen={!!classToDelete}
          title="Delete Class"
          message="Are you sure you want to delete this class? This will soft delete the class record."
          confirmText="Delete Class"
          isDestructive={true}
          onConfirm={() => classToDelete && deleteClassMutation.mutate(classToDelete)}
          onCancel={() => setClassToDelete(null)}
        />
      )}
    </div>
  );
};

export default ClassesPage;
