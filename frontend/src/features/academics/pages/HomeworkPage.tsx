import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useAuth } from '../../../contexts/AuthContext';
import { useHomework, useCreateHomework, useUpdateHomework, useDeleteHomework } from '../hooks/useHomework';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { 
  BookOpen, Plus, Edit, Trash2, Calendar, Clock, User, 
  CheckCircle, AlertCircle, Loader2, X, Filter, Sparkles, GraduationCap, ShieldAlert 
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export const HomeworkPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';

  const canManage = isAdmin || isTeacher;

  // Selected Class Filter (for Admin / Teacher)
  const [selectedClassId, setSelectedClassId] = useState<string>('');

  // Homework Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHomework, setEditingHomework] = useState<any>(null);

  // Form State
  const [formClassId, setFormClassId] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSubmissionDate, setFormSubmissionDate] = useState('');

  // Delete State
  const [homeworkToDelete, setHomeworkToDelete] = useState<string | null>(null);

  // Data Queries
  const { data: classesList = [] } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => (await apiClient.get('/classes')).data.data
  });

  const { data: subjectsList = [] } = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => (await apiClient.get('/subjects')).data.data
  });
  const { data: homeworkList, isLoading, error } = useHomework(selectedClassId ? { classId: selectedClassId } : {});

  const createMutation = useCreateHomework();
  const updateMutation = useUpdateHomework();
  const deleteMutation = useDeleteHomework();

  const handleOpenCreateModal = () => {
    setEditingHomework(null);
    setFormClassId(classesList?.[0]?.id || '');
    setFormSubjectId('');
    setFormTitle('');
    setFormDescription('');
    setFormSubmissionDate(new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: any) => {
    setEditingHomework(item);
    setFormClassId(item.classId);
    setFormSubjectId(item.classSubjectId || '');
    setFormTitle(item.title);
    setFormDescription(item.description);
    setFormSubmissionDate(new Date(item.submissionDate).toISOString().split('T')[0]);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formClassId) {
      toast.error('Please select a target class.');
      return;
    }
    if (!formTitle.trim()) {
      toast.error('Homework title is required.');
      return;
    }
    if (!formDescription.trim()) {
      toast.error('Homework description is required.');
      return;
    }
    if (!formSubmissionDate) {
      toast.error('Submission date is required.');
      return;
    }

    const payload = {
      classId: formClassId,
      classSubjectId: formSubjectId || undefined,
      title: formTitle.trim(),
      description: formDescription.trim(),
      submissionDate: formSubmissionDate,
    };

    try {
      if (editingHomework) {
        await updateMutation.mutateAsync({ id: editingHomework.id, data: payload });
        toast.success('Homework updated successfully!');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Homework posted successfully!');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save homework assignment.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!homeworkToDelete) return;
    try {
      await deleteMutation.mutateAsync(homeworkToDelete);
      toast.success('Homework assignment deleted successfully');
      setHomeworkToDelete(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete homework');
      setHomeworkToDelete(null);
    }
  };

  const items = homeworkList || [];

  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-7xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Homework & <span className="gradient-text">Assignments</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {canManage
              ? 'Create, post, and manage academic homework for assigned classes.'
              : 'Inspect active homework assignments and submission deadlines.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Admin / Teacher Class Selector */}
          {canManage && (
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="text-xs font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none cursor-pointer"
              >
                <option value="">All Classes</option>
                {classesList?.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Student / Parent Lock Indicator */}
          {(isStudent || isParent) && (
            <span className="px-3.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold border border-indigo-100 dark:border-indigo-900/60 flex items-center gap-1.5 shadow-sm">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              {isStudent ? "My Enrolled Class Homework" : "My Pupil's Enrolled Class Homework"}
            </span>
          )}

          {/* Create Button for Teacher / Admin */}
          {canManage && (
            <button
              onClick={handleOpenCreateModal}
              className="flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors font-semibold text-sm shadow-soft"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Post Homework
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Homework Assignments</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{items.length}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 text-amber-600">
            <Clock className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Due This Week</p>
            <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400 font-mono">
              {items.filter((h: any) => {
                const due = new Date(h.submissionDate).getTime();
                const now = Date.now();
                return due >= now && due <= now + 86400000 * 7;
              }).length}
            </p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <CheckCircle className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Status</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">ACTIVE</p>
          </div>
        </div>
      </div>

      {/* Homework Grid / Table */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100">Failed to load homework assignments.</div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center border border-slate-100 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Homework Posted Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {canManage
              ? 'Click "+ Post Homework" above to assign coursework to your class.'
              : 'There are no active homework assignments posted for your class at this time.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((item: any) => {
            const isDueSoon = new Date(item.submissionDate).getTime() - Date.now() < 86400000 * 2;
            const teacherName = item.teacher ? `${item.teacher.firstName} ${item.teacher.lastName}` : 'Teacher';
            const subjectName = item.classSubject?.subject?.name || 'General Coursework';

            return (
              <div key={item.id} className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4 hover:shadow-md transition-shadow relative">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        {item.class?.name || 'Class'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                        {subjectName}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{item.title}</h3>
                  </div>

                  {/* Actions for Admin / Teacher */}
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Edit Homework"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setHomeworkToDelete(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Delete Homework"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-700/60">
                  {item.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2">
                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    Assigned by: <strong className="text-slate-800 dark:text-slate-200">{teacherName}</strong>
                  </div>

                  <div className={`flex items-center gap-1.5 font-mono font-bold px-3 py-1 rounded-xl border ${
                    isDueSoon 
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/60' 
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/60'
                  }`}>
                    <Calendar className="w-3.5 h-3.5" />
                    Due: {format(new Date(item.submissionDate), 'MMM d, yyyy')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Post / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <form onSubmit={handleSubmit} className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                {editingHomework ? 'Edit Homework Assignment' : 'Post New Homework'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target Class *</label>
                <select
                  value={formClassId}
                  onChange={(e) => setFormClassId(e.target.value)}
                  className="input-field cursor-pointer"
                  required
                >
                  <option value="">Select Class</option>
                  {classesList?.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Submission Due Date *</label>
                <input
                  type="date"
                  value={formSubmissionDate}
                  onChange={(e) => setFormSubmissionDate(e.target.value)}
                  className="input-field font-mono"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Homework Title *</label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Chapter 4 Practice Questions & Problems"
                className="input-field"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Detailed Instructions / Description *</label>
              <textarea
                rows={4}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Write full homework requirements, questions, or page numbers..."
                className="input-field leading-relaxed resize-none"
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="px-5 py-2 text-xs font-extrabold bg-primary hover:bg-primary-dark text-white rounded-xl transition-colors shadow-soft flex items-center"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
                {editingHomework ? 'Update Homework' : 'Post Homework'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!homeworkToDelete}
        title="Delete Homework Assignment"
        message="Are you sure you want to delete this homework assignment? Students and parents will no longer see this task."
        confirmText="Delete Homework"
        isDestructive={true}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setHomeworkToDelete(null)}
      />
    </div>
  );
};

export default HomeworkPage;
