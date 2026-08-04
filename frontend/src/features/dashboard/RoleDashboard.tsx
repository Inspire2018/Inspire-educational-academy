import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../utils/dateUtils';
import { Users, UserCheck, CalendarCheck, FileCheck, Target, TrendingUp, BookOpen, Clock, CalendarDays, MapPin } from 'lucide-react';
import { getSlotByTime } from '../../config/timeSlots';

const StatCard = ({ label, value, icon: Icon, color = "text-indigo-600", bg = "bg-indigo-50" }: { label: string; value: React.ReactNode, icon: any, color?: string, bg?: string }) => (
  <div className="kpi-card group hover:shadow-soft flex items-center gap-4">
    <div className={`p-4 rounded-2xl ${bg} ${color} transition-transform group-hover:scale-110 duration-300`}>
      <Icon className="w-7 h-7" />
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  </div>
);

const ExamList = ({ exams }: { exams?: any[] }) => (
  <div className="card p-6 flex flex-col h-full border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center gap-2 mb-4">
      <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
        <Target className="w-5 h-5" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Upcoming Exams</h2>
    </div>
    
    <div className="flex-1">
      {exams?.length ? (
        <ul className="space-y-3">
          {exams.map((item: any) => {
            const examTitle = item.exam?.name || item.name || 'Examination';
            const subjectName = item.classSubject?.subject?.name || item.subject?.name;
            const rawDate = item.examDate || item.startDate;

            return (
              <li key={item.id} className="group flex flex-col sm:flex-row sm:items-center justify-between p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors border border-slate-100 dark:border-slate-800 gap-2">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 group-hover:scale-150 transition-transform mt-1 sm:mt-0 shrink-0" />
                  <div>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{examTitle}</span>
                    {subjectName && (
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">
                        Subject: {subjectName}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono font-extrabold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full shrink-0">
                  📅 {formatDate(rawDate)}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center justify-center h-full min-h-[150px] text-center text-slate-500 dark:text-slate-400">
          <CalendarDays className="w-10 h-10 mb-2 opacity-20" />
          <p className="text-sm">No upcoming exams scheduled.</p>
        </div>
      )}
    </div>
  </div>
);

export const RoleDashboard = () => {
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery({ 
    queryKey: ['dashboard', user?.role], 
    queryFn: async () => (await api.get('/dashboard/overview')).data.data, 
    enabled: !!user 
  });

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-pulse flex flex-col items-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-500 font-medium">Loading dashboard...</p>
      </div>
    </div>
  );

  if (isError || !data) return (
    <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 p-6 rounded-2xl text-center">
      <p className="text-red-600 dark:text-red-400 font-medium">Dashboard data could not be loaded.</p>
    </div>
  );

  if (user?.role === 'ADMIN') return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Overview <span className="gradient-text">Dashboard</span>
        </h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">Institute statistics for today.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4 stagger-children">
        <StatCard label="Total Students" value={data.totalStudents ?? 0} icon={Users} color="text-indigo-600" bg="bg-indigo-50 dark:bg-indigo-900/20" />
        <StatCard label="Total Teachers" value={data.totalTeachers ?? 0} icon={UserCheck} color="text-emerald-600" bg="bg-emerald-50 dark:bg-emerald-900/20" />
        <StatCard label="Student Attendance" value={data.todayStudentAttendance ?? 0} icon={CalendarCheck} color="text-blue-600" bg="bg-blue-50 dark:bg-blue-900/20" />
        <StatCard label="Avg Pass Rate" value={`${data.averagePassRate ?? 0}%`} icon={TrendingUp} color="text-amber-600" bg="bg-amber-50 dark:bg-amber-900/20" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 stagger-children">
        <ExamList exams={data.upcomingExams} />
        
        <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <UserCheck className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Admissions</h2>
          </div>
          
          <div className="flex-1">
            {data.recentAdmissions?.length ? (
              <ul className="space-y-3">
                {data.recentAdmissions.map((student: any) => (
                  <li key={student.id} className="flex justify-between items-center p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-700">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/40 dark:to-purple-900/40 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-sm">
                        {student.firstName?.[0] || 'S'}
                      </div>
                      <span className="font-medium text-slate-700 dark:text-slate-200">{student.firstName || ''} {student.lastName || ''}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {student.admissionNumber || '—'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center h-full min-h-[150px] text-center text-slate-500 dark:text-slate-400">
                <Users className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-sm">No recent admissions.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (user?.role === 'TEACHER') return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Teacher <span className="gradient-text">Dashboard</span>
        </h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">Your teaching schedule & roster for today.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3 stagger-children">
        <StatCard label="Attendance Pending" value={data.attendancePending ?? 0} icon={Clock} color="text-amber-600" bg="bg-amber-50 dark:bg-amber-900/20" />
        <StatCard label="Attendance Submitted" value={data.attendanceSubmitted ?? 0} icon={CalendarCheck} color="text-emerald-600" bg="bg-emerald-50 dark:bg-emerald-900/20" />
        <StatCard label="Leave Requests" value={data.leaveRequests?.length ?? 0} icon={FileCheck} color="text-purple-600" bg="bg-purple-50 dark:bg-purple-900/20" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 stagger-children">
        <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <BookOpen className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Today's Teaching Schedule & Roster</h2>
            </div>
            <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1 rounded-full">
              {data.todayClasses?.length || 0} Lectures Today
            </span>
          </div>
          
          <div className="flex-1">
            {data.todayClasses?.length ? (
              <ul className="space-y-3">
                {data.todayClasses.map((item: any) => {
                  const slot = getSlotByTime(item.startTime, item.endTime);
                  const classNameStr = item.class?.name || 'Assigned Class';
                  const subjectNameStr = item.classSubject?.subject?.name || item.subject?.name || 'Subject';
                  const roomStr = item.roomNumber || 'Room 101';

                  const now = new Date();
                  const currentM = now.getHours() * 60 + now.getMinutes();
                  let ongoing = false;
                  if (item.startTime && item.endTime) {
                    const [sH, sM] = item.startTime.split(':').map(Number);
                    const [eH, eM] = item.endTime.split(':').map(Number);
                    ongoing = currentM >= (sH * 60 + sM) && currentM <= (eH * 60 + eM);
                  }

                  return (
                    <li key={item.id} className={`p-4 rounded-xl border transition-all ${ongoing ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-300 dark:from-emerald-950/30 dark:to-teal-950/30 dark:border-emerald-700' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700'}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                            🏫 {classNameStr}
                            {ongoing && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white animate-pulse">
                                ONGOING LECTURE
                              </span>
                            )}
                          </p>
                          <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                            📚 Subject: {subjectNameStr}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 px-3 py-1 rounded-full flex items-center gap-1">
                            <Clock className="w-3 h-3 text-indigo-500" />
                            {slot ? slot.label : `${item.startTime} – ${item.endTime}`}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mt-1">
                            📍 Venue: {roomStr}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center h-full min-h-[150px] text-center text-slate-500 dark:text-slate-400">
                <CalendarDays className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-sm">No classes scheduled for today on your teaching roster.</p>
              </div>
            )}
          </div>
        </div>
        <ExamList exams={data.upcomingExams} />
      </div>
    </div>
  );

  const result = data.latestResult;
  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          <span className="gradient-text">{user?.role === 'PARENT' ? 'Parent' : 'Student'}</span> Dashboard
        </h1>
        {data.child && (
          <p className="mt-2 text-slate-500 dark:text-slate-400 font-medium">Viewing details for <span className="text-slate-800 dark:text-slate-200 font-semibold">{data.child.firstName || ''} {data.child.lastName || ''}</span></p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-3 stagger-children">
        <StatCard label="Attendance" value={`${data.attendancePercentage ?? 0}%`} icon={CalendarCheck} color="text-indigo-600" bg="bg-indigo-50 dark:bg-indigo-900/20" />
        <StatCard label="Latest Result" value={result ? `${result.marksObtained}/${result.examSubject?.maxMarks || 100}` : '—'} icon={Target} color="text-emerald-600" bg="bg-emerald-50 dark:bg-emerald-900/20" />
        <StatCard label="Leave Status" value={data.leaveStatus?.status ?? 'None'} icon={FileCheck} color="text-amber-600" bg="bg-amber-50 dark:bg-amber-900/20" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 stagger-children">
        <ExamList exams={data.upcomingExams} />
        
        <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Latest Result</h2>
          </div>
          
          <div className="flex-1 flex flex-col justify-center">
            {result ? (
              <div className="text-center p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">
                  {result.examSubject?.classSubject?.subject?.name || 'Subject'} • {result.examSubject?.exam?.name || 'Exam'}
                </p>
                <div className="flex items-end justify-center gap-2">
                  <span className="text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">{result.marksObtained}</span>
                  <span className="text-xl font-medium text-slate-400 mb-1">/ {result.examSubject?.maxMarks || 100}</span>
                </div>
                <div className="mt-4 inline-block px-4 py-1.5 rounded-full bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-600 font-bold text-slate-700 dark:text-slate-200">
                  Grade: <span className="text-indigo-600 dark:text-indigo-400">{result.grade ?? 'N/A'}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 dark:text-slate-400">
                <Target className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-sm">No results available yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleDashboard;
