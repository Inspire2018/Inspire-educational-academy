import React, { useState } from 'react';
import { useSubjects, useCreateSubject } from '../hooks/useAcademics';
import { BookOpen, Plus, Layers, Loader2, BookCheck, Trash2, Edit3, Search, Filter, ShieldAlert, X, CheckSquare, Square } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../services/apiClient';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { academicsKeys } from '../queries/academicsKeys';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useAuth } from '../../../contexts/AuthContext';
import { useAcademicYearContext } from '../../../contexts/AcademicYearContext';

export const SubjectsPage = () => {
  const { user: authUser } = useAuth();
  const { selectedAcademicYearId } = useAcademicYearContext();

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

  // Filter States
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Creation Form State
  const [newSubject, setNewSubject] = useState({ name: '', code: '', type: 'THEORY', displayOrder: 0 });
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [classSearchTerm, setClassSearchTerm] = useState<string>('');

  // Modals State
  const [subjectToEdit, setSubjectToEdit] = useState<any | null>(null);
  const [editClassIds, setEditClassIds] = useState<string[]>([]);
  const [editClassSearchTerm, setEditClassSearchTerm] = useState<string>('');
  const [subjectToDelete, setSubjectToDelete] = useState<string | null>(null);
  const [usageWarningMsg, setUsageWarningMsg] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Fetch Classes for Multi-Select Checklist and Filter Dropdown
  const { data: rawClasses = [] } = useQuery({
    queryKey: ['classes-subjects-page'],
    queryFn: async () => {
      const { data } = await apiClient.get('/classes');
      return data.data || [];
    }
  });

  const classesList = Array.isArray(rawClasses) ? rawClasses : (rawClasses?.data || []);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedClassIds.length === 0) {
      toast.error('Please select at least one applicable class for this subject.');
      return;
    }
    try {
      await createSubjectMutation.mutateAsync({
        ...newSubject,
        classIds: selectedClassIds
      });
      toast.success('Subject created and mapped to classes successfully');
      setNewSubject({ name: '', code: '', type: 'THEORY', displayOrder: 0 });
      setSelectedClassIds([]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create subject');
    }
  };

  const handleOpenEditModal = (subject: any) => {
    setSubjectToEdit(subject);
    const mappedIds = subject.classSubjects?.map((cs: any) => cs.classId) || [];
    setEditClassIds(mappedIds);
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectToEdit) return;
    try {
      setIsUpdating(true);
      await apiClient.put(`/subjects/${subjectToEdit.id}`, {
        name: subjectToEdit.name,
        code: subjectToEdit.code,
        type: subjectToEdit.type,
        displayOrder: parseInt(subjectToEdit.displayOrder) || 0,
        classIds: editClassIds
      });
      toast.success('Subject details and class mappings updated successfully');
      queryClient.invalidateQueries({ queryKey: academicsKeys.subjects() });
      setSubjectToEdit(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to update subject';
      if (msg.includes('Currently used in')) {
        setUsageWarningMsg(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    try {
      await apiClient.delete(`/subjects/${id}`);
      toast.success('Subject removed');
      queryClient.invalidateQueries({ queryKey: academicsKeys.subjects() });
      setSubjectToDelete(null);
    } catch (err: any) {
      setSubjectToDelete(null);
      const msg = err?.response?.data?.message || 'Failed to delete subject';
      if (msg.includes('Currently used in')) {
        setUsageWarningMsg(msg);
      } else {
        toast.error(msg);
      }
    }
  };

  const toggleClassSelection = (cId: string, currentList: string[], setList: (val: string[]) => void) => {
    if (currentList.includes(cId)) {
      setList(currentList.filter(id => id !== cId));
    } else {
      setList([...currentList, cId]);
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

  // Apply Academic Year, Class, and Search Filters
  let subjects = (isStudent || isParent)
    ? rawSubjects.filter((s: any) => 
        s.classSubjects && s.classSubjects.length > 0
          ? s.classSubjects.some((cs: any) => studentClassIds.includes(cs.classId))
          : true
      )
    : rawSubjects;

  if (selectedAcademicYearId) {
    subjects = subjects.filter((s: any) =>
      s.classSubjects?.some((cs: any) => cs.class?.academicYearId === selectedAcademicYearId)
    );
  }

  if (selectedClassId) {
    subjects = subjects.filter((s: any) =>
      s.classSubjects?.some((cs: any) => cs.classId === selectedClassId)
    );
  }

  if (searchTerm.trim()) {
    const st = searchTerm.trim().toLowerCase();
    subjects = subjects.filter((s: any) =>
      s.name.toLowerCase().includes(st) || s.code.toLowerCase().includes(st)
    );
  }

  const theoryCount = subjects.filter((s: any) => s.type === 'THEORY').length;
  const practicalCount = subjects.filter((s: any) => s.type === 'PRACTICAL' || s.type === 'LAB').length;

  const filteredCreationClasses = classesList.filter((c: any) =>
    c.name.toLowerCase().includes(classSearchTerm.toLowerCase())
  );

  const filteredEditClasses = classesList.filter((c: any) =>
    c.name.toLowerCase().includes(editClassSearchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12 font-sans">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Subject <span className="text-indigo-600">{isAdmin ? 'Management' : 'Directory'}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isAdmin
            ? 'Define academic subjects and map them directly to applicable classes upon creation.'
            : 'Inspect curriculum subjects, course codes, and department classifications.'}
        </p>
      </div>

      {/* Top Toolbar Filter Card */}
      <div className="card p-4 border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
            <Filter className="w-4 h-4 text-indigo-600" /> Filter by Class:
          </div>

          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="input-field py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 cursor-pointer max-w-xs"
          >
            <option value="">-- All Classes --</option>
            {classesList.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name} ({c.academicYear?.name || 'Session'})</option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search subject name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-9 py-1.5 text-xs font-medium"
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 stagger-children">
        <div className="card p-4 flex items-center gap-4 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Subjects</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">{subjects.length}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-4 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600">
            <BookCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Theory</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">{theoryCount}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-4 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs col-span-2 sm:col-span-1">
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Practical / Lab</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">{practicalCount}</p>
          </div>
        </div>
      </div>

      {/* Create Subject Form Card with Searchable Class Checklist (Admin Only) */}
      {isAdmin && (
        <div className="card p-6 border border-slate-200 dark:border-slate-800 shadow-xs rounded-2xl bg-white dark:bg-slate-900 space-y-6">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create New Subject</h2>
              <p className="text-xs text-slate-500">Select applicable classes at creation time for automatic curriculum mapping.</p>
            </div>
          </div>

          <form onSubmit={handleCreateSubject} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Subject Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics"
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  className="input-field py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Course Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MATH-101"
                  value={newSubject.code}
                  onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                  className="input-field py-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Type *</label>
                <select
                  value={newSubject.type}
                  onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                  className="input-field py-2"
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
                  className="input-field py-2"
                />
              </div>
            </div>

            {/* Applicable Classes Searchable Multi-Select Checklist */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  Applicable Classes * <span className="text-indigo-600 font-normal">({selectedClassIds.length} Selected)</span>
                </label>
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search classes..."
                    value={classSearchTerm}
                    onChange={(e) => setClassSearchTerm(e.target.value)}
                    className="input-field pl-8 py-1.5 text-xs w-full"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                {filteredCreationClasses.length === 0 ? (
                  <p className="text-slate-400 italic text-xs col-span-full">No classes found.</p>
                ) : (
                  filteredCreationClasses.map((c: any) => {
                    const isChecked = selectedClassIds.includes(c.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => toggleClassSelection(c.id, selectedClassIds, setSelectedClassIds)}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                          isChecked
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={createSubjectMutation.isPending}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-bold text-xs transition-colors shadow-soft flex items-center justify-center gap-2 cursor-pointer"
              >
                {createSubjectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create & Map Subject
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Categorized Subjects Section */}
      <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs rounded-2xl bg-white dark:bg-slate-900">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Curriculum Subjects List</h2>
          <span className="text-xs font-semibold px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-mono shrink-0">
            {subjects.length} Subjects Displayed
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium">No subjects found matching selected class filter or search query.</p>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Desktop & Mobile Categorized Display */}
            {['THEORY', 'PRACTICAL', 'LAB', 'OTHER'].map((catType) => {
              const catSubjects = subjects.filter((s: any) => s.type === catType || (catType === 'PRACTICAL' && s.type === 'LAB'));
              if (catSubjects.length === 0 && catType === 'LAB') return null;
              if (catSubjects.length === 0) return null;

              return (
                <div key={catType} className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <span className={`w-2.5 h-2.5 rounded-full ${
                      catType === 'THEORY' ? 'bg-blue-600' :
                      catType === 'PRACTICAL' || catType === 'LAB' ? 'bg-emerald-600' :
                      'bg-purple-600'
                    }`} />
                    <h3 className="text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                      {catType === 'THEORY' ? '📘 THEORY SUBJECTS' : catType === 'PRACTICAL' || catType === 'LAB' ? '📗 PRACTICAL / LAB SUBJECTS' : '📙 OTHER SUBJECTS'} ({catSubjects.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {catSubjects.map((subject: any) => (
                      <div key={subject.id} className="p-4 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between gap-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white text-sm">{subject.name}</p>
                            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-bold mt-0.5">Code: {subject.code}</p>
                          </div>

                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditModal(subject)}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors"
                                title="Edit Subject & Class Mappings"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setSubjectToDelete(subject.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                title="Delete Subject"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Applicable Classes Badges */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Mapped Classes:</p>
                          <div className="flex flex-wrap gap-1">
                            {subject.classSubjects && subject.classSubjects.length > 0 ? (
                              subject.classSubjects.map((cs: any) => (
                                <span key={cs.id} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md text-[10px] font-bold">
                                  {cs.class?.name || 'Class'}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">No class assigned</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Subject Modal with Searchable Class Checklist */}
      {subjectToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setSubjectToEdit(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-indigo-600" /> Edit Subject & Class Mappings
              </h3>
              <button onClick={() => setSubjectToEdit(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubject} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject Name *</label>
                  <input
                    type="text"
                    required
                    value={subjectToEdit.name}
                    onChange={(e) => setSubjectToEdit({ ...subjectToEdit, name: e.target.value })}
                    className="input-field py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Course Code *</label>
                  <input
                    type="text"
                    required
                    value={subjectToEdit.code}
                    onChange={(e) => setSubjectToEdit({ ...subjectToEdit, code: e.target.value })}
                    className="input-field py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject Type *</label>
                  <select
                    value={subjectToEdit.type}
                    onChange={(e) => setSubjectToEdit({ ...subjectToEdit, type: e.target.value })}
                    className="input-field py-2"
                  >
                    <option value="THEORY">Theory</option>
                    <option value="PRACTICAL">Practical</option>
                    <option value="LAB">Lab</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={subjectToEdit.displayOrder}
                    onChange={(e) => setSubjectToEdit({ ...subjectToEdit, displayOrder: e.target.value })}
                    className="input-field py-2"
                  />
                </div>
              </div>

              {/* Edit Applicable Classes Checklist */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    Applicable Classes <span className="text-indigo-600 font-normal">({editClassIds.length} Selected)</span>
                  </label>
                  <div className="relative w-full sm:w-48">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search..."
                      value={editClassSearchTerm}
                      onChange={(e) => setEditClassSearchTerm(e.target.value)}
                      className="input-field pl-8 py-1.5 text-xs w-full"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {filteredEditClasses.length === 0 ? (
                    <p className="text-slate-400 italic text-xs col-span-full">No classes found.</p>
                  ) : (
                    filteredEditClasses.map((c: any) => {
                      const isChecked = editClassIds.includes(c.id);
                      return (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => toggleClassSelection(c.id, editClassIds, setEditClassIds)}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                            isChecked
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{c.name}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSubjectToEdit(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-soft flex items-center gap-2 cursor-pointer"
                >
                  {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safe Delete Usage Warning Modal */}
      {usageWarningMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setUsageWarningMsg(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Cannot Unassign / Delete Subject</h3>
                <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Dependency Safety Lock Active</p>
              </div>
            </div>

            <div className="p-4 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl whitespace-pre-line text-xs font-medium text-slate-800 dark:text-slate-200">
              {usageWarningMsg}
            </div>

            <button
              onClick={() => setUsageWarningMsg(null)}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md cursor-pointer"
            >
              Understand & Dismiss
            </button>
          </div>
        </div>
      )}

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
