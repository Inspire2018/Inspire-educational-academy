import React, { useState, useEffect } from 'react';
import { useExams, useCreateExam } from '../hooks/useAcademics';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchClasses, fetchSubjects } from '../queries/academicsApi';
import { GraduationCap, Plus, Calendar, Target, Award, Loader2, X, BookOpen, Trash2, Layers, Edit } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../contexts/AuthContext';
import { apiClient } from '../../../services/apiClient';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { academicsKeys } from '../queries/academicsKeys';
import { formatDate } from '../../../utils/dateUtils';

export const ExamsPage = () => {
  const queryClient = useQueryClient();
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

  const { data: examsData, isLoading } = useExams();
  const createExamMutation = useCreateExam();

  const { data: rawClasses = [] } = useQuery({ queryKey: ['classes'], queryFn: fetchClasses });
  const { data: subjectsData = [] } = useQuery({ queryKey: ['subjects'], queryFn: fetchSubjects });
  const subjects = Array.isArray(subjectsData) ? subjectsData : (subjectsData?.data || []);

  const [showModal, setShowModal] = useState(false);
  const [editingExam, setEditingExam] = useState<any>(null);
  const [examToDelete, setExamToDelete] = useState<string | null>(null);
  const [selectedClassFilter, setSelectedClassFilter] = useState('');

  // Filter classes for student / parent
  const childEnrollments = user?.parentProfile?.students?.[0]?.enrollments || [];
  const studentEnrollments = isStudent
    ? (user?.studentProfile?.enrollments || [])
    : isParent
    ? childEnrollments
    : [];

  const studentClassIds = studentEnrollments.map((en: any) => en.classId);

  const classes = (isStudent || isParent)
    ? rawClasses.filter((c: any) => studentClassIds.includes(c.id))
    : rawClasses;

  // Auto-select student/child enrolled class
  useEffect(() => {
    if (classes.length > 0 && !selectedClassFilter) {
      setSelectedClassFilter(classes[0].id);
    }
  }, [classes, selectedClassFilter]);

  // Add Paper to existing exam state
  const [addPaperExamId, setAddPaperExamId] = useState<string | null>(null);
  const [paperForm, setPaperForm] = useState({
    classId: '',
    subjectId: '',
    examDate: '',
    maxMarks: 100,
    passingMarks: 35
  });

  // Form State
  const [newExam, setNewExam] = useState({ 
    name: '', 
    type: 'MID_TERM', 
    startDate: '', 
    endDate: ''
  });

  const [examSubjectsList, setExamSubjectsList] = useState<Array<{
    classId: string;
    subjectId: string;
    examDate: string;
    maxMarks: number;
    passingMarks: number;
  }>>([]);

  const [subjectDraft, setSubjectDraft] = useState({
    classId: '',
    subjectId: '',
    examDate: '',
    maxMarks: 100,
    passingMarks: 35
  });

  const exams = examsData?.data || (Array.isArray(examsData) ? examsData : []);
  const targetExamForPaper = exams.find((e: any) => e.id === addPaperExamId);

  const updateExamMutation = useMutation({
    mutationFn: async () => {
      if (!editingExam) return;
      return (await apiClient.put(`/exams/${editingExam.id}`, newExam)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: academicsKeys.all });
      toast.success('Exam title updated successfully!');
      setEditingExam(null);
      setNewExam({ name: '', type: 'MID_TERM', startDate: '', endDate: '' });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update exam');
    }
  });

  const deleteExamMutation = useMutation({
    mutationFn: async (id: string) => {
      return (await apiClient.delete(`/exams/${id}`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: academicsKeys.all });
      toast.success('Exam deleted successfully');
      setExamToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to delete exam');
    }
  });

  const addPaperMutation = useMutation({
    mutationFn: async () => {
      if (!addPaperExamId) return;
      return (await apiClient.post('/exams/subject', {
        examId: addPaperExamId,
        ...paperForm
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: academicsKeys.all });
      toast.success('Subject paper added to date-sheet!');
      setAddPaperExamId(null);
      setPaperForm({ classId: '', subjectId: '', examDate: '', maxMarks: 100, passingMarks: 35 });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to add paper');
    }
  });

  const deletePaperMutation = useMutation({
    mutationFn: async (paperId: string) => {
      return (await apiClient.delete(`/exams/subject/${paperId}`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: academicsKeys.all });
      toast.success('Paper removed from date-sheet');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to remove paper');
    }
  });

  const handleAddSubjectDraft = () => {
    if (!subjectDraft.classId || !subjectDraft.subjectId || !subjectDraft.examDate) {
      toast.error('Please select Class, Subject, and Exam Date.');
      return;
    }
    setExamSubjectsList([...examSubjectsList, { ...subjectDraft }]);
    setSubjectDraft({ ...subjectDraft, subjectId: '', examDate: '' });
    toast.success('Subject date added to draft schedule');
  };

  const handleRemoveSubjectDraft = (index: number) => {
    setExamSubjectsList(examSubjectsList.filter((_, i) => i !== index));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExam.startDate || !newExam.endDate) {
      toast.error('Please enter start date and end date.');
      return;
    }
    if (editingExam) {
      updateExamMutation.mutate();
      return;
    }
    try {
      await createExamMutation.mutateAsync({
        ...newExam,
        examSubjects: examSubjectsList
      });
      queryClient.invalidateQueries({ queryKey: academicsKeys.all });
      toast.success('Exam scheduled successfully!');
      setShowModal(false);
      setNewExam({ name: '', type: 'MID_TERM', startDate: '', endDate: '' });
      setExamSubjectsList([]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to schedule exam');
    }
  };

  const openEditModal = (exam: any) => {
    setEditingExam(exam);
    setNewExam({
      name: exam.name || '',
      type: exam.type || 'MID_TERM',
      startDate: exam.startDate ? new Date(exam.startDate).toISOString().slice(0, 10) : '',
      endDate: exam.endDate ? new Date(exam.endDate).toISOString().slice(0, 10) : ''
    });
  };

  const midTermCount = exams.filter((e: any) => e.type === 'MID_TERM').length;
  const finalCount = exams.filter((e: any) => e.type === 'FINAL').length;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Examination <span className="gradient-text">{isAdmin ? 'Management' : 'Timetable'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin 
              ? 'Define exam dates (DD-MM-YYYY), assign class-wise subject date-sheets, and manage examination schedules.'
              : (isStudent || isParent)
              ? 'Inspect examination date-sheets and paper schedules for your child\'s enrolled class.'
              : 'Inspect examination date-sheets and class paper schedules.'}
          </p>
        </div>

        {isAdmin && (
          <button 
            onClick={() => {
              setEditingExam(null);
              setNewExam({ name: '', type: 'MID_TERM', startDate: '', endDate: '' });
              setShowModal(true);
            }}
            className="flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark font-medium text-sm transition-colors shadow-soft"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <Plus className="w-4 h-4 mr-2" /> Schedule New Exam
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Exams</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{exams.length}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600">
            <Target className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Mid-Term</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{midTermCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4 col-span-2 sm:col-span-1">
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-600">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Final Terminals</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{finalCount}</p>
          </div>
        </div>
      </div>

      {/* Class Filter dropdown */}
      <div className="card p-4 border border-slate-100 dark:border-slate-800 shadow-sm max-w-sm">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
          {(isStudent || isParent) ? 'Enrolled Class' : 'Filter Date-Sheet by Class / Batch'}
        </label>
        <select
          className="input-field"
          value={selectedClassFilter}
          onChange={(e) => setSelectedClassFilter(e.target.value)}
        >
          {!isStudent && !isParent && <option value="">All Classes Schedule</option>}
          {classes.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Exam List Grid & Date-Sheet Tables */}
      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : exams.length === 0 ? (
        <div className="card p-12 text-center text-slate-500 border border-slate-100 dark:border-slate-800">
          <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-700 dark:text-slate-300">No Exams Scheduled</p>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
            Create an examination schedule to start recording student marks and report cards.
          </p>
          {user?.role === 'ADMIN' && (
            <button
              onClick={() => {
                setEditingExam(null);
                setShowModal(true);
              }}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors inline-flex items-center"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-4 h-4 mr-2" /> Schedule Exam
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8 stagger-children">
          {exams.map((exam: any) => {
            const allExamSubjects = exam.examSubjects || [];
            const filteredSubjects = selectedClassFilter 
              ? allExamSubjects.filter((es: any) => es.classSubject?.classId === selectedClassFilter)
              : allExamSubjects;

            return (
              <div key={exam.id} className="card border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                {/* Exam Title Banner */}
                <div className="p-6 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">{exam.name}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        {exam.type?.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      Exam Window: {formatDate(exam.startDate)} – {formatDate(exam.endDate)}
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => {
                          setAddPaperExamId(exam.id);
                          setPaperForm({ classId: selectedClassFilter || '', subjectId: '', examDate: '', maxMarks: 100, passingMarks: 35 });
                        }}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Paper to Date-Sheet
                      </button>
                      <button
                        onClick={() => openEditModal(exam)}
                        className="px-3 py-1.5 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <Edit className="w-3.5 h-3.5 text-indigo-600" /> Edit Exam
                      </button>
                      <button
                        onClick={() => setExamToDelete(exam.id)}
                        className="px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-600" /> Delete Exam
                      </button>
                    </div>
                  )}
                </div>

                {/* Class & Subject Exam Date-Sheet Section */}
                <div className="p-6">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    Examination Date-Sheet Timetable ({filteredSubjects.length} Scheduled Papers)
                  </h4>

                  {filteredSubjects.length === 0 ? (
                    <p className="text-sm text-slate-400 italic py-4">No examination papers scheduled for the selected class.</p>
                  ) : (
                    <div>
                      {/* Mobile Card Box Layout (block md:hidden) */}
                      <div className="block md:hidden space-y-3">
                        {filteredSubjects.map((es: any) => (
                          <div key={es.id} className="mobile-card-box space-y-2">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {es.classSubject?.class?.name || 'Class'}: <span className="text-indigo-600 dark:text-indigo-400">{es.classSubject?.subject?.name}</span>
                                </p>
                                <p className="text-xs text-slate-400 font-mono">Code: {es.classSubject?.subject?.code || '—'}</p>
                              </div>
                              {isAdmin && (
                                <button
                                  onClick={() => deletePaperMutation.mutate(es.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            <div className="flex justify-between items-center text-xs font-mono pt-2 border-t border-slate-100 dark:border-slate-700/60">
                              <span className="text-indigo-600 dark:text-indigo-400 font-bold">📅 {formatDate(es.examDate)}</span>
                              <span className="text-slate-600 dark:text-slate-300">Max: {es.maxMarks} | Pass: {es.passingMarks}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table View (hidden md:block) */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                              <th className="px-6 py-3.5">Exam Date (DD-MM-YYYY)</th>
                              <th className="px-6 py-3.5">Class / Batch</th>
                              <th className="px-6 py-3.5">Subject</th>
                              <th className="px-6 py-3.5">Course Code</th>
                              <th className="px-6 py-3.5">Max Marks</th>
                              <th className="px-6 py-3.5">Pass Marks</th>
                              {isAdmin && <th className="px-6 py-3.5 text-right">Actions</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredSubjects.map((es: any) => (
                              <tr key={es.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                                <td className="px-6 py-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                  {formatDate(es.examDate)}
                                </td>
                                <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                                  {es.classSubject?.class?.name || 'Class'}
                                </td>
                                <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">
                                  {es.classSubject?.subject?.name || 'Subject'}
                                </td>
                                <td className="px-6 py-4 font-mono text-xs text-slate-500">
                                  {es.classSubject?.subject?.code || '—'}
                                </td>
                                <td className="px-6 py-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                                  {es.maxMarks}
                                </td>
                                <td className="px-6 py-4 font-mono text-emerald-600 font-semibold">
                                  {es.passingMarks}
                                </td>
                                {isAdmin && (
                                  <td className="px-6 py-4 text-right">
                                    <button
                                      onClick={() => deletePaperMutation.mutate(es.id)}
                                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                                      title="Remove Paper from Date-Sheet"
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
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule / Edit Exam Modal */}
      {(showModal || !!editingExam) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { setShowModal(false); setEditingExam(null); }} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-xl w-full p-6 animate-slide-in max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-indigo-600" />
                {editingExam ? 'Edit Examination Title' : 'Schedule New Examination'}
              </h2>
              <button onClick={() => { setShowModal(false); setEditingExam(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Exam Title *</label>
                <input 
                  type="text" 
                  required 
                  value={newExam.name} 
                  onChange={e => setNewExam({...newExam, name: e.target.value})} 
                  className="input-field" 
                  placeholder="e.g. Half-Yearly Examinations 2026" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Exam Type *</label>
                <select value={newExam.type} onChange={e => setNewExam({...newExam, type: e.target.value})} className="input-field">
                  <option value="MID_TERM">Mid Term</option>
                  <option value="FINAL">Final Terminal</option>
                  <option value="QUIZ">Quiz / Assessment</option>
                  <option value="UNIT_TEST">Unit Test</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Start Date *</label>
                  <input type="date" required value={newExam.startDate} onChange={e => setNewExam({...newExam, startDate: e.target.value})} className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">End Date *</label>
                  <input type="date" required value={newExam.endDate} onChange={e => setNewExam({...newExam, endDate: e.target.value})} className="input-field" />
                </div>
              </div>

              {/* Class & Subject Date-Sheet Builder (Only for New Exams) */}
              {!editingExam && (
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Assign Class Subject Exam Date-Sheet
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      className="input-field py-1.5 text-xs"
                      value={subjectDraft.classId}
                      onChange={(e) => setSubjectDraft({ ...subjectDraft, classId: e.target.value })}
                    >
                      <option value="">Select Class</option>
                      {classes.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>

                    <select
                      className="input-field py-1.5 text-xs"
                      value={subjectDraft.subjectId}
                      onChange={(e) => setSubjectDraft({ ...subjectDraft, subjectId: e.target.value })}
                    >
                      <option value="">Select Subject</option>
                      {subjects.map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>

                    <input
                      type="date"
                      className="input-field py-1.5 text-xs"
                      value={subjectDraft.examDate}
                      onChange={(e) => setSubjectDraft({ ...subjectDraft, examDate: e.target.value })}
                    />
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Max Marks"
                        className="input-field w-24 py-1 text-xs"
                        value={subjectDraft.maxMarks}
                        onChange={(e) => setSubjectDraft({ ...subjectDraft, maxMarks: parseInt(e.target.value) || 100 })}
                      />
                      <input
                        type="number"
                        placeholder="Pass Marks"
                        className="input-field w-24 py-1 text-xs"
                        value={subjectDraft.passingMarks}
                        onChange={(e) => setSubjectDraft({ ...subjectDraft, passingMarks: parseInt(e.target.value) || 35 })}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleAddSubjectDraft}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to Date-Sheet
                    </button>
                  </div>

                  {/* Draft list */}
                  {examSubjectsList.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {examSubjectsList.map((item, idx) => {
                        const classNameStr = classes.find((c: any) => c.id === item.classId)?.name;
                        const subjectNameStr = subjects.find((s: any) => s.id === item.subjectId)?.name;
                        return (
                          <div key={idx} className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-lg text-xs border">
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-200">{classNameStr}</span> • <span className="text-indigo-600 font-semibold">{subjectNameStr}</span> ({formatDate(item.examDate)})
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubjectDraft(idx)}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button 
                  type="button" 
                  onClick={() => { setShowModal(false); setEditingExam(null); }} 
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={createExamMutation.isPending || updateExamMutation.isPending} 
                  className="px-5 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors shadow-soft flex items-center" 
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {(createExamMutation.isPending || updateExamMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingExam ? 'Update Exam' : 'Schedule Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Paper to Existing Exam Modal */}
      {addPaperExamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setAddPaperExamId(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Add Paper to Exam Date-Sheet
              </h2>
              <button onClick={() => setAddPaperExamId(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addPaperMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Select Class / Batch *</label>
                <select
                  required
                  className="input-field"
                  value={paperForm.classId}
                  onChange={(e) => setPaperForm({ ...paperForm, classId: e.target.value })}
                >
                  <option value="">Select Class</option>
                  {classes.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Select Subject *</label>
                <select
                  required
                  className="input-field"
                  value={paperForm.subjectId}
                  onChange={(e) => setPaperForm({ ...paperForm, subjectId: e.target.value })}
                >
                  <option value="">Select Subject</option>
                  {subjects.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Exam Date (DD-MM-YYYY) *
                  {targetExamForPaper && (
                    <span className="block text-[11px] font-normal text-indigo-600 dark:text-indigo-400">
                      Must be between {formatDate(targetExamForPaper.startDate)} and {formatDate(targetExamForPaper.endDate)}
                    </span>
                  )}
                </label>
                <input
                  required
                  type="date"
                  min={targetExamForPaper?.startDate ? new Date(targetExamForPaper.startDate).toISOString().slice(0, 10) : undefined}
                  max={targetExamForPaper?.endDate ? new Date(targetExamForPaper.endDate).toISOString().slice(0, 10) : undefined}
                  className="input-field"
                  value={paperForm.examDate}
                  onChange={(e) => setPaperForm({ ...paperForm, examDate: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Max Marks *</label>
                  <input
                    required
                    type="number"
                    className="input-field"
                    value={paperForm.maxMarks}
                    onChange={(e) => setPaperForm({ ...paperForm, maxMarks: parseInt(e.target.value) || 100 })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Pass Marks *</label>
                  <input
                    required
                    type="number"
                    className="input-field"
                    value={paperForm.passingMarks}
                    onChange={(e) => setPaperForm({ ...paperForm, passingMarks: parseInt(e.target.value) || 35 })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setAddPaperExamId(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addPaperMutation.isPending}
                  className="px-5 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-soft flex items-center"
                >
                  {addPaperMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Add to Date-Sheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!examToDelete}
        title="Delete Examination"
        message="Are you sure you want to delete this exam schedule? All linked class subject exam dates will be permanently removed."
        confirmText="Delete Exam"
        isDestructive={true}
        onConfirm={() => examToDelete && deleteExamMutation.mutate(examToDelete)}
        onCancel={() => setExamToDelete(null)}
      />
    </div>
  );
};

export default ExamsPage;
