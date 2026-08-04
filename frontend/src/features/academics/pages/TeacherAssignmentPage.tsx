import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { 
  Plus, Loader2, BookOpenCheck, UserCog, Trash2, Search, 
  GraduationCap, CheckCircle2, AlertTriangle, Calendar, Filter, Sparkles, UserCheck, RefreshCw, X, Edit2, ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../contexts/AuthContext';
import { Link } from 'react-router-dom';

export const TeacherAssignmentPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  // Step 1: Context Selection
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedNewSubjectId, setSelectedNewSubjectId] = useState<string>('');

  // Modal State for Teacher Assignment
  const [assignModalTarget, setAssignModalTarget] = useState<any | null>(null); // target classSubject item
  const [modalSelectedTeacherId, setModalSelectedTeacherId] = useState<string>('');
  const [modalSearchQuery, setModalSearchQuery] = useState<string>('');
  const [modalShowAllDepts, setModalShowAllDepts] = useState<boolean>(false);

  // 1. Fetch Academic Years
  const { data: academicYears = [] } = useQuery({
    queryKey: ['academic-years-assignment'],
    queryFn: async () => (await apiClient.get('/calendar/academic-years')).data.data || []
  });

  // Auto-select active academic year on load
  useEffect(() => {
    if (academicYears.length > 0 && !selectedAcademicYearId) {
      const activeYear = academicYears.find((ay: any) => ay.isActive) || academicYears[0];
      if (activeYear) setSelectedAcademicYearId(activeYear.id);
    }
  }, [academicYears, selectedAcademicYearId]);

  // 2. Fetch Classes
  const { data: allClasses = [] } = useQuery({
    queryKey: ['classes-assignment'],
    queryFn: async () => (await apiClient.get('/classes')).data.data || []
  });

  // Filter classes by selected Academic Year
  const availableClasses = useMemo(() => {
    if (!selectedAcademicYearId) return allClasses;
    return allClasses.filter((c: any) => c.academicYearId === selectedAcademicYearId);
  }, [allClasses, selectedAcademicYearId]);

  // Auto-select first class when availableClasses changes
  useEffect(() => {
    if (availableClasses.length > 0) {
      const currentExists = availableClasses.some((c: any) => c.id === selectedClassId);
      if (!currentExists) {
        setSelectedClassId(availableClasses[0].id);
      }
    } else {
      setSelectedClassId('');
    }
  }, [availableClasses]);

  // 3. Fetch Roster (Class-Subject mappings)
  const { data: fullRoster = [], isLoading: isLoadingRoster } = useQuery({
    queryKey: ['teacher-roster'],
    queryFn: async () => (await apiClient.get('/subjects/roster')).data.data || []
  });

  // 4. Fetch Master Subjects
  const { data: masterSubjects = [] } = useQuery({
    queryKey: ['subjects-master'],
    queryFn: async () => (await apiClient.get('/subjects')).data.data || []
  });

  // 5. Fetch Teachers
  const { data: teachers = [], isLoading: isLoadingTeachers } = useQuery({
    queryKey: ['teachers-assignment'],
    queryFn: async () => (await apiClient.get('/teachers')).data.data || []
  });

  // Selected Class details
  const currentClass = useMemo(() => {
    return allClasses.find((c: any) => c.id === selectedClassId);
  }, [allClasses, selectedClassId]);

  // Roster items for ONLY the selected class
  const classRoster = useMemo(() => {
    if (!selectedClassId) return [];
    return fullRoster.filter((r: any) => r.classId === selectedClassId);
  }, [fullRoster, selectedClassId]);

  // Subjects available to map (not already mapped to this class)
  const unmappedSubjects = useMemo(() => {
    const existingSubjectIds = new Set(classRoster.map((r: any) => r.subjectId));
    return masterSubjects.filter((s: any) => !existingSubjectIds.has(s.id));
  }, [masterSubjects, classRoster]);

  // Completion metrics for current class
  const classMetrics = useMemo(() => {
    const total = classRoster.length;
    const assigned = classRoster.filter((r: any) => {
      const teacherObj = (r.teacherAssignments && r.teacherAssignments[0]?.teacher) || (r.teachers && r.teachers[0]?.teacher);
      return !!teacherObj;
    }).length;
    return {
      total,
      assigned,
      pending: total - assigned,
      percentage: total > 0 ? Math.round((assigned / total) * 100) : 0
    };
  }, [classRoster]);

  // Mutation: Map Subject to Class
  const assignSubjectToClass = useMutation({
    mutationFn: async () => {
      return (await apiClient.post('/subjects/assign-class', {
        classId: selectedClassId,
        subjectId: selectedNewSubjectId
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-roster'] });
      toast.success('Subject added to class successfully!');
      setSelectedNewSubjectId('');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to map subject to class.');
    }
  });

  // Mutation: Assign Teacher to Class-Subject
  const assignTeacherToSubject = useMutation({
    mutationFn: async ({ classSubjectId, teacherId }: { classSubjectId: string; teacherId: string }) => {
      return (await apiClient.post('/subjects/assign-teacher', {
        classSubjectId,
        teacherId
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-roster'] });
      toast.success('✓ Teacher Assigned Successfully');
      setAssignModalTarget(null);
      setModalSelectedTeacherId('');
      setModalSearchQuery('');
      setModalShowAllDepts(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to assign teacher.');
    }
  });

  // Mutation: Unmap Subject from Class
  const unmapSubjectFromClass = useMutation({
    mutationFn: async (classSubjectId: string) => {
      return (await apiClient.delete(`/subjects/class-subject/${classSubjectId}`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-roster'] });
      toast.success('Subject removed from class');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to remove subject');
    }
  });

  // Modal teacher filter logic
  const modalTeacherList = useMemo(() => {
    if (!assignModalTarget) return [];
    const subjectName = assignModalTarget.subject?.name || '';
    const normSubject = subjectName.toLowerCase();

    // 1. Department matching
    const deptMatched = teachers.filter((t: any) => {
      if (!t.department) return false;
      const dept = t.department.toLowerCase();
      return normSubject.includes(dept) || dept.includes(normSubject) || 
             (normSubject.startsWith(dept.slice(0, 3))) || (dept.startsWith(normSubject.slice(0, 3)));
    });

    const candidatePool = (modalShowAllDepts || deptMatched.length === 0) ? teachers : deptMatched;

    // 2. Search query filter inside candidate pool
    if (!modalSearchQuery.trim()) return candidatePool;
    const q = modalSearchQuery.toLowerCase().trim();
    return candidatePool.filter((t: any) => {
      const name = `${t.firstName} ${t.lastName}`.toLowerCase();
      const empId = (t.employeeId || '').toLowerCase();
      const dept = (t.department || '').toLowerCase();
      return name.includes(q) || empId.includes(q) || dept.includes(q);
    });
  }, [assignModalTarget, teachers, modalShowAllDepts, modalSearchQuery]);

  // Open modal handler
  const openAssignModal = (item: any) => {
    const currentAssigned = (item.teacherAssignments && item.teacherAssignments[0]?.teacher) || (item.teachers && item.teachers[0]?.teacher);
    setAssignModalTarget(item);
    setModalSelectedTeacherId(currentAssigned?.id || '');
    setModalSearchQuery('');
    setModalShowAllDepts(false);
  };

  if (isLoadingTeachers || isLoadingRoster) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  // Prerequisite Check: No Teachers Found
  if (teachers.length === 0) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 bg-purple-50 dark:bg-purple-900/30 text-purple-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <UserCog className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">No Teachers Found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Please create teachers in the Teachers module before assigning subject teachers.
        </p>
        <Link
          to="/teachers"
          className="inline-flex items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-soft"
        >
          Go to Teachers Module
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Teacher <span className="gradient-text">Assignment</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configure class subjects and assign subject teachers class by class.
        </p>
      </div>

      {/* STEP 1: Academic Year & Class Selection */}
      <div className="card p-5 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Step 1: Select Academic Context
          </span>
          {currentClass && (
            <span className="text-xs font-extrabold px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full">
              {currentClass.name}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Academic Year Selector */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              Academic Year *
            </label>
            <select
              value={selectedAcademicYearId}
              onChange={(e) => setSelectedAcademicYearId(e.target.value)}
              className="w-full input-field font-semibold text-sm py-2.5 bg-slate-50 dark:bg-slate-800"
            >
              {academicYears.map((ay: any) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name} {ay.isActive ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Class Selector */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              Class *
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full input-field font-extrabold text-sm py-2.5 bg-slate-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400"
            >
              {availableClasses.length === 0 ? (
                <option value="">-- No Classes Found for Year --</option>
              ) : (
                availableClasses.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </div>

      {/* STEP 2: Single Class Dashboard & Subject Teacher Management */}
      {!selectedClassId ? (
        <div className="card p-12 text-center text-slate-400 text-sm border border-slate-100 dark:border-slate-800 rounded-2xl">
          Please select a class above to configure its subjects and teachers.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Class Completion & Overview Card */}
          <div className="card p-5 border border-indigo-100 dark:border-indigo-900/40 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-purple-50/20 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 rounded-2xl shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white font-extrabold flex items-center justify-center text-lg shadow-soft">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {currentClass?.name}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Managing subjects & teacher assignments for {currentClass?.name}
                  </p>
                </div>
              </div>

              {/* Progress Bar & Status Metric */}
              <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700 shrink-0 min-w-[260px]">
                <div className="flex items-center justify-between mb-1.5 text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">Class Progress</span>
                  <span className={classMetrics.percentage === 100 ? 'text-emerald-600 font-extrabold' : 'text-indigo-600 font-extrabold'}>
                    {classMetrics.assigned} / {classMetrics.total} Assigned ({classMetrics.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 rounded-full ${classMetrics.percentage === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                    style={{ width: `${classMetrics.percentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Visual Subject Checklist Status */}
            {classRoster.length > 0 && (
              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Roster Status:</span>
                {classRoster.map((r: any) => {
                  const teacherObj = (r.teacherAssignments && r.teacherAssignments[0]?.teacher) || (r.teachers && r.teachers[0]?.teacher);
                  return (
                    <span
                      key={r.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-2xs ${
                        teacherObj
                          ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                          : 'bg-amber-100/90 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'
                      }`}
                    >
                      {teacherObj ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      )}
                      <span>{r.subject?.name}</span>
                      {teacherObj && <span className="font-normal opacity-80">({teacherObj.firstName})</span>}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Map Subject Bar */}
          {isAdmin && (
            <div className="card p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-300 shrink-0">
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Add Subject to {currentClass?.name}:</span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md">
                <select
                  value={selectedNewSubjectId}
                  onChange={(e) => setSelectedNewSubjectId(e.target.value)}
                  className="input-field py-1.5 text-xs bg-white dark:bg-slate-800 font-medium flex-1"
                >
                  <option value="">-- Choose Available Subject --</option>
                  {unmappedSubjects.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (!selectedNewSubjectId) {
                      toast.error('Please choose a subject first.');
                      return;
                    }
                    assignSubjectToClass.mutate();
                  }}
                  disabled={assignSubjectToClass.isPending || !selectedNewSubjectId}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-soft flex items-center gap-1 shrink-0 disabled:opacity-50"
                >
                  {assignSubjectToClass.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  Add Subject
                </button>
              </div>
            </div>
          )}

          {/* Clean Subject Table / List */}
          {classRoster.length === 0 ? (
            <div className="card p-12 text-center space-y-3 border border-slate-100 dark:border-slate-800 rounded-2xl">
              <BookOpenCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-slate-600 dark:text-slate-300 font-bold text-sm">No subjects added to {currentClass?.name} yet.</p>
              <p className="text-slate-400 text-xs">Use the bar above to add subjects to this class.</p>
            </div>
          ) : (
            <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpenCheck className="w-4 h-4 text-indigo-600" />
                  Subjects & Assigned Teachers for {currentClass?.name}
                </h3>
                <span className="text-xs font-bold text-slate-500">
                  {classRoster.length} Subjects
                </span>
              </div>              {/* Mobile Card Box Layout (block md:hidden) */}
              <div className="block md:hidden p-3 space-y-3">
                {classRoster.map((r: any) => {
                  const assignedTeacher = (r.teacherAssignments && r.teacherAssignments[0]?.teacher) || (r.teachers && r.teachers[0]?.teacher);
                  return (
                    <div key={r.id} className="mobile-card-box p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 shadow-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-base">
                            {r.subject?.name}
                          </h4>
                          <span className="font-mono text-xs text-slate-500 font-semibold">
                            Code: {r.subject?.code}
                          </span>
                        </div>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => unmapSubjectFromClass.mutate(r.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                            title="Remove Subject from Class"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400">Assigned Teacher</p>
                          {assignedTeacher ? (
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-6.5 h-6.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold flex items-center justify-center text-xs shrink-0">
                                {assignedTeacher.firstName[0]}
                              </div>
                              <div>
                                <p className="font-bold text-xs text-slate-900 dark:text-white">
                                  {assignedTeacher.firstName} {assignedTeacher.lastName}
                                </p>
                                <p className="text-[10px] text-slate-400 font-medium">
                                  {assignedTeacher.department || 'Staff'} &bull; {assignedTeacher.employeeId}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 mt-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Unassigned
                            </span>
                          )}
                        </div>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openAssignModal(r)}
                            className={`px-3 py-1.5 rounded-xl font-extrabold text-xs transition-colors shadow-soft flex items-center gap-1 cursor-pointer shrink-0 ${
                              assignedTeacher 
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200' 
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            }`}
                          >
                            {assignedTeacher ? <Edit2 className="w-3.5 h-3.5 text-indigo-500" /> : <Plus className="w-3.5 h-3.5" />}
                            {assignedTeacher ? 'Change' : 'Assign'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View (hidden md:block) */}
              <div className="hidden md:block overflow-x-auto custom-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/80 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      <th className="px-5 py-3">Subject Name</th>
                      <th className="px-5 py-3">Course Code</th>
                      <th className="px-5 py-3">Assigned Teacher</th>
                      {isAdmin && <th className="px-5 py-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {classRoster.map((r: any) => {
                      const assignedTeacher = (r.teacherAssignments && r.teacherAssignments[0]?.teacher) || (r.teachers && r.teachers[0]?.teacher);

                      return (
                        <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                          {/* Subject Name */}
                          <td className="px-5 py-4 font-extrabold text-slate-900 dark:text-white text-sm">
                            {r.subject?.name}
                          </td>

                          {/* Course Code */}
                          <td className="px-5 py-4 font-mono font-semibold text-slate-500">
                            {r.subject?.code}
                          </td>

                          {/* Assigned Teacher Display */}
                          <td className="px-5 py-4">
                            {assignedTeacher ? (
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold flex items-center justify-center text-xs shadow-sm">
                                  {assignedTeacher.firstName[0]}
                                </div>
                                <div>
                                  <p className="font-extrabold text-slate-900 dark:text-white">
                                    {assignedTeacher.firstName} {assignedTeacher.lastName}
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-medium">
                                    {assignedTeacher.department ? `${assignedTeacher.department} Dept` : 'Staff'} &bull; ID: {assignedTeacher.employeeId}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/30">
                                <AlertTriangle className="w-3 h-3 text-amber-500" /> None
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          {isAdmin && (
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => openAssignModal(r)}
                                  className={`px-3.5 py-1.5 rounded-xl font-extrabold text-xs transition-colors shadow-soft flex items-center gap-1.5 cursor-pointer ${
                                    assignedTeacher 
                                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200' 
                                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                  }`}
                                >
                                  {assignedTeacher ? <Edit2 className="w-3.5 h-3.5 text-indigo-500" /> : <Plus className="w-3.5 h-3.5" />}
                                  {assignedTeacher ? 'Change' : 'Assign'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => unmapSubjectFromClass.mutate(r.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                                  title="Remove Subject from Class"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* POPUP MODAL: Assign / Change Subject Teacher */}
      {assignModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setAssignModalTarget(null)} />
          
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-indigo-600" />
                  Assign {assignModalTarget.subject?.name} Teacher
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Class: <strong className="text-slate-700 dark:text-slate-300">{currentClass?.name}</strong> &bull; Code: <span className="font-mono">{assignModalTarget.subject?.code}</span>
                </p>
              </div>
              <button onClick={() => setAssignModalTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Department Match Indicator & Filter Toggle */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {!modalShowAllDepts ? (
                  <span>Showing <strong className="text-indigo-600 dark:text-indigo-400">{assignModalTarget.subject?.name} Department</strong></span>
                ) : (
                  <span>Showing All Staff Across Departments</span>
                )}
              </span>

              <button
                type="button"
                onClick={() => setModalShowAllDepts(!modalShowAllDepts)}
                className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
              >
                {modalShowAllDepts ? '🔒 Auto-Filter Dept' : '🌐 Show All Teachers'}
              </button>
            </div>

            {/* Search Bar inside Modal */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={`Search teacher by name, Emp ID...`}
                value={modalSearchQuery}
                onChange={(e) => setModalSearchQuery(e.target.value)}
                className="w-full input-field pl-9 py-2 text-xs font-medium"
              />
            </div>

            {/* Selectable Teacher List */}
            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
              {modalTeacherList.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No matching teachers found. Try clicking <strong className="text-indigo-600">"Show All Teachers"</strong> above.
                </div>
              ) : (
                modalTeacherList.map((t: any) => {
                  const isSelected = modalSelectedTeacherId === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => setModalSelectedTeacherId(t.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected 
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 shadow-sm' 
                          : 'border-slate-100 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-slate-700/40 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-xs ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}>
                          {t.firstName[0]}
                        </div>
                        <div>
                          <p className="font-extrabold text-xs">
                            {t.firstName} {t.lastName}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            {t.department ? `${t.department} Dept` : 'Staff'} &bull; ID: {t.employeeId}
                          </p>
                        </div>
                      </div>

                      {isSelected && (
                        <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setAssignModalTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!modalSelectedTeacherId) {
                    toast.error('Please select a teacher from the list first.');
                    return;
                  }
                  assignTeacherToSubject.mutate({
                    classSubjectId: assignModalTarget.id,
                    teacherId: modalSelectedTeacherId
                  });
                }}
                disabled={assignTeacherToSubject.isPending || !modalSelectedTeacherId}
                className="px-5 py-2 text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors shadow-soft flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {assignTeacherToSubject.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAssignmentPage;
