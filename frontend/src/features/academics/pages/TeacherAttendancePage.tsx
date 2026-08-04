import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { UserCheck, Calendar, Users, CheckCircle2, XCircle, Clock, AlertCircle, Loader2, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export const TeacherAttendancePage = () => {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendanceState, setAttendanceState] = useState<Record<string, string>>({});

  const { data: teachers = [], isLoading: isLoadingTeachers } = useQuery({
    queryKey: ['teachers'],
    queryFn: async () => (await apiClient.get('/teachers')).data.data
  });

  const { data: records = [], isLoading: isLoadingRecords } = useQuery({
    queryKey: ['teacher-attendance', date],
    queryFn: async () => (await apiClient.get(`/teacher-attendance?date=${date}`)).data.data
  });

  useEffect(() => {
    const initialState: Record<string, string> = {};
    const existingMap = new Map<string, string>(
      records.map((record: any) => [record.teacherId, record.status])
    );
    teachers.forEach((t: any) => {
      initialState[t.id] = existingMap.get(t.id) || 'PRESENT';
    });
    setAttendanceState(initialState);
  }, [records, teachers]);

  const saveAllMutation = useMutation({
    mutationFn: async () => {
      const promises = Object.entries(attendanceState).map(([teacherId, status]) =>
        apiClient.post('/teacher-attendance', { teacherId, status, date })
      );
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-attendance', date] });
      toast.success('Teacher attendance saved successfully');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to save staff attendance');
    }
  });

  // Statistics calculation
  const totalStaff = teachers.length;
  const presentCount = Object.values(attendanceState).filter(s => s === 'PRESENT').length;
  const absentCount = Object.values(attendanceState).filter(s => s === 'ABSENT').length;
  const leaveCount = Object.values(attendanceState).filter(s => s === 'LEAVE' || s === 'LATE').length;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Teacher <span className="gradient-text">Attendance</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Daily staff attendance tracking and management (Administrator access).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Date:</span>
            <input 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)} 
              className="text-sm font-medium text-slate-900 dark:text-white bg-transparent border-0 focus:ring-0 p-0 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-4 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Staff</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{totalStaff}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Present</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{presentCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-900/20 text-red-600">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Absent</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{absentCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Late/Leave</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{leaveCount}</p>
          </div>
        </div>
      </div>

      {/* Main Roster */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600" />
            Staff Roster Attendance
          </h2>
        </div>

        {isLoadingTeachers || isLoadingRecords ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : teachers.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium">No teaching staff profiles found.</p>
          </div>
        ) : (
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden p-3 space-y-3">
              {teachers.map((teacher: any) => {
                const currentStatus = attendanceState[teacher.id] || 'PRESENT';
                return (
                  <div key={teacher.id} className="mobile-card-box space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 font-bold text-sm flex items-center justify-center shrink-0">
                          {teacher.firstName[0]}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{teacher.firstName} {teacher.lastName}</p>
                          <p className="text-xs text-slate-400">{teacher.department || 'General'} • {teacher.designation || 'Teacher'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex justify-end">
                      <select
                        className={`px-3 py-1.5 rounded-xl font-semibold text-xs border transition-colors outline-none cursor-pointer ${
                          currentStatus === 'PRESENT' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300' :
                          currentStatus === 'ABSENT' ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300' :
                          currentStatus === 'LATE' ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-300' :
                          'bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-900/30 dark:border-purple-800 dark:text-purple-300'
                        }`}
                        value={currentStatus}
                        onChange={(e) => setAttendanceState({ ...attendanceState, [teacher.id]: e.target.value })}
                      >
                        <option value="PRESENT">✓ Present</option>
                        <option value="ABSENT">✕ Absent</option>
                        <option value="LATE">⏱ Late</option>
                        <option value="LEAVE">📋 Leave</option>
                      </select>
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
                    <th className="px-6 py-3.5">Teacher Name</th>
                    <th className="px-6 py-3.5">Department</th>
                    <th className="px-6 py-3.5">Designation</th>
                    <th className="px-6 py-3.5">Attendance Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {teachers.map((teacher: any) => {
                    const currentStatus = attendanceState[teacher.id] || 'PRESENT';
                    return (
                      <tr key={teacher.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-sm">
                            {teacher.firstName[0]}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{teacher.firstName} {teacher.lastName}</p>
                            <p className="text-xs text-slate-400 font-mono">{teacher.employeeId || 'Staff'}</p>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-slate-600 dark:text-slate-300 font-medium">
                          {teacher.department || 'General'}
                        </td>

                        <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                          {teacher.designation || 'Teacher'}
                        </td>

                        <td className="px-6 py-4">
                          <select
                            className={`px-3 py-1.5 rounded-xl font-semibold text-xs border transition-colors outline-none cursor-pointer ${
                              currentStatus === 'PRESENT' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300' :
                              currentStatus === 'ABSENT' ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300' :
                              currentStatus === 'LATE' ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-300' :
                              'bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-900/30 dark:border-purple-800 dark:text-purple-300'
                            }`}
                            value={currentStatus}
                            onChange={(e) => setAttendanceState({ ...attendanceState, [teacher.id]: e.target.value })}
                          >
                            <option value="PRESENT">✓ Present</option>
                            <option value="ABSENT">✕ Absent</option>
                            <option value="LATE">⏱ Late</option>
                            <option value="LEAVE">📋 Leave</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/20">
              <button
                disabled={saveAllMutation.isPending}
                onClick={() => saveAllMutation.mutate()}
                className="w-full sm:w-auto px-6 py-2.5 bg-primary text-white font-semibold text-sm rounded-xl hover:bg-primary-dark transition-colors shadow-soft flex items-center justify-center disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {saveAllMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <Save className="w-4 h-4 mr-2" />
                Save Staff Attendance
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherAttendancePage;
