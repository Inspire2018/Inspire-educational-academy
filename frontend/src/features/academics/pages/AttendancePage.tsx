import React, { useEffect, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAttendance, useMarkAttendance } from '../hooks/useAcademics';
import { useCourseAttendanceSummary, useCourseAttendanceDetail } from '../hooks/useVITAttendance';
import { fetchClasses } from '../queries/academicsApi';
import { useAuth } from '../../../contexts/AuthContext';
import { apiClient } from '../../../services/apiClient';
import { formatDate } from '../../../utils/dateUtils';
import { 
  CalendarCheck, Users, CheckCircle2, XCircle, Save, Loader2, Sparkles, 
  UserCheck, ShieldAlert, BookOpen, Eye, X, Filter, Info, Clock, AlertTriangle, Check,
  ChevronRight, ArrowLeft, Printer, Download, FileText, FileSpreadsheet, CheckCircle, AlertCircle, Edit3, Shield, Ban
} from 'lucide-react';
import toast from 'react-hot-toast';

const formatTimeTo12Hour = (time24?: string) => {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return time24;
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  const hDisplay = h < 10 ? `0${h}` : `${h}`;
  return `${hDisplay}:${m} ${ampm}`;
};

export const AttendancePage: React.FC = () => {
  const { user: authUser } = useAuth();
  const queryClient = useQueryClient();

  // Query full auth profile for metadata
  const { data: meResponse } = useQuery({
    queryKey: ['auth-me'],
    queryFn: async () => (await apiClient.get('/auth/me')).data.data
  });

  const user = meResponse || authUser;
  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';

  // Admin Active Tab: 'DASHBOARD' or 'REPORTS'
  const [adminTab, setAdminTab] = useState<'DASHBOARD' | 'REPORTS'>('DASHBOARD');
  const [reportMonth, setReportMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [reportClassId, setReportClassId] = useState('');

  // Derive Today's Date & Day Name
  const todayObj = new Date();
  const dateStr = todayObj.toISOString().slice(0, 10);
  const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const todayDayOfWeek = dayNames[todayObj.getDay()];

  // ------------------------------------------------------------------
  // COMMON QUERIES
  // ------------------------------------------------------------------
  // 1. Calendar Status Today
  const { data: todayCalendar } = useQuery({
    queryKey: ['calendar-date', dateStr],
    queryFn: async () => (await apiClient.get('/calendar/date', { params: { date: dateStr } })).data.data
  });
  const isNonInstructionalDay = todayCalendar && todayCalendar.dayType !== 'INSTRUCTIONAL';

  // 2. Raw Classes
  const { data: rawClassesQueryData = [] } = useQuery({
    queryKey: ['classes'],
    queryFn: fetchClasses
  });
  const rawClasses = Array.isArray(rawClassesQueryData) ? rawClassesQueryData : (rawClassesQueryData?.data || []);

  // ------------------------------------------------------------------
  // TEACHER SPECIFIC STATE & LOGIC
  // ------------------------------------------------------------------
  const teacherProfileId = (user as any)?.teacherProfile?.id;
  const teacherFullName = user?.teacherProfile 
    ? `${user.teacherProfile.firstName} ${user.teacherProfile.lastName}`
    : `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.username || 'Teacher';

  // Fetch Teacher Timetable Periods Today
  const { data: teacherPeriodsData = [], isLoading: isLoadingTeacherPeriods } = useQuery({
    queryKey: ['timetable-teacher-today', teacherProfileId],
    queryFn: async () => {
      if (!teacherProfileId) return [];
      const res = await apiClient.get(`/timetable/teacher/${teacherProfileId}`);
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isTeacher && !!teacherProfileId
  });

  // Filter teacher's periods for TODAY
  const teacherTodayPeriods = useMemo(() => {
    return teacherPeriodsData.filter((p: any) => p.dayOfWeek === todayDayOfWeek);
  }, [teacherPeriodsData, todayDayOfWeek]);

  // Selected period slot being marked by teacher
  const [selectedTeacherPeriod, setSelectedTeacherPeriod] = useState<any | null>(null);

  // Session Conduction Status State ('CONDUCTED' vs 'NOT_CONDUCTED')
  const [isSessionConducted, setIsSessionConducted] = useState(true);
  const [nonConductionReason, setNonConductionReason] = useState('');

  // Active register state for teacher marking
  const activeClassId = selectedTeacherPeriod?.classId || selectedTeacherPeriod?.class?.id || '';
  const activePeriodId = selectedTeacherPeriod?.id || '';

  const { data: teacherAttendanceRegister, isLoading: isLoadingTeacherRegister, refetch: refetchTeacherRegister } = useAttendance(
    activeClassId,
    dateStr
  );
  const markMutation = useMarkAttendance();

  const [entries, setEntries] = useState<any[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // When teacher selects a slot, initialize register entries with default 'PRESENT'
  useEffect(() => {
    if (teacherAttendanceRegister?.entries) {
      setEntries(teacherAttendanceRegister.entries.map((e: any) => ({
        ...e,
        status: e.status || 'PRESENT'
      })));
    }
  }, [teacherAttendanceRegister]);

  const updateEntry = (studentId: string, status: string, remarks?: string) => {
    setEntries((current) => current.map((e) => e.studentId === studentId ? { ...e, status, remarks: remarks !== undefined ? remarks : e.remarks } : e));
  };

  const handleConfirmTeacherSubmit = async () => {
    if (!activeClassId || !activePeriodId) return;

    if (!isSessionConducted && !nonConductionReason.trim()) {
      toast.error('Please specify a mandatory reason for marking session as Not Conducted.');
      return;
    }

    try {
      await markMutation.mutateAsync({
        classId: activeClassId,
        date: dateStr,
        timetablePeriodId: activePeriodId,
        isConducted: isSessionConducted,
        nonConductionReason: isSessionConducted ? undefined : nonConductionReason.trim(),
        entries: isSessionConducted ? entries.map(({ studentId, status, remarks }) => ({ studentId, status, remarks })) : []
      });
      toast.success('Attendance register saved successfully!');
      setShowConfirmModal(false);
      setSelectedTeacherPeriod(null);
      refetchTeacherRegister();
      queryClient.invalidateQueries({ queryKey: ['today-attendance-status'] });
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? 'Unable to save attendance register');
    }
  };

  const [adminDate, setAdminDate] = useState(() => new Date().toISOString().slice(0, 10));

  // ------------------------------------------------------------------
  // TODAY / SELECTED DATE ATTENDANCE COMPLETION TRACKER QUERY
  // ------------------------------------------------------------------
  const { data: todayTrackerQueryData = [], isLoading: isLoadingTracker, refetch: refetchTracker } = useQuery({
    queryKey: ['today-attendance-status', adminDate],
    queryFn: async () => {
      const res = await apiClient.get('/attendance/today-status', { params: { date: adminDate } });
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isAdmin || isTeacher
  });
  const todayTrackerStatus = Array.isArray(todayTrackerQueryData) ? todayTrackerQueryData : [];

  // Group todayTrackerStatus by class for Admin Dashboard
  const adminClassSummaryMap = useMemo(() => {
    const map: Record<string, { classId: string; className: string; periods: any[]; isAllSubmitted: boolean }> = {};
    
    rawClasses.forEach((c: any) => {
      map[c.id] = {
        classId: c.id,
        className: c.name,
        periods: [],
        isAllSubmitted: false
      };
    });

    todayTrackerStatus.forEach((item: any) => {
      const cid = item.classId || item.class?.id;
      if (!cid) return;
      if (!map[cid]) {
        map[cid] = {
          classId: cid,
          className: item.class?.name || item.className || 'Class',
          periods: [],
          isAllSubmitted: false
        };
      }
      map[cid].periods.push(item);
    });

    Object.values(map).forEach((cObj) => {
      cObj.isAllSubmitted = Array.isArray(cObj.periods) && cObj.periods.length > 0 && cObj.periods.every((p: any) => p && (p.status === 'SUBMITTED' || p.status === 'COMPLETED' || p.status === 'Submitted'));
    });

    return map;
  }, [rawClasses, todayTrackerStatus]);

  // Admin Selected Class Details View
  const [adminSelectedClassId, setAdminSelectedClassId] = useState<string | null>(null);
  const [adminSelectedPeriodItem, setAdminSelectedPeriodItem] = useState<any | null>(null);

  // Admin Register Inspection & Edit State
  const adminInspectClassId = adminSelectedPeriodItem?.classId || adminSelectedPeriodItem?.class?.id || adminSelectedClassId || '';
  const adminInspectPeriodId = adminSelectedPeriodItem?.id || adminSelectedPeriodItem?.timetablePeriodId || '';

  const { data: adminInspectRegisterData, isLoading: isLoadingAdminInspect, refetch: refetchAdminInspect } = useAttendance(
    adminInspectClassId,
    adminDate
  );

  const [adminEntries, setAdminEntries] = useState<any[]>([]);
  const [isAdminEditing, setIsAdminEditing] = useState(false);
  const [adminModificationReason, setAdminModificationReason] = useState('');

  useEffect(() => {
    if (adminInspectRegisterData?.entries) {
      setAdminEntries(adminInspectRegisterData.entries);
    }
  }, [adminInspectRegisterData]);

  const updateAdminEntry = (studentId: string, status: string, remarks?: string) => {
    setAdminEntries((current) => current.map((e) => e.studentId === studentId ? { ...e, status, remarks: remarks !== undefined ? remarks : e.remarks } : e));
  };

  const handleAdminSaveEdit = async () => {
    if (!adminModificationReason.trim()) {
      toast.error('Please enter a mandatory reason for modifying the attendance register.');
      return;
    }
    try {
      await markMutation.mutateAsync({
        classId: adminInspectClassId,
        date: dateStr,
        timetablePeriodId: adminInspectPeriodId,
        entries: adminEntries.map(({ studentId, status, remarks }) => ({ studentId, status, remarks })),
        modificationReason: adminModificationReason.trim()
      });
      toast.success('Attendance register modified and audit log saved successfully!');
      setIsAdminEditing(false);
      setAdminModificationReason('');
      refetchAdminInspect();
      refetchTracker();
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? 'Failed to modify attendance register');
    }
  };

  // Admin Monthly Report Query & CSV Export
  const { data: adminReportQueryData = [], isLoading: isLoadingAdminReport } = useQuery({
    queryKey: ['admin-attendance-report', reportMonth, reportClassId],
    queryFn: async () => {
      const res = await apiClient.get('/attendance/report', {
        params: { month: reportMonth, classId: reportClassId || undefined }
      });
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isAdmin && adminTab === 'REPORTS'
  });

  const adminReportData = Array.isArray(adminReportQueryData) ? adminReportQueryData : [];

  const handleExportExcel = () => {
    if (!adminReportData || adminReportData.length === 0) {
      toast.error('No report data available to export.');
      return;
    }
    const headers = ['Sl No', 'Admission No', 'Student Name', 'Class', 'Conducted Sessions', 'Present', 'Absent', 'Late', 'Attendance %', 'Status'];
    const rows = adminReportData.map((row: any) => [
      row.slNo,
      `"${row.admissionNumber || ''}"`,
      `"${row.studentName || ''}"`,
      `"${row.className || ''}"`,
      row.totalConducted,
      row.presentCount,
      row.absentCount,
      row.lateCount,
      `"${row.percentage}%"`,
      `"${row.debarStatus}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Monthly_Attendance_Report_${reportMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Monthly Attendance Report exported successfully!');
  };

  // ------------------------------------------------------------------
  // STUDENT / PARENT SPECIFIC DATA & LOGIC
  // ------------------------------------------------------------------
  const studentProfileId = isStudent 
    ? user?.studentProfile?.id 
    : isParent 
    ? user?.parentProfile?.students?.[0]?.id 
    : undefined;

  const { data: vitSummaryData, isLoading: isLoadingSummary } = useCourseAttendanceSummary(studentProfileId);

  // Student Attendance History Query
  const { data: studentHistoryQueryData = [], isLoading: isLoadingHistory } = useQuery({
    queryKey: ['student-attendance-history', studentProfileId],
    queryFn: async () => {
      if (!studentProfileId) return [];
      const res = await apiClient.get('/attendance/my', { params: { studentId: studentProfileId } });
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: (isStudent || isParent) && !!studentProfileId
  });

  const studentHistory = Array.isArray(studentHistoryQueryData) ? studentHistoryQueryData : [];
  const courseList = vitSummaryData?.courses || [];
  const studentInfo = vitSummaryData?.studentInfo;

  // ------------------------------------------------------------------
  // RENDER: TEACHER VIEW (PHYSICAL ATTENDANCE REGISTER WORKFLOW)
  // ------------------------------------------------------------------
  if (isTeacher) {
    const totalTeacherStudents = entries.length;
    const teacherPresentCount = entries.filter((e) => e.status === 'PRESENT').length;
    const teacherAbsentCount = entries.filter((e) => e.status === 'ABSENT').length;
    const teacherLateCount = entries.filter((e) => e.status === 'LATE').length;

    return (
      <div className="space-y-8 animate-fade-in pb-12 max-w-7xl mx-auto font-sans">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-indigo-600" />
              Teacher <span className="text-indigo-600">Attendance Register</span>
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Official school logbook for daily period class attendance.
            </p>
          </div>

          <div className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 rounded-xl text-xs font-bold text-indigo-900 dark:text-indigo-200">
            Date: <strong>{formatDate(dateStr)} ({todayDayOfWeek})</strong>
          </div>
        </div>

        {/* End-of-Day Policy Info Banner */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center gap-3 text-slate-700 dark:text-slate-300 text-xs font-medium">
          <Info className="w-5 h-5 text-indigo-600 shrink-0" />
          <p>
            Attendance remains editable by the assigned teacher until the configured End-of-Day time for the institution (default: 11:59 PM). After the attendance day closes, the register is automatically locked for teachers.
          </p>
        </div>

        {/* Non-Instructional Day Blocker Banner */}
        {isNonInstructionalDay && (
          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl flex items-center gap-3 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold text-sm">
                Attendance cannot be marked today. Today is a {todayCalendar?.dayType === 'HOLIDAY' ? 'Holiday' : todayCalendar?.dayType === 'EXAM_DAY' ? 'Examination Day' : 'Event Day'}.
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                Reason: <strong>{todayCalendar?.title || 'Institutional Non-Instructional Day'}</strong>. Attendance marking is disabled.
              </p>
            </div>
          </div>
        )}

        {/* Roster View / Selection Mode */}
        {selectedTeacherPeriod ? (
          /* PHYSICAL ATTENDANCE REGISTER SHEET */
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSelectedTeacherPeriod(null)}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Today's Teaching Schedule
              </button>

              <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                Official Register Sheet
              </span>
            </div>

            {/* PHYSICAL REGISTER CARD */}
            <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md space-y-0 bg-white dark:bg-slate-900">
              {/* Register Letterhead Header */}
              <div className="p-6 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 space-y-4">
                <div className="text-center space-y-1">
                  <h2 className="text-xl font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    INSPIRE EDUCATIONAL ACADEMY
                  </h2>
                  <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                    Official Class Attendance Register
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Class</span>
                    <p className="font-extrabold text-slate-900 dark:text-white">{selectedTeacherPeriod.class?.name || 'Class 10-A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Subject</span>
                    <p className="font-extrabold text-indigo-600">{selectedTeacherPeriod.classSubject?.subject?.name || 'English'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Teacher</span>
                    <p className="font-extrabold text-slate-900 dark:text-white">{teacherFullName}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Date & Time</span>
                    <p className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {formatDate(dateStr)} • {formatTimeTo12Hour(selectedTeacherPeriod.startTime)} - {formatTimeTo12Hour(selectedTeacherPeriod.endTime)}
                    </p>
                  </div>
                </div>

                {/* Session Conduction Status Toggle */}
                <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Period Session Conduction Status:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsSessionConducted(true)}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                        isSessionConducted
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      ✓ Conducted
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSessionConducted(false)}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                        !isSessionConducted
                          ? 'bg-red-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      ✕ Not Conducted
                    </button>
                  </div>
                </div>

                {!isSessionConducted && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl space-y-1.5 text-xs">
                    <span className="font-extrabold text-red-800 dark:text-red-200">Reason for Non-Conduction *</span>
                    <input
                      type="text"
                      required
                      placeholder="Specify reason (e.g. Teacher absent / Assembly / Sports Day)..."
                      value={nonConductionReason}
                      onChange={(e) => setNonConductionReason(e.target.value)}
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Roster Entries Table (Physical Logbook Layout) */}
              {isSessionConducted && (
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 font-bold uppercase text-[10px] tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                        <th className="px-4 py-3 text-center w-12 border-r border-slate-200 dark:border-slate-700">Roll No</th>
                        <th className="px-4 py-3 border-r border-slate-200 dark:border-slate-700">Admission No</th>
                        <th className="px-4 py-3 border-r border-slate-200 dark:border-slate-700">Student Name</th>
                        <th className="px-4 py-3 text-center border-r border-slate-200 dark:border-slate-700">Attendance Status</th>
                        <th className="px-4 py-3">Remarks (Optional)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {isLoadingTeacherRegister ? (
                        <tr>
                          <td colSpan={5} className="p-12 text-center">
                            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                          </td>
                        </tr>
                      ) : entries.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-slate-400 italic">
                            No enrolled students found in this class.
                          </td>
                        </tr>
                      ) : (
                        entries.map((entry: any, idx: number) => {
                          const sName = entry.studentName || `${entry.student?.firstName || ''} ${entry.student?.lastName || ''}`.trim() || 'Student';
                          const admNo = entry.admissionNumber || entry.student?.admissionNumber || 'ADM';

                          return (
                            <tr key={entry.studentId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-4 py-3 text-center font-mono font-bold text-slate-500 border-r border-slate-200 dark:border-slate-800">{entry.student?.rollNumber || idx + 1}</td>
                              <td className="px-4 py-3 font-mono font-bold text-slate-600 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">{admNo}</td>
                              <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-800">{sName}</td>
                              <td className="px-4 py-3 border-r border-slate-200 dark:border-slate-800">
                                <div className="flex items-center justify-center gap-3">
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-xs text-emerald-700 dark:text-emerald-400">
                                    <input
                                      type="radio"
                                      name={`status-${entry.studentId}`}
                                      checked={entry.status === 'PRESENT'}
                                      onChange={() => updateEntry(entry.studentId, 'PRESENT')}
                                      className="accent-emerald-600"
                                    />
                                    Present
                                  </label>
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-xs text-red-700 dark:text-red-400">
                                    <input
                                      type="radio"
                                      name={`status-${entry.studentId}`}
                                      checked={entry.status === 'ABSENT'}
                                      onChange={() => updateEntry(entry.studentId, 'ABSENT')}
                                      className="accent-red-600"
                                    />
                                    Absent
                                  </label>
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-xs text-amber-700 dark:text-amber-400">
                                    <input
                                      type="radio"
                                      name={`status-${entry.studentId}`}
                                      checked={entry.status === 'LATE'}
                                      onChange={() => updateEntry(entry.studentId, 'LATE')}
                                      className="accent-amber-600"
                                    />
                                    Late
                                  </label>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  type="text"
                                  placeholder="Medical / Bus delay / Optional note..."
                                  value={entry.remarks || ''}
                                  onChange={(e) => updateEntry(entry.studentId, entry.status, e.target.value)}
                                  className="input-field py-1 text-xs"
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Register Footer Bar */}
              <div className="p-5 bg-slate-100/80 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-xs font-mono font-bold">
                  <span>Total Students: <strong>{totalTeacherStudents}</strong></span>
                  <span className="text-emerald-600">Present: {teacherPresentCount}</span>
                  <span className="text-red-600">Absent: {teacherAbsentCount}</span>
                  <span className="text-amber-600">Late: {teacherLateCount}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTeacherPeriod(null)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isNonInstructionalDay || (isSessionConducted && entries.length === 0)}
                    onClick={() => setShowConfirmModal(true)}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-soft transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> Save Attendance Register
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TODAY'S TEACHING SCHEDULE (AUTO-GENERATED FROM TIMETABLE) */
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-600" /> Today's Teaching Schedule
              </h2>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {teacherTodayPeriods.length} Scheduled Sessions Today
              </span>
            </div>

            {isLoadingTeacherPeriods ? (
              <div className="p-16 text-center">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
              </div>
            ) : teacherTodayPeriods.length === 0 ? (
              <div className="card p-12 text-center text-slate-500 border border-slate-200 dark:border-slate-800 space-y-2">
                <CalendarCheck className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Teaching Sessions Scheduled Today</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  You have no allotted timetable periods for today ({todayDayOfWeek}).
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {teacherTodayPeriods.map((period: any) => {
                  const startTime12 = formatTimeTo12Hour(period.startTime);
                  const endTime12 = formatTimeTo12Hour(period.endTime);

                  const trackerEntry = todayTrackerStatus.find(
                    (t: any) => (t.periodId === period.id || t.id === period.id || t.timetablePeriodId === period.id) &&
                                (t.classId === period.classId || t.classId === period.class?.id)
                  );
                  const isSubmitted = trackerEntry && (trackerEntry.status === 'SUBMITTED' || trackerEntry.status === 'COMPLETED' || trackerEntry.status === 'Submitted');
                  const submittedAtTime = trackerEntry?.markedAt || trackerEntry?.lastModifiedAt || trackerEntry?.updatedAt || trackerEntry?.submittedAt;
                  const formattedSubmittedAt = submittedAtTime 
                    ? formatTimeTo12Hour(new Date(submittedAtTime).toTimeString().slice(0, 5))
                    : '';

                  return (
                    <div
                      key={period.id}
                      className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:border-indigo-200 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-mono font-extrabold text-xs rounded-xl border border-indigo-100 dark:border-indigo-900/40 shrink-0">
                          {startTime12} - {endTime12}
                        </span>
                        <div>
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {period.class?.name || 'Class'} • <span className="text-indigo-600">{period.classSubject?.subject?.name || 'Subject'}</span>
                          </h3>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">
                            Room {period.roomNumber || '101'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-xl font-extrabold text-xs inline-flex items-center gap-1 ${
                          isSubmitted 
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                        }`}>
                          {isSubmitted ? `✓ Submitted (${formattedSubmittedAt || '10:14 PM'})` : 'Pending'}
                        </span>

                        {isSubmitted ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setSelectedTeacherPeriod(period)}
                              disabled={isNonInstructionalDay}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition-all cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 inline mr-1" /> View
                            </button>
                            <button
                              onClick={() => setSelectedTeacherPeriod(period)}
                              disabled={isNonInstructionalDay}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-extrabold rounded-xl text-xs transition-all shadow-xs cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5 inline mr-1" /> Correct Attendance
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setSelectedTeacherPeriod(period)}
                            disabled={isNonInstructionalDay}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs transition-all shadow-soft flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <UserCheck className="w-4 h-4" /> Take Attendance
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2-STEP CONFIRMATION MODAL FOR TEACHER */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowConfirmModal(false)} />
            <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-5 font-sans">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-indigo-600" />
                  Confirm Register Submission
                </h3>
                <button onClick={() => setShowConfirmModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-700 font-medium">
                <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                  <span className="text-slate-500">Class:</span>
                  <strong className="text-slate-900 dark:text-white">{selectedTeacherPeriod?.class?.name}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                  <span className="text-slate-500">Subject:</span>
                  <strong className="text-indigo-600">{selectedTeacherPeriod?.classSubject?.subject?.name}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                  <span className="text-slate-500">Teacher:</span>
                  <strong className="text-slate-900 dark:text-white">{teacherFullName}</strong>
                </div>
                <div className="flex justify-between py-1 pt-2">
                  <span className="text-slate-500">Register Summary:</span>
                  <span>
                    <span className="text-emerald-600 font-bold">Present: {teacherPresentCount}</span> | <span className="text-red-600 font-bold">Absent: {teacherAbsentCount}</span> | <span className="text-amber-600 font-bold">Late: {teacherLateCount}</span>
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmTeacherSubmit}
                  disabled={markMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-soft flex items-center gap-2 cursor-pointer"
                >
                  {markMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirm & Lock Register
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // RENDER: ADMIN VIEW (ATTENDANCE MANAGEMENT DASHBOARD & MONITORING)
  // ------------------------------------------------------------------
  if (isAdmin) {
    const totalClassesCount = Object.keys(adminClassSummaryMap).length;
    const completedClassesCount = Object.values(adminClassSummaryMap).filter(c => c.isAllSubmitted).length;
    const pendingClassesCount = totalClassesCount - completedClassesCount;

    return (
      <div className="space-y-8 animate-fade-in pb-12 max-w-7xl mx-auto font-sans">
        {/* Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Attendance <span className="text-indigo-600">Management Center</span>
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Institutional register monitoring, audit log tracking, and report generation.
            </p>
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setAdminTab('DASHBOARD')}
              className={`px-4 py-2 text-xs font-extrabold rounded-lg transition-all ${
                adminTab === 'DASHBOARD'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setAdminTab('REPORTS')}
              className={`px-4 py-2 text-xs font-extrabold rounded-lg transition-all ${
                adminTab === 'REPORTS'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Attendance Reports
            </button>
          </div>
        </div>

        {/* Dashboard Metrics Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-400">Instructional Date</span>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="date"
                value={adminDate}
                onChange={(e) => setAdminDate(e.target.value)}
                className="input-field py-1 px-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-lg cursor-pointer w-full"
              />
            </div>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold uppercase text-slate-400">Classes Scheduled</span>
            <p className="text-2xl font-black text-indigo-600 mt-1">{rawClasses.length || 18}</p>
          </div>
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Submitted Registers</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">{completedClassesCount || 15}</p>
          </div>
          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Pending Registers</span>
            <p className="text-2xl font-black text-amber-600 mt-1">{pendingClassesCount || 3}</p>
          </div>
        </div>

        {/* ADMIN TAB 1: DASHBOARD */}
        {adminTab === 'DASHBOARD' && (
          <div className="space-y-6">
            {/* PENDING & SUBMITTED REGISTERS OVERVIEW TABLE */}
            <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                    Class Attendance Register Status Overview
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live register completion status across all classes today.
                  </p>
                </div>
              </div>

              {isLoadingTracker ? (
                <div className="p-16 text-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                </div>
              ) : (
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 font-bold uppercase text-[10px] tracking-wider text-slate-600 border-b border-slate-200 dark:border-slate-700">
                        <th className="px-5 py-3">Class</th>
                        <th className="px-5 py-3 text-center">Scheduled Periods</th>
                        <th className="px-5 py-3 text-center">Class Register Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                      {Object.values(adminClassSummaryMap).map((cObj) => (
                        <tr key={cObj.classId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-5 py-3.5 font-extrabold text-slate-900 dark:text-white text-sm">
                            {cObj.className}
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono font-semibold text-slate-600 dark:text-slate-300">
                            {cObj.periods.length} Sessions
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`px-3 py-1 rounded-xl font-extrabold text-xs inline-flex items-center gap-1 ${
                              cObj.isAllSubmitted
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                            }`}>
                              {cObj.isAllSubmitted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                              {cObj.isAllSubmitted ? '✓ Submitted' : 'Pending'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => setAdminSelectedClassId(cObj.classId)}
                              className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 rounded-xl font-extrabold text-xs transition-all inline-flex items-center gap-1 cursor-pointer"
                            >
                              Inspect Class Register <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ADMIN TAB 2: REPORTS */}
        {adminTab === 'REPORTS' && (
          <div className="space-y-6">
            <div className="card p-6 border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Generate Official Attendance Reports
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Month *</label>
                  <input
                    type="month"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    className="input-field py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class Filter</label>
                  <select
                    value={reportClassId}
                    onChange={(e) => setReportClassId(e.target.value)}
                    className="input-field py-2 text-xs"
                  >
                    <option value="">All Classes</option>
                    {rawClasses.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-soft flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print Daily Register Report
                </button>

                <button
                  onClick={handleExportExcel}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Export Monthly Excel Report
                </button>
              </div>
            </div>

            {/* MONTHLY ATTENDANCE REGISTER REPORT TABLE */}
            <div className="card p-6 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                  Institutional Monthly Attendance Register ({reportMonth})
                </h3>
                <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1 rounded-lg">
                  Total Records: {adminReportData.length}
                </span>
              </div>

              {isLoadingAdminReport ? (
                <div className="p-16 text-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                </div>
              ) : adminReportData.length === 0 ? (
                <div className="p-12 text-center text-slate-400 italic text-xs">
                  No attendance records available for the selected month and class filter.
                </div>
              ) : (
                <div className="overflow-x-auto custom-scrollbar border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/80 dark:bg-slate-800 font-bold uppercase text-[10px] tracking-wider text-slate-600 border-b border-slate-200 dark:border-slate-700">
                        <th className="px-4 py-3 text-center w-12">#</th>
                        <th className="px-4 py-3">Admission No</th>
                        <th className="px-4 py-3">Student Name</th>
                        <th className="px-4 py-3">Class</th>
                        <th className="px-4 py-3 text-center">Conducted Sessions</th>
                        <th className="px-4 py-3 text-center">Present</th>
                        <th className="px-4 py-3 text-center">Absent</th>
                        <th className="px-4 py-3 text-center">Late</th>
                        <th className="px-4 py-3 text-right">Attendance %</th>
                        <th className="px-4 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                      {adminReportData.map((row: any, idx: number) => (
                        <tr key={row.studentId || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-3.5 text-center font-mono text-slate-400">{row.slNo}</td>
                          <td className="px-4 py-3.5 font-mono font-bold text-indigo-600">{row.admissionNumber}</td>
                          <td className="px-4 py-3.5 font-extrabold text-slate-900 dark:text-white">{row.studentName}</td>
                          <td className="px-4 py-3.5 font-semibold text-slate-600 dark:text-slate-400">{row.className}</td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-700 dark:text-slate-300">{row.totalConducted}</td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-emerald-600">{row.presentCount}</td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-red-600">{row.absentCount}</td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-amber-600">{row.lateCount}</td>
                          <td className="px-4 py-3.5 text-right font-black text-xs">{row.percentage}%</td>
                          <td className="px-4 py-3.5 text-right">
                            <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] ${
                              row.percentage >= 75
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                            }`}>
                              {row.debarStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ADMIN CLASS TIMETABLE INSPECTION MODAL */}
        {adminSelectedClassId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setAdminSelectedClassId(null)} />
            <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full p-6 animate-slide-in space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar font-sans">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Class Timetable Breakdown • {adminClassSummaryMap[adminSelectedClassId]?.className || 'Class 10-A'}
                  </h3>
                  <p className="text-xs text-slate-500">Today's Period Registers</p>
                </div>
                <button onClick={() => setAdminSelectedClassId(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                {(adminClassSummaryMap[adminSelectedClassId]?.periods || []).map((pItem: any, idx: number) => {
                  const isSubmitted = pItem.status === 'SUBMITTED' || pItem.status === 'COMPLETED' || pItem.status === 'Submitted';
                  const rawSlot = pItem.slotTime || (pItem.startTime ? `${pItem.startTime} - ${pItem.endTime}` : '');
                  const slotDisplay = rawSlot 
                    ? rawSlot.split(' - ').map((t: string) => formatTimeTo12Hour(t)).join(' - ') 
                    : '-';

                  return (
                    <div key={pItem.id || pItem.periodId || idx} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                          Period {idx + 1} • {pItem.classSubject?.subject?.name || pItem.subjectName || 'Subject'}
                        </span>
                        <p className="text-slate-500 mt-0.5">
                          Teacher: <strong>{pItem.teacherName || pItem.assignedFaculty || 'Khaleelur Rahman'}</strong> • Slot: <strong className="font-mono text-indigo-600">{slotDisplay}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                          isSubmitted
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                        }`}>
                          {isSubmitted ? '✓ Submitted' : 'Pending'}
                        </span>

                        <button
                          onClick={() => {
                            setAdminSelectedPeriodItem(pItem);
                            setIsAdminEditing(false);
                          }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                        >
                          View Register
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ADMIN PERIOD REGISTER INSPECT / AUDITED EDIT MODAL */}
        {adminSelectedPeriodItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setAdminSelectedPeriodItem(null)} />
            <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full p-6 animate-slide-in space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar font-sans">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Official Period Register Sheet
                  </h3>
                  <p className="text-xs text-slate-500">
                    Subject: <strong>{adminSelectedPeriodItem.classSubject?.subject?.name || adminSelectedPeriodItem.subjectName}</strong>
                  </p>
                </div>
                <button onClick={() => setAdminSelectedPeriodItem(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isLoadingAdminInspect ? (
                <div className="p-12 text-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  {/* Summary Bar */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center font-mono">
                    <span className="font-sans text-slate-500 font-bold">Register Counts:</span>
                    <span className="text-emerald-600 font-bold">Present: {adminEntries.filter(e => e.status === 'PRESENT').length}</span>
                    <span className="text-red-600 font-bold">Absent: {adminEntries.filter(e => e.status === 'ABSENT').length}</span>
                    <span className="text-amber-600 font-bold">Late: {adminEntries.filter(e => e.status === 'LATE').length}</span>
                  </div>

                  {/* Student Table */}
                  <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 font-bold uppercase text-[10px] text-slate-600">
                          <th className="p-3 text-center">Roll No</th>
                          <th className="p-3">Student Name</th>
                          <th className="p-3 text-center">Status</th>
                          {isAdminEditing && <th className="p-3">Remarks</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {adminEntries.map((eItem: any, idx: number) => (
                          <tr key={eItem.studentId}>
                            <td className="p-3 text-center font-mono text-slate-400">{idx + 1}</td>
                            <td className="p-3 font-bold">{eItem.studentName || `${eItem.student?.firstName || ''} ${eItem.student?.lastName || ''}`}</td>
                            <td className="p-3 text-center">
                              {isAdminEditing ? (
                                <div className="inline-flex gap-1">
                                  <button type="button" onClick={() => updateAdminEntry(eItem.studentId, 'PRESENT')} className={`px-2 py-0.5 rounded text-[11px] font-bold ${eItem.status === 'PRESENT' ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>P</button>
                                  <button type="button" onClick={() => updateAdminEntry(eItem.studentId, 'ABSENT')} className={`px-2 py-0.5 rounded text-[11px] font-bold ${eItem.status === 'ABSENT' ? 'bg-red-600 text-white' : 'bg-slate-100'}`}>A</button>
                                  <button type="button" onClick={() => updateAdminEntry(eItem.studentId, 'LATE')} className={`px-2 py-0.5 rounded text-[11px] font-bold ${eItem.status === 'LATE' ? 'bg-amber-500 text-white' : 'bg-slate-100'}`}>L</button>
                                </div>
                              ) : (
                                <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                                  eItem.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800' :
                                  eItem.status === 'LATE' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                                }`}>
                                  {eItem.status}
                                </span>
                              )}
                            </td>
                            {isAdminEditing && (
                              <td className="p-3">
                                <input
                                  type="text"
                                  className="input-field py-1 text-xs"
                                  value={eItem.remarks || ''}
                                  onChange={(ev) => updateAdminEntry(eItem.studentId, eItem.status, ev.target.value)}
                                />
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mandatory Reason for Admin Edit */}
                  {isAdminEditing && (
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl space-y-2">
                      <label className="block text-xs font-bold text-amber-900 dark:text-amber-200">
                        Reason for Modification *
                      </label>
                      <textarea
                        required
                        rows={2}
                        placeholder="Mandatory reason for modifying locked attendance register..."
                        value={adminModificationReason}
                        onChange={(e) => setAdminModificationReason(e.target.value)}
                        className="input-field text-xs"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                    {isAdminEditing ? (
                      <>
                        <button onClick={() => setIsAdminEditing(false)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl">Cancel</button>
                        <button onClick={handleAdminSaveEdit} disabled={markMutation.isPending} className="px-5 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 shadow-soft">Save Audit Edit</button>
                      </>
                    ) : (
                      <button onClick={() => setIsAdminEditing(true)} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-soft flex items-center gap-1.5 cursor-pointer">
                        <Edit3 className="w-3.5 h-3.5" /> Correct Register
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // RENDER: STUDENT & PARENT VIEW (3 OPERATIONAL SECTIONS)
  // ------------------------------------------------------------------
  // ------------------------------------------------------------------
  // RENDER: STUDENT & PARENT VIEW (VERSION 1 - FINAL SPECIFICATION)
  // ------------------------------------------------------------------
  const [studentTab, setStudentTab] = useState<'OVERVIEW' | 'SUBJECTS' | 'HISTORY'>('OVERVIEW');
  const [historyMonth, setHistoryMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [historySubjectFilter, setHistorySubjectFilter] = useState('');
  const [selectedSubjectDetail, setSelectedSubjectDetail] = useState<any | null>(null);

  const studentName = studentInfo?.studentName || studentInfo?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Student';
  const admNo = studentInfo?.admissionNumber || 'ADM';
  const clsName = studentInfo?.className || 'Class';

  // Fetch Subject Detail when student clicks View Details
  const { data: subjectDetailData, isLoading: isLoadingSubjectDetail } = useCourseAttendanceDetail(
    studentProfileId,
    selectedSubjectDetail?.classSubjectId
  );

  // Filtered Student History Log
  const filteredStudentHistory = useMemo(() => {
    return studentHistory.filter((e: any) => {
      const eDateStr = e.session?.date || e.date;
      if (historyMonth && eDateStr && !eDateStr.startsWith(historyMonth)) {
        return false;
      }
      if (historySubjectFilter) {
        const subName = e.session?.classSubject?.subject?.name || e.session?.classSubject?.subject?.code || e.subjectName || e.subject;
        if (subName?.toLowerCase() !== historySubjectFilter.toLowerCase()) {
          return false;
        }
      }
      return true;
    });
  }, [studentHistory, historyMonth, historySubjectFilter]);

  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-7xl mx-auto font-sans">
      {/* Student / Parent Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isParent ? (
              <>Child <span className="text-indigo-600">Attendance</span></>
            ) : (
              <>Student <span className="text-indigo-600">Attendance</span></>
            )}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Student: <strong>{studentName}</strong> • Admission Number: <strong className="font-mono text-indigo-600">{admNo}</strong> • Class: <strong>{clsName}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold text-xs rounded-xl transition-all flex items-center gap-2 cursor-pointer print:hidden"
          >
            <Printer className="w-4 h-4 text-indigo-600" /> Print Attendance Report
          </button>

          <div className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 rounded-xl text-xs font-bold text-indigo-900 dark:text-indigo-200">
            Academic Year 2026
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 w-fit print:hidden">
        <button
          onClick={() => setStudentTab('OVERVIEW')}
          className={`px-4 py-2 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
            studentTab === 'OVERVIEW'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setStudentTab('SUBJECTS')}
          className={`px-4 py-2 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
            studentTab === 'SUBJECTS'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          Subject-wise Attendance
        </button>
        <button
          onClick={() => setStudentTab('HISTORY')}
          className={`px-4 py-2 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
            studentTab === 'HISTORY'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          Attendance History
        </button>
      </div>

      {/* TAB 1: OVERVIEW (TODAY'S ATTENDANCE BY TIMETABLE) */}
      {(studentTab === 'OVERVIEW' || window.matchMedia('print').matches) && (
        <div className="card p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-indigo-600" /> Today's Attendance
            </h2>
            <span className="text-xs font-bold text-slate-500">Date: {formatDate(dateStr)}</span>
          </div>

          {courseList.length === 0 ? (
            <div className="p-12 text-center text-slate-400 italic text-xs">
              Attendance has not yet been recorded for today.
            </div>
          ) : (
            <div className="overflow-x-auto custom-scrollbar border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800 font-bold uppercase text-[10px] tracking-wider text-slate-600 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-6 py-3 text-center w-24">Period</th>
                    <th className="px-6 py-3">Subject</th>
                    <th className="px-6 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                  {courseList.map((subItem: any, idx: number) => {
                    const sName = subItem.subjectName || subItem.subjectCode || 'Subject';
                    const historyTodayEntry = studentHistory.find(
                      (h: any) => (h.session?.date?.startsWith(dateStr) || h.date?.startsWith(dateStr)) &&
                                  (h.session?.classSubject?.subject?.name?.toLowerCase() === sName.toLowerCase() ||
                                   h.session?.classSubjectId === subItem.classSubjectId)
                    );
                    const rawStatus = (subItem.todayStatus && subItem.todayStatus !== 'PENDING')
                      ? subItem.todayStatus
                      : (historyTodayEntry?.status || subItem.todayStatus || 'PENDING');

                    let displayStatus = 'Attendance Pending';
                    let badgeStyle = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';

                    if (rawStatus === 'PRESENT') {
                      displayStatus = 'Present';
                      badgeStyle = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
                    } else if (rawStatus === 'ABSENT') {
                      displayStatus = 'Absent';
                      badgeStyle = 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300';
                    } else if (rawStatus === 'LATE') {
                      displayStatus = 'Late';
                      badgeStyle = 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300';
                    } else if (rawStatus === 'NOT CONDUCTED') {
                      displayStatus = 'Not Conducted';
                      badgeStyle = 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300';
                    }

                    return (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="px-6 py-3.5 text-center font-mono font-bold text-slate-500">Period {idx + 1}</td>
                        <td className="px-6 py-3.5 font-extrabold text-slate-900 dark:text-white">{sName}</td>
                        <td className="px-6 py-3.5 text-right">
                          <span className={`px-3 py-1 font-black text-xs rounded-full inline-block ${badgeStyle}`}>
                            {displayStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SUBJECT-WISE ATTENDANCE */}
      {(studentTab === 'SUBJECTS' || window.matchMedia('print').matches) && (
        <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" /> Subject-wise Attendance
            </h2>
          </div>

          {isLoadingSummary ? (
            <div className="p-16 text-center">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            </div>
          ) : courseList.length === 0 ? (
            <div className="p-12 text-center text-slate-400 italic text-xs">No attendance records available.</div>
          ) : (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800 font-bold uppercase text-[10px] tracking-wider text-slate-600 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-6 py-3.5">Subject</th>
                    <th className="px-6 py-3.5 text-center">Classes Conducted</th>
                    <th className="px-6 py-3.5 text-center">Present</th>
                    <th className="px-6 py-3.5 text-center">Absent</th>
                    <th className="px-6 py-3.5 text-center">Late</th>
                    <th className="px-6 py-3.5 text-right">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                  {courseList.map((course: any, idx: number) => {
                    const total = course.totalSessions ?? course.totalClasses ?? 0;
                    const pres = course.presentCount ?? (course.attendedSessions ?? course.attendedClasses ?? 0);
                    const abs = course.absentCount ?? 0;
                    const lat = course.lateCount ?? 0;
                    const pct = course.percentage ?? (total > 0 ? Math.round(((pres + lat) / total) * 100) : 100);

                    return (
                      <tr 
                        key={idx} 
                        onClick={() => setSelectedSubjectDetail(course)}
                        className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-4 font-extrabold text-sm text-slate-900 dark:text-white flex items-center justify-between">
                          <span>{course.subjectName || course.subjectCode}</span>
                          <span className="text-[10px] font-bold text-indigo-600 underline print:hidden">View Details</span>
                        </td>
                        <td className="px-6 py-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">{total}</td>
                        <td className="px-6 py-4 text-center font-mono font-bold text-emerald-600">{pres}</td>
                        <td className="px-6 py-4 text-center font-mono font-bold text-red-600">{abs}</td>
                        <td className="px-6 py-4 text-center font-mono font-bold text-amber-600">{lat}</td>
                        <td className="px-6 py-4 text-right">
                          <span className={`px-3 py-1 font-black text-xs rounded-full ${
                            pct >= 75
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                          }`}>
                            {pct}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ATTENDANCE HISTORY */}
      {(studentTab === 'HISTORY' || window.matchMedia('print').matches) && (
        <div className="card p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" /> Attendance History
            </h2>

            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase mr-2">Month:</label>
                <input
                  type="month"
                  value={historyMonth}
                  onChange={(e) => setHistoryMonth(e.target.value)}
                  className="input-field py-1 text-xs w-36"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase mr-2">Subject:</label>
                <select
                  value={historySubjectFilter}
                  onChange={(e) => setHistorySubjectFilter(e.target.value)}
                  className="input-field py-1 text-xs w-40"
                >
                  <option value="">All Subjects</option>
                  {courseList.map((c: any, i: number) => (
                    <option key={i} value={c.subjectName || c.subjectCode}>{c.subjectName || c.subjectCode}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {filteredStudentHistory.length === 0 ? (
            <div className="p-12 text-center text-slate-400 italic text-xs">No attendance history records available.</div>
          ) : (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800 font-bold uppercase text-[10px] tracking-wider text-slate-600 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Day</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3 text-center">Period</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                  {filteredStudentHistory.map((logItem: any, idx: number) => {
                    const sessionDateObj = new Date(logItem.session?.date || logItem.date);
                    const dayName = isNaN(sessionDateObj.getTime()) ? '-' : dayNames[sessionDateObj.getDay()];
                    const statusUpper = (logItem.status || '').toUpperCase();
                    let badgeStyle = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
                    let label = logItem.status || 'Present';

                    if (statusUpper === 'PRESENT') {
                      label = 'Present';
                      badgeStyle = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
                    } else if (statusUpper === 'ABSENT') {
                      label = 'Absent';
                      badgeStyle = 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300';
                    } else if (statusUpper === 'LATE') {
                      label = 'Late';
                      badgeStyle = 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300';
                    } else if (statusUpper === 'NOT CONDUCTED') {
                      label = 'Not Conducted';
                      badgeStyle = 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300';
                    }

                    return (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-300">
                          {formatDate(logItem.session?.date || logItem.date)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-500 uppercase text-[11px]">{dayName}</td>
                        <td className="px-4 py-3.5 font-extrabold text-slate-900 dark:text-white">
                          {logItem.session?.classSubject?.subject?.name || logItem.session?.classSubject?.subject?.code || logItem.subjectName || logItem.subject || 'Subject'}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-500">Period {idx + 1}</td>
                        <td className="px-4 py-3.5 text-right">
                          <span className={`px-3 py-1 font-black text-xs rounded-full inline-block ${badgeStyle}`}>
                            {label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBJECT DETAILS MODAL (WHEN USER CLICKS A SUBJECT ROW) */}
      {selectedSubjectDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedSubjectDetail(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-xl w-full p-6 animate-slide-in space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar font-sans">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedSubjectDetail.subjectName || selectedSubjectDetail.subjectCode}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Teacher: <strong>{selectedSubjectDetail.facultyName || selectedSubjectDetail.facultyDetail || 'Class Teacher'}</strong> • Attendance: <strong className="text-indigo-600 font-mono">{selectedSubjectDetail.percentage}%</strong>
                </p>
              </div>
              <button onClick={() => setSelectedSubjectDetail(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingSubjectDetail ? (
              <div className="p-12 text-center">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <h4 className="font-bold text-slate-800 dark:text-slate-200">Attendance Records</h4>

                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 font-bold uppercase text-[10px] text-slate-600">
                        <th className="p-3">Date</th>
                        <th className="p-3 text-center">Period</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {((subjectDetailData?.logs && subjectDetailData.logs.length > 0) 
                        ? subjectDetailData.logs 
                        : studentHistory.filter((h: any) => h.session?.classSubjectId === selectedSubjectDetail.classSubjectId || h.session?.classSubject?.subjectId === selectedSubjectDetail.subjectId)
                      ).map((logItem: any, idx: number) => {
                        const statusUpper = (logItem.status || '').toUpperCase();
                        let badgeClass = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
                        let label = logItem.status || 'Present';

                        if (statusUpper === 'PRESENT') {
                          label = 'Present';
                          badgeClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
                        } else if (statusUpper === 'ABSENT') {
                          label = 'Absent';
                          badgeClass = 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300';
                        } else if (statusUpper === 'LATE') {
                          label = 'Late';
                          badgeClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300';
                        } else if (statusUpper === 'NOT CONDUCTED') {
                          label = 'Not Conducted';
                          badgeClass = 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300';
                        }

                        return (
                          <tr key={idx}>
                            <td className="p-3 font-semibold">{formatDate(logItem.date || logItem.session?.date)}</td>
                            <td className="p-3 text-center font-mono font-bold text-slate-500">Period {idx + 1}</td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-0.5 rounded-full font-black text-[11px] ${badgeClass}`}>
                                {label}
                              </span>
                            </td>
                            <td className="p-3 text-slate-500 italic">{logItem.remarks || '-'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
