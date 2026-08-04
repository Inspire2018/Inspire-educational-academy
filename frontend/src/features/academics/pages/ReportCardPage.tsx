import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useReportCard, useExams } from '../hooks/useAcademics';
import { FileText, Printer, Award, GraduationCap, Loader2, Trophy, ShieldAlert, Eye, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

export const ReportCardPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';
  const isPersonalView = isStudent || isParent;

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');
  const [activeStudentId, setActiveStudentId] = useState('');
  const [viewMode, setViewMode] = useState<'CLASS_MARKS' | 'INDIVIDUAL_REPORT'>('CLASS_MARKS');

  // Queries
  const { data: rawClasses = [], isLoading: isLoadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => (await apiClient.get('/classes')).data.data
  });

  const { data: examsData, isLoading: isLoadingExams } = useExams();
  const exams = examsData?.data || (Array.isArray(examsData) ? examsData : []);

  // Auto-select first exam for Student / Parent view if none selected
  useEffect(() => {
    if (isPersonalView && exams.length > 0 && !selectedExamId) {
      setSelectedExamId(exams[0].id);
    }
  }, [isPersonalView, exams, selectedExamId]);

  const teacherId = (user as any)?.teacherProfile?.id;

  // Fetch Full Roster (Teacher Assignments) & Teacher Timetable for teacher class resolution
  const { data: fullRosterData = [] } = useQuery({
    queryKey: ['teacher-roster-reportcard'],
    queryFn: async () => {
      const res = await apiClient.get('/subjects/roster');
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isTeacher && !!teacherId
  });
  const fullRoster = Array.isArray(fullRosterData) ? fullRosterData : [];

  const { data: teacherPeriodsData = [] } = useQuery({
    queryKey: ['timetable-teacher-reportcard', teacherId],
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

  // For TEACHER role: filter classes to assigned classes
  const classes = isTeacher
    ? (teacherAssignedClassIds.length > 0 
        ? rawClasses.filter((c: any) => teacherAssignedClassIds.includes(c.id))
        : rawClasses)
    : rawClasses;

  // Class Mark Sheet query for Admin / Teachers
  const { data: classMarkSheetData, isLoading: isLoadingMarkSheet } = useQuery({
    queryKey: ['class-mark-sheet', selectedClassId, selectedExamId],
    queryFn: async () => {
      if (!selectedClassId || !selectedExamId) return null;
      const res = await apiClient.get(`/exams/class-marks?classId=${selectedClassId}&examId=${selectedExamId}`);
      return res.data.data;
    },
    enabled: !isPersonalView && !!selectedClassId && !!selectedExamId
  });

  // Individual Report Card query
  const loggedInStudentId = isStudent
    ? (user as any)?.studentProfile?.id
    : isParent
    ? (user as any)?.parentProfile?.students?.[0]?.id
    : undefined;

  const targetStudentId = isPersonalView ? (loggedInStudentId || '') : activeStudentId;
  const { data: reportData, isLoading: isLoadingReport } = useReportCard(targetStudentId, selectedExamId);

  const report = reportData?.data;
  const markSheet = classMarkSheetData;

  const handlePrint = () => {
    window.print();
  };

  const handleViewIndividualReport = (studentId: string) => {
    setActiveStudentId(studentId);
    setViewMode('INDIVIDUAL_REPORT');
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12 print:p-0 print:space-y-0">
      {/* Non-printable Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Academic <span className="gradient-text">{isPersonalView ? (isParent ? "My Child's Report Card" : "Report Card") : 'Performance & Mark Sheets'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isPersonalView
              ? (isParent ? "Inspect and print your child's official academic performance transcript." : "View and print your official academic performance transcript.")
              : 'Inspect class-wide mark sheets, subject totals, student rankings, and topper analytics.'}
          </p>
        </div>

        {(isPersonalView || viewMode === 'INDIVIDUAL_REPORT') && report && (
          <div className="flex items-center gap-3">
            {!isPersonalView && (
              <button
                onClick={() => setViewMode('CLASS_MARKS')}
                className="flex items-center px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Class Sheet
              </button>
            )}
            <button
              onClick={handlePrint}
              className="flex items-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-soft"
            >
              <Printer className="w-4 h-4 mr-2" /> Print Report Card
            </button>
          </div>
        )}
      </div>

      {/* Selector Controls (Hidden on Print & for Personal View) */}
      {!isPersonalView && (
        <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Class / Batch *
              </label>
              {isLoadingClasses ? (
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading classes...
                </div>
              ) : isTeacher && classes.length === 0 ? (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" /> No assigned classes
                </div>
              ) : (
                <select
                  className="input-field"
                  value={selectedClassId}
                  onChange={(e) => {
                    setSelectedClassId(e.target.value);
                    setActiveStudentId('');
                    setViewMode('CLASS_MARKS');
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
                Select Examination *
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
                    setActiveStudentId('');
                    setViewMode('CLASS_MARKS');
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
          </div>
        </div>
      )}

      {/* Student / Parent Personal View Examination Selector */}
      {isPersonalView && (
        <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm max-w-md print:hidden">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Select Examination Transcript *
          </label>
          <select
            className="input-field font-semibold text-indigo-600 dark:text-indigo-400"
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
          >
            <option value="">Choose Exam</option>
            {exams.map((ex: any) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.type})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Admin / Teacher View: Class Mark Sheet & Topper Cards */}
      {!isPersonalView && viewMode === 'CLASS_MARKS' && (
        <div>
          {!selectedClassId || !selectedExamId ? (
            <div className="card p-12 text-center text-slate-500 border border-slate-100 dark:border-slate-800">
              <Trophy className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-700 dark:text-slate-300">Select Class & Examination</p>
              <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
                Choose both a class and an examination above to inspect overall class performance and topper rankings.
              </p>
            </div>
          ) : isLoadingMarkSheet ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : !markSheet ? (
            <div className="card p-8 text-center text-slate-500 border border-slate-100 dark:border-slate-800">
              <p className="text-base font-semibold">No Mark Sheet Data Found</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Class Topper Cards (Gold, Silver, Bronze) */}
              {markSheet.toppers && markSheet.toppers.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    Class Topper Standings ({markSheet.class?.name})
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stagger-children">
                    {markSheet.toppers.map((topper: any, idx: number) => {
                      const ranks = [
                        { title: 'Rank #1 Topper', bg: 'from-amber-500 to-yellow-600', badge: '🥇 Gold Medalist' },
                        { title: 'Rank #2 Position', bg: 'from-slate-400 to-slate-500', badge: '🥈 Silver Medalist' },
                        { title: 'Rank #3 Position', bg: 'from-amber-700 to-amber-800', badge: '🥉 Bronze Medalist' },
                      ];
                      const r = ranks[idx] || ranks[2];

                      return (
                        <div key={topper.student.id} className="mobile-card-box p-5 bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl relative overflow-hidden">
                          <div className={`absolute top-0 right-0 px-3 py-1 bg-gradient-to-r ${r.bg} text-white text-[10px] font-extrabold uppercase rounded-bl-xl shadow-sm`}>
                            {r.badge}
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 font-black text-lg flex items-center justify-center shrink-0">
                              #{topper.rank}
                            </div>
                            <div>
                              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">{topper.student.firstName} {topper.student.lastName}</h4>
                              <p className="text-xs font-mono text-slate-400">Adm: {topper.student.admissionNumber}</p>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex justify-between items-center text-xs">
                            <span className="text-slate-500">Total Marks: <span className="font-bold text-slate-900 dark:text-white">{topper.totalObtained} / {topper.totalMax}</span></span>
                            <span className="font-extrabold text-indigo-600 dark:text-indigo-400 text-sm font-mono">{topper.percentage.toFixed(1)}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Consolidated Class Mark Sheet Table */}
              <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-600" />
                    Consolidated Class Mark Sheet ({markSheet.class?.name})
                  </h2>
                  <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full font-mono">
                    {markSheet.studentMarks?.length || 0} Students Listed
                  </span>
                </div>

                {/* Mobile Card Box Layout (block md:hidden) */}
                <div className="block md:hidden p-3 space-y-3">
                  {markSheet.studentMarks?.map((sm: any) => (
                    <div key={sm.student.id} className="mobile-card-box space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{sm.student.firstName} {sm.student.lastName}</p>
                          <p className="text-xs text-slate-400 font-mono">Adm: {sm.student.admissionNumber}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-black font-mono text-indigo-600 dark:text-indigo-400">{sm.percentage.toFixed(1)}%</span>
                          {sm.rank && <p className="text-[10px] font-bold text-amber-600">Rank #{sm.rank}</p>}
                        </div>
                      </div>

                      <div className="space-y-1 text-xs pt-2 border-t border-slate-100 dark:border-slate-700/60">
                        {markSheet.examSubjects?.map((es: any) => {
                          const subScore = sm.subjectMarks?.[es.id];
                          return (
                            <div key={es.id} className="flex justify-between">
                              <span className="text-slate-500">{es.classSubject?.subject?.name}:</span>
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                {subScore ? `${subScore.marksObtained} / ${es.maxMarks}` : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Total: {sm.totalObtained} / {sm.totalMax}
                        </span>
                        <button
                          onClick={() => handleViewIndividualReport(sm.student.id)}
                          className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-semibold flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Transcript
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table View (hidden md:block) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="px-6 py-3.5">Rank</th>
                        <th className="px-6 py-3.5">Student Name</th>
                        <th className="px-6 py-3.5">Admission No</th>
                        {markSheet.examSubjects?.map((es: any) => (
                          <th key={es.id} className="px-6 py-3.5 text-center">
                            {es.classSubject?.subject?.name} <span className="block text-[10px] font-normal text-slate-400">(Max: {es.maxMarks})</span>
                          </th>
                        ))}
                        <th className="px-6 py-3.5 text-center">Grand Total</th>
                        <th className="px-6 py-3.5 text-center">Percentage</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {markSheet.studentMarks?.map((sm: any) => (
                        <tr key={sm.student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-6 py-4 font-extrabold text-slate-700 dark:text-slate-300">
                            {sm.rank ? `#${sm.rank}` : '—'}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                            {sm.student.firstName} {sm.student.lastName}
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-slate-500">
                            {sm.student.admissionNumber}
                          </td>
                          {markSheet.examSubjects?.map((es: any) => {
                            const subScore = sm.subjectMarks?.[es.id];
                            return (
                              <td key={es.id} className="px-6 py-4 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                                {subScore ? subScore.marksObtained : <span className="text-slate-300 dark:text-slate-600">—</span>}
                              </td>
                            );
                          })}
                          <td className="px-6 py-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                            {sm.totalObtained} / {sm.totalMax}
                          </td>
                          <td className="px-6 py-4 text-center font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                            {sm.percentage.toFixed(1)}%
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleViewIndividualReport(sm.student.id)}
                              className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ml-auto"
                            >
                              <Eye className="w-3.5 h-3.5" /> Transcript
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Individual Report Card View (Student/Parent Personal View or Admin inspecting student) */}
      {(isPersonalView || viewMode === 'INDIVIDUAL_REPORT') && (
        <div>
          {!selectedExamId ? (
            <div className="card p-12 text-center text-slate-500 border border-slate-100 dark:border-slate-800 print:hidden">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-700 dark:text-slate-300">Select Examination Above</p>
              <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
                Choose an examination from the dropdown menu to view the official report card transcript.
              </p>
            </div>
          ) : isLoadingReport ? (
            <div className="flex items-center justify-center p-12 print:hidden">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : !report ? (
            <div className="card p-8 text-center text-slate-500 border border-slate-100 dark:border-slate-800 print:hidden">
              <p className="text-base font-semibold">No Report Data Available</p>
              <p className="text-sm text-slate-400 mt-1">Ensure marks have been entered for this examination.</p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-3xl shadow-xl border border-slate-200 overflow-hidden print:shadow-none print:border-none print:max-w-none print:rounded-none">
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-purple-800 text-white p-8 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <GraduationCap className="w-36 h-36" />
                </div>
                <div className="relative z-10">
                  <h2 className="text-3xl font-extrabold tracking-tight">INSPIRE EDUCATIONAL ACADEMY</h2>
                  <p className="text-indigo-200 text-sm font-medium mt-1">Official Academic Performance & Progress Report</p>
                  <div className="mt-3 inline-block px-3 py-0.5 rounded-full bg-white/10 backdrop-blur-sm text-xs font-mono">
                    Academic Year 2026-2027
                  </div>
                </div>
              </div>

              {/* Student Profile Info Bar */}
              <div className="p-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b-2 border-slate-800 pb-5 mb-8 gap-4">
                  <div>
                    <span className="text-xs uppercase tracking-widest text-slate-400 font-bold">Student Transcript</span>
                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">
                      {report.student?.firstName || report.student?.user?.firstName} {report.student?.lastName || report.student?.user?.lastName}
                    </h3>
                    <p className="text-sm font-mono text-slate-600 mt-1">
                      Admission No: <span className="font-bold text-slate-800">{report.student?.admissionNumber}</span>
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <span className="text-xs uppercase tracking-widest text-slate-400 font-bold">Examination</span>
                    <h4 className="text-xl font-extrabold text-indigo-700 mt-0.5">{report.exam?.name}</h4>
                    <p className="text-sm font-medium text-slate-500">{report.exam?.type?.replace('_', ' ')}</p>
                  </div>
                </div>

                {/* Results Table */}
                <div className="overflow-x-auto mb-8">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 text-xs uppercase font-extrabold tracking-wider border-y-2 border-slate-200">
                        <th className="py-3.5 px-4">Curriculum Subject</th>
                        <th className="py-3.5 px-4 text-center">Max Marks</th>
                        <th className="py-3.5 px-4 text-center">Marks Obtained</th>
                        <th className="py-3.5 px-4 text-center">Grade</th>
                        <th className="py-3.5 px-4">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {report.results?.map((res: any) => (
                        <tr key={res.id}>
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            {res.examSubject?.classSubject?.subject?.name || 'Subject'}
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono text-slate-600">
                            {res.examSubject?.maxMarks}
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono font-black text-slate-900 text-base">
                            {res.marksObtained}
                          </td>
                          <td className="py-3.5 px-4 text-center font-extrabold text-indigo-600">
                            {res.grade || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 text-xs italic">
                            {res.remarks || 'Satisfactory'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100 font-bold border-t-2 border-b-2 border-slate-800">
                        <td className="py-4 px-4 text-right font-extrabold text-slate-800">Grand Total:</td>
                        <td className="py-4 px-4 text-center font-mono">{report.summary?.totalMax || 100}</td>
                        <td className="py-4 px-4 text-center font-mono font-black text-indigo-700 text-lg">
                          {report.summary?.totalObtained || 0}
                        </td>
                        <td className="py-4 px-4 text-center font-extrabold text-indigo-700 text-base">
                          {report.summary?.percentage?.toFixed(1)}%
                        </td>
                        <td className="py-4 px-4 text-xs font-extrabold text-emerald-700">
                          RESULT: {report.summary?.percentage >= 40 ? 'PASSED' : 'NEEDS IMPROVEMENT'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Official Signature Section */}
                <div className="flex justify-between items-end mt-16 pt-8 border-t border-slate-300 px-8">
                  <div className="text-center">
                    <div className="w-44 border-b-2 border-slate-400 mb-2"></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Class Teacher Signature</p>
                  </div>
                  
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full border-2 border-indigo-200 bg-indigo-50 flex items-center justify-center mx-auto mb-2 text-indigo-600 opacity-60 flex items-center justify-center">
                      <Award className="w-8 h-8" />
                    </div>
                    <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Official Academy Seal</p>
                  </div>

                  <div className="text-center">
                    <div className="w-44 border-b-2 border-slate-400 mb-2"></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Principal Signature</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReportCardPage;
