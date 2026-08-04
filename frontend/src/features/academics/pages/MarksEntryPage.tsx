import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useExams } from '../hooks/useAcademics';
import { useAuth } from '../../../contexts/AuthContext';
import { BookOpen, Save, Loader2, ShieldAlert, Edit3, Lock, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

export const MarksEntryPage = () => {
  const { user: authUser } = useAuth();
  const queryClient = useQueryClient();

  // Query full auth profile for student enrollments
  const { data: meResponse } = useQuery({
    queryKey: ['auth-me'],
    queryFn: async () => (await apiClient.get('/auth/me')).data.data
  });

  const user = meResponse || authUser;
  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';
  const isPersonalView = isStudent || isParent;

  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedExamSubjectId, setSelectedExamSubjectId] = useState('');
  const [marksState, setMarksState] = useState<Record<string, { marksObtained: number; remarks: string }>>({});

  // Queries
  const { data: rawClasses = [], isLoading: isLoadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => (await apiClient.get('/classes')).data.data
  });

  const { data: examsData, isLoading: isLoadingExams } = useExams();
  const exams = examsData?.data || (Array.isArray(examsData) ? examsData : []);

  // Filter classes:
  // For TEACHER role: filter to assigned classes
  // For STUDENT / PARENT role: filter to enrolled class ONLY
  const childEnrollments = user?.parentProfile?.students?.[0]?.enrollments || [];
  const studentEnrollments = isStudent
    ? (user?.studentProfile?.enrollments || [])
    : isParent
    ? childEnrollments
    : [];

  const studentClassIds = studentEnrollments.map((en: any) => en.classId);

  const teacherId = (user as any)?.teacherProfile?.id;

  // Fetch Full Roster (Teacher Assignments) & Teacher Timetable for teacher class resolution
  const { data: fullRosterData = [] } = useQuery({
    queryKey: ['teacher-roster-marks'],
    queryFn: async () => {
      const res = await apiClient.get('/subjects/roster');
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isTeacher && !!teacherId
  });
  const fullRoster = Array.isArray(fullRosterData) ? fullRosterData : [];

  const { data: teacherPeriodsData = [] } = useQuery({
    queryKey: ['timetable-teacher-marks', teacherId],
    queryFn: async () => {
      if (!teacherId) return [];
      const res = await apiClient.get(`/timetable/teacher/${teacherId}`);
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isTeacher && !!teacherId
  });
  const teacherPeriods = Array.isArray(teacherPeriodsData) ? teacherPeriodsData : [];

  // Compute teacher assigned class IDs
  const teacherAssignedClassIds = React.useMemo(() => {
    if (!isTeacher || !teacherId) return [];

    const classIds = new Set<string>();

    rawClasses.forEach((c: any) => {
      if (c.teacherId === teacherId || c.teacher?.id === teacherId || c.teacher?.userId === user?.id) {
        classIds.add(c.id);
      }
    });

    fullRoster.forEach((r: any) => {
      const isAssignedInRoster = 
        r.teacherAssignments?.some((ta: any) => ta.teacherId === teacherId) ||
        r.teachers?.some((ta: any) => ta.teacherId === teacherId || ta.teacher?.id === teacherId);
      if (isAssignedInRoster && r.classId) {
        classIds.add(r.classId);
      }
    });

    teacherPeriods.forEach((p: any) => {
      if (p.classId) classIds.add(p.classId);
      if (p.class?.id) classIds.add(p.class.id);
    });

    return Array.from(classIds);
  }, [isTeacher, teacherId, rawClasses, fullRoster, teacherPeriods, user?.id]);

  const classes = isTeacher
    ? (teacherAssignedClassIds.length > 0 
        ? rawClasses.filter((c: any) => teacherAssignedClassIds.includes(c.id))
        : rawClasses)
    : isPersonalView
    ? rawClasses.filter((c: any) => studentClassIds.includes(c.id))
    : rawClasses;

  // Auto-select enrolled class for student / parent
  useEffect(() => {
    if (isPersonalView && classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
  }, [isPersonalView, classes, selectedClassId]);

  // Selected Exam object
  const selectedExam = exams.find((e: any) => e.id === selectedExamId);
  const examSubjects = selectedExam?.examSubjects || [];

  // Filter exam subjects for selected class
  const classExamSubjects = selectedClassId
    ? examSubjects.filter((es: any) => es.classSubject?.classId === selectedClassId)
    : [];

  // Selected Exam Subject Paper object
  const selectedPaper = classExamSubjects.find((es: any) => es.id === selectedExamSubjectId);

  // Check if current user has EDIT permissions for this specific paper
  const currentTeacherId = (user as any)?.teacherProfile?.id;
  const isAssignedSubjectTeacher = selectedPaper?.classSubject?.teacherAssignments?.some((ta: any) => ta.teacherId === currentTeacherId) || selectedPaper?.classSubject?.class?.teacherId === currentTeacherId;
  const canEdit = !isPersonalView && (isAdmin || isAssignedSubjectTeacher);

  // Fetch enrolled students for selected class
  const { data: students = [], isLoading: isLoadingStudents } = useQuery({
    queryKey: ['students-class', selectedClassId],
    queryFn: async () => {
      if (!selectedClassId) return [];
      const res = await apiClient.get('/students');
      const allStudents = res.data.data || [];
      return allStudents.filter((s: any) => s.enrollments?.some((en: any) => en.classId === selectedClassId));
    },
    enabled: !!selectedClassId
  });

  // Filter students displayed: for STUDENT or PARENT role, filter to ONLY the child student
  const loggedInStudentId = isStudent
    ? user?.studentProfile?.id
    : isParent
    ? user?.parentProfile?.students?.[0]?.id
    : undefined;

  const displayedStudents = isPersonalView && loggedInStudentId
    ? students.filter((s: any) => s.id === loggedInStudentId)
    : students;

  // Fetch existing results for this paper
  const { data: existingResults = [], isLoading: isLoadingResults } = useQuery({
    queryKey: ['exam-results', selectedExamSubjectId],
    queryFn: async () => {
      if (!selectedExamSubjectId) return [];
      const res = await apiClient.get(`/exams/class-marks?classId=${selectedClassId}&examId=${selectedExamId}`);
      const data = res.data.data;
      return data?.studentMarks || [];
    },
    enabled: !!selectedExamSubjectId && !!selectedClassId && !!selectedExamId
  });

  useEffect(() => {
    if (displayedStudents.length > 0) {
      const initialState: Record<string, { marksObtained: number; remarks: string }> = {};
      displayedStudents.forEach((s: any) => {
        const existingStudentResult = existingResults.find((er: any) => er.student.id === s.id);
        const paperResult = existingStudentResult?.subjectMarks?.[selectedExamSubjectId];
        initialState[s.id] = {
          marksObtained: paperResult ? paperResult.marksObtained : 0,
          remarks: ''
        };
      });
      setMarksState(initialState);
    }
  }, [displayedStudents, existingResults, selectedExamSubjectId]);

  const saveMarksMutation = useMutation({
    mutationFn: async () => {
      if (!canEdit) {
        throw new Error('You are in read-only view mode. Only assigned subject teachers can edit marks.');
      }
      const resultsArray = Object.entries(marksState).map(([studentId, data]) => ({
        studentId,
        marksObtained: Number(data.marksObtained),
        remarks: data.remarks || undefined
      }));

      return (await apiClient.post('/exams/marks', {
        examSubjectId: selectedExamSubjectId,
        results: resultsArray
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exam-results', selectedExamSubjectId] });
      toast.success('Marks register saved successfully');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err.message || 'Failed to save marks');
    }
  });

  const maxMarks = selectedPaper?.maxMarks || 100;
  const passMarks = selectedPaper?.passingMarks || 35;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {isPersonalView ? (isParent ? "My Child's Examination" : "My Examination") : 'Marks'} <span className="gradient-text">{isPersonalView ? 'Marks & Performance' : 'Register & View'}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isPersonalView
            ? (isParent ? "Inspect your child's personal examination scores, grades, and academic performance." : "Inspect your personal examination scores, grades, and academic performance.")
            : 'View examination marks. Assigned subject teachers can edit and save student scores.'}
        </p>
      </div>

      {/* Control Selector Panel */}
      <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
            1. Select Examination *
          </label>
          {isLoadingExams ? (
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading exams...
            </div>
          ) : (
            <select
              className="input-field"
              value={selectedExamId}
              onChange={(e) => {
                setSelectedExamId(e.target.value);
                if (!isPersonalView) setSelectedClassId('');
                setSelectedExamSubjectId('');
              }}
            >
              <option value="">Choose Exam</option>
              {exams.map((ex: any) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.type})
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
            2. {isPersonalView ? 'Your Enrolled Class' : 'Select Class / Batch'} *
          </label>
          {isLoadingClasses ? (
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading classes...
            </div>
          ) : isTeacher && classes.length === 0 ? (
            <div className="p-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 rounded-xl text-xs font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              No assigned classes
            </div>
          ) : (
            <select
              disabled={!selectedExamId}
              className="input-field disabled:opacity-50"
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedExamSubjectId('');
              }}
            >
              <option value="">Choose Class</option>
              {classes.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
            3. Select Subject Paper *
          </label>
          <select
            disabled={!selectedClassId || classExamSubjects.length === 0}
            className="input-field disabled:opacity-50"
            value={selectedExamSubjectId}
            onChange={(e) => setSelectedExamSubjectId(e.target.value)}
          >
            <option value="">Choose Subject Paper</option>
            {classExamSubjects.map((es: any) => (
              <option key={es.id} value={es.id}>
                {es.classSubject?.subject?.name} (Max: {es.maxMarks})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Register Form */}
      {!selectedExamSubjectId ? (
        <div className="card p-12 text-center text-slate-500 border border-slate-100 dark:border-slate-800">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">Select Exam & Subject Paper</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
            Choose the examination and subject paper from the control panel above to load {isPersonalView ? (isParent ? "your child's paper score" : "your personal paper score") : 'student marks register'}.
          </p>
        </div>
      ) : isLoadingStudents || isLoadingResults ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : displayedStudents.length === 0 ? (
        <div className="card p-12 text-center text-slate-500 border border-slate-100 dark:border-slate-800">
          <p className="text-base font-semibold">No Marks Record Found</p>
          <p className="text-sm text-slate-400 mt-1">There are no student marks entered for this examination paper yet.</p>
        </div>
      ) : (
        <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
          {/* Paper Info Banner */}
          <div className="p-5 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                  {selectedPaper?.classSubject?.subject?.name} • {isPersonalView ? (isParent ? "Child's Marks Record" : "My Marks") : "Marks Register"}
                </h2>
                {isPersonalView ? (
                  <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 rounded-full text-xs font-bold flex items-center gap-1">
                    <Eye className="w-3 h-3" /> Personal Record View
                  </span>
                ) : !canEdit ? (
                  <span className="px-2.5 py-1 bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 rounded-full text-xs font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Read-Only View
                  </span>
                ) : (
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full text-xs font-bold flex items-center gap-1">
                    <Edit3 className="w-3 h-3" /> Assigned Teacher Editing
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
                Class: {selectedPaper?.classSubject?.class?.name} | Maximum Marks: <span className="font-bold text-slate-800 dark:text-slate-200">{maxMarks}</span> | Pass Marks: <span className="font-bold text-emerald-600">{passMarks}</span>
              </p>
            </div>

            {canEdit && (
              <button
                disabled={saveMarksMutation.isPending}
                onClick={() => saveMarksMutation.mutate()}
                className="px-6 py-2.5 bg-primary text-white font-semibold text-sm rounded-xl hover:bg-primary-dark transition-colors shadow-soft flex items-center justify-center disabled:opacity-50 shrink-0"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {saveMarksMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Marks Register
              </button>
            )}
          </div>

          {/* Student Marks Table */}
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden p-3 space-y-3">
              {displayedStudents.map((student: any) => {
                const state = marksState[student.id] || { marksObtained: 0, remarks: '' };
                const pct = maxMarks > 0 ? (state.marksObtained / maxMarks) * 100 : 0;
                const isPass = state.marksObtained >= passMarks;

                return (
                  <div key={student.id} className="mobile-card-box space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{student.firstName} {student.lastName}</p>
                        <p className="text-xs text-slate-400 font-mono">Adm: {student.admissionNumber}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${isPass ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                        {isPass ? 'PASS' : 'FAIL'} ({pct.toFixed(0)}%)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Marks Obtained</label>
                        <input
                          type="number"
                          disabled={!canEdit}
                          min={0}
                          max={maxMarks}
                          value={state.marksObtained}
                          onChange={(e) => setMarksState({
                            ...marksState,
                            [student.id]: { ...state, marksObtained: Math.min(maxMarks, Math.max(0, Number(e.target.value))) }
                          })}
                          className="input-field text-sm font-bold font-mono py-1 mt-1 disabled:opacity-75 disabled:bg-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Remarks</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          placeholder="Optional..."
                          value={state.remarks}
                          onChange={(e) => setMarksState({
                            ...marksState,
                            [student.id]: { ...state, remarks: e.target.value }
                          })}
                          className="input-field text-xs py-1 mt-1 disabled:opacity-75 disabled:bg-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5">Admission No</th>
                    <th className="px-6 py-3.5">Student Name</th>
                    <th className="px-6 py-3.5">Marks Obtained (out of {maxMarks})</th>
                    <th className="px-6 py-3.5">Percentage</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {displayedStudents.map((student: any) => {
                    const state = marksState[student.id] || { marksObtained: 0, remarks: '' };
                    const pct = maxMarks > 0 ? (state.marksObtained / maxMarks) * 100 : 0;
                    const isPass = state.marksObtained >= passMarks;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs font-bold text-slate-500">
                          {student.admissionNumber}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                          {student.firstName} {student.lastName}
                        </td>
                        <td className="px-6 py-4">
                          <input
                            type="number"
                            disabled={!canEdit}
                            min={0}
                            max={maxMarks}
                            value={state.marksObtained}
                            onChange={(e) => setMarksState({
                              ...marksState,
                              [student.id]: { ...state, marksObtained: Math.min(maxMarks, Math.max(0, Number(e.target.value))) }
                            })}
                            className="input-field w-32 font-mono font-bold text-slate-900 dark:text-white py-1.5 disabled:opacity-75 disabled:bg-slate-100 dark:disabled:bg-slate-800"
                          />
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {pct.toFixed(1)}%
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isPass ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}>
                            {isPass ? 'PASSED' : 'FAILED'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <input
                            type="text"
                            disabled={!canEdit}
                            placeholder="Optional remarks..."
                            value={state.remarks}
                            onChange={(e) => setMarksState({
                              ...marksState,
                              [student.id]: { ...state, remarks: e.target.value }
                            })}
                            className="input-field py-1 text-xs max-w-xs disabled:opacity-75 disabled:bg-slate-100 dark:disabled:bg-slate-800"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer Action */}
            {canEdit && (
              <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/20">
                <button
                  disabled={saveMarksMutation.isPending}
                  onClick={() => saveMarksMutation.mutate()}
                  className="w-full sm:w-auto px-6 py-2.5 bg-primary text-white font-semibold text-sm rounded-xl hover:bg-primary-dark transition-colors shadow-soft flex items-center justify-center disabled:opacity-50"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {saveMarksMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Save className="w-4 h-4 mr-2" />
                  Save Marks Register
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MarksEntryPage;
