import React, { useState } from 'react';
import { useSubjects, useCreateSubject } from '../hooks/useAcademics';
import { BookOpen, Plus, Layers, Loader2, BookCheck, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../services/apiClient';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { academicsKeys } from '../queries/academicsKeys';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useAuth } from '../../../contexts/AuthContext';

export const SubjectsPage = () => {
  const { user: authUser } = useAuth();

  // Query full auth profile for student enrollments
  const { data: meResponse } = useQuery({
    queryKey: ['auth-me'],
    queryFn: async () => (await apiClient.get('/auth/me')).data.data
  });

  const user = meResponse || authUser;
  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';

  const queryClient = useQueryClient();
  const { data: subjectsData, isLoading } = useSubjects();
  const createSubjectMutation = useCreateSubject();
  const [newSubject, setNewSubject] = useState({ name: '', code: '', type: 'THEORY', displayOrder: 0 });
  const [subjectToDelete, setSubjectToDelete] = useState<string | null>(null);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createSubjectMutation.mutateAsync(newSubject);
      toast.success('Subject created successfully');
      setNewSubject({ name: '', code: '', type: 'THEORY', displayOrder: 0 });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create subject');
    }
  };

  const handleDeleteSubject = async (id: string) => {
    try {
      await apiClient.delete(`/subjects/${id}`);
      toast.success('Subject removed');
      queryClient.invalidateQueries({ queryKey: academicsKeys.subjects() });
      setSubjectToDelete(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete subject');
    }
  };

  // Safely parse subjects array regardless of wrapper
  const rawSubjects = Array.isArray(subjectsData) ? subjectsData : (subjectsData?.data || []);

  // Filter subjects for STUDENT or PARENT to only their child's enrolled class subjects
  const childEnrollments = user?.parentProfile?.students?.[0]?.enrollments || [];
  const studentEnrollments = isStudent
    ? (user?.studentProfile?.enrollments || [])
    : isParent
    ? childEnrollments
    : [];

  const studentClassIds = studentEnrollments.map((en: any) => en.classId);

  const subjects = (isStudent || isParent)
    ? rawSubjects.filter((s: any) => 
        s.classSubjects && s.classSubjects.length > 0
          ? s.classSubjects.some((cs: any) => studentClassIds.includes(cs.classId))
          : true
      )
    : rawSubjects;

  const theoryCount = subjects.filter((s: any) => s.type === 'THEORY').length;
  const practicalCount = subjects.filter((s: any) => s.type === 'PRACTICAL' || s.type === 'LAB').length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Subject <span className="gradient-text">{isAdmin ? 'Management' : 'Directory'}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isAdmin
            ? 'Define academic subjects, course codes, and department classifications.'
            : (isStudent || isParent)
            ? 'Inspect subjects registered under your child\'s class curriculum.'
            : 'Inspect curriculum subjects, course codes, and department classifications.'}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Enrolled Subjects</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{subjects.length}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600">
            <BookCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Theory</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{theoryCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4 col-span-2 sm:col-span-1">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <Layers className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Practical / Lab</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{practicalCount}</p>
          </div>
        </div>
      </div>

      {/* Create Subject Form Card (Admin Only) */}
      {isAdmin && (
        <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg">
              <Plus className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create New Subject</h2>
          </div>

          <form onSubmit={handleCreateSubject} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Subject Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Advanced Physics"
                value={newSubject.name}
                onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Course Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. PHY-101"
                value={newSubject.code}
                onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Type *</label>
              <select
                value={newSubject.type}
                onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                className="input-field"
              >
                <option value="THEORY">Theory</option>
                <option value="PRACTICAL">Practical</option>
                <option value="LAB">Lab</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Display Order</label>
              <input
                type="number"
                value={newSubject.displayOrder}
                onChange={(e) => setNewSubject({ ...newSubject, displayOrder: parseInt(e.target.value) || 0 })}
                className="input-field"
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={createSubjectMutation.isPending}
                className="w-full py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark font-semibold text-sm transition-colors shadow-soft flex items-center justify-center"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {createSubjectMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                Add Subject
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subjects Section */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Curriculum Subjects</h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">
            {subjects.length} Total
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium">No subjects registered for your class curriculum.</p>
          </div>
        ) : (
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden p-3 space-y-3">
              {subjects.map((subject: any) => (
                <div key={subject.id} className="mobile-card-box space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{subject.name}</p>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-bold">Code: {subject.code}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        subject.type === 'THEORY' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                        subject.type === 'PRACTICAL' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                        'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      }`}>
                        {subject.type}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => setSubjectToDelete(subject.id)}
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-slate-400 font-mono pt-1">
                    Display Order: #{subject.displayOrder}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5">Code</th>
                    <th className="px-6 py-3.5">Subject Name</th>
                    <th className="px-6 py-3.5">Type</th>
                    <th className="px-6 py-3.5">Order</th>
                    {isAdmin && <th className="px-6 py-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {subjects.map((subject: any) => (
                    <tr key={subject.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {subject.code}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                        {subject.name}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          subject.type === 'THEORY' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                          subject.type === 'PRACTICAL' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                          'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                        }`}>
                          {subject.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500 font-mono">
                        #{subject.displayOrder}
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => setSubjectToDelete(subject.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                            title="Delete Subject"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {isAdmin && (
        <ConfirmModal
          isOpen={!!subjectToDelete}
          title="Delete Subject"
          message="Are you sure you want to remove this subject from the curriculum?"
          confirmText="Delete Subject"
          isDestructive={true}
          onConfirm={() => subjectToDelete && handleDeleteSubject(subjectToDelete)}
          onCancel={() => setSubjectToDelete(null)}
        />
      )}
    </div>
  );
};

export default SubjectsPage;
