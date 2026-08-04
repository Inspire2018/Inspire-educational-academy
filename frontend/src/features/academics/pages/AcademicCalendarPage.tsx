import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useAuth } from '../../../contexts/AuthContext';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  Loader2, X, Info, Edit3, Sparkles, GraduationCap, RefreshCw, Flag, Award, CheckCircle2, FileText, CalendarCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

export const AcademicCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [dayType, setDayType] = useState<'INSTRUCTIONAL' | 'HOLIDAY' | 'EXAM_DAY' | 'EVENT_DAY'>('INSTRUCTIONAL');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>('');

  // Query Academic Years from backend
  const { data: academicYears = [] } = useQuery({
    queryKey: ['calendar-academic-years'],
    queryFn: async () => {
      const { data } = await apiClient.get('/calendar/academic-years');
      return data.data || [];
    }
  });

  // Active or selected academic year
  const currentAcademicYear = academicYears.find((ay: any) => ay.id === selectedAcademicYearId) ||
                              academicYears.find((ay: any) => ay.isActive) ||
                              academicYears[0];

  useEffect(() => {
    if (currentAcademicYear && !selectedAcademicYearId) {
      setSelectedAcademicYearId(currentAcademicYear.id);
    }
  }, [currentAcademicYear, selectedAcademicYearId]);

  // Dynamically compute months in selected Academic Year
  const yearMonths = useMemo(() => {
    if (!currentAcademicYear) {
      const y = currentDate.getFullYear();
      return Array.from({ length: 12 }, (_, i) => ({
        label: `${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][i]} ${y}`,
        year: y,
        month: i + 1
      }));
    }

    const start = new Date(currentAcademicYear.startDate);
    const end = new Date(currentAcademicYear.endDate);
    const result: { label: string; year: number; month: number }[] = [];

    const monthShortNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

    let curr = new Date(start.getUTCFullYear(), start.getUTCMonth(), 1);
    const endMonthLimit = new Date(end.getUTCFullYear(), end.getUTCMonth(), 1);

    while (curr <= endMonthLimit) {
      const y = curr.getFullYear();
      const m = curr.getMonth() + 1; // 1-indexed
      result.push({
        label: `${monthShortNames[m - 1]} ${y}`,
        year: y,
        month: m
      });
      curr.setMonth(curr.getMonth() + 1);
    }

    return result;
  }, [currentAcademicYear]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1; // 1-indexed

  // Query Calendar entries for current month
  const { data: calendarData = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['academic-calendar', year, month],
    queryFn: async () => {
      const { data } = await apiClient.get('/calendar', { params: { year, month } });
      return data.data || [];
    },
    refetchOnWindowFocus: true,
    staleTime: 0
  });

  const upsertMutation = useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await apiClient.post('/calendar/date', payload);
      return data.data;
    },
    onSuccess: () => {
      toast.success('Academic calendar entry saved successfully!');
      queryClient.invalidateQueries({ queryKey: ['academic-calendar'] });
      setSelectedDateStr(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update calendar date');
    }
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const monthShortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Calendar Grid Computations
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month, 0).getDate();

  const prevMonth = () => setCurrentDate(new Date(year, month - 2, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month, 1));

  // Helper to extract clean YYYY-MM-DD in UTC
  const parseDateStr = (dateVal: any) => {
    if (!dateVal) return '';
    if (typeof dateVal === 'string') return dateVal.slice(0, 10);
    const d = new Date(dateVal);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const entriesMap = useMemo(() => {
    const map = new Map();
    calendarData.forEach((entry: any) => {
      const dateOnly = parseDateStr(entry.date);
      map.set(dateOnly, entry);
    });
    return map;
  }, [calendarData]);

  // Compute monthly stats dynamically
  const monthStats = useMemo(() => {
    let instructionalCount = 0;
    let holidayCount = 0;
    let eventCount = 0;
    let examCount = 0;

    const upcomingList: any[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const formattedMonth = String(month).padStart(2, '0');
      const formattedDay = String(d).padStart(2, '0');
      const dateStr = `${year}-${formattedMonth}-${formattedDay}`;
      const dayOfWeek = new Date(year, month - 1, d).getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      const entry = entriesMap.get(dateStr);
      const type = entry ? entry.dayType : (isWeekend ? 'HOLIDAY' : 'INSTRUCTIONAL');

      if (type === 'HOLIDAY') {
        holidayCount++;
        if (entry?.title) upcomingList.push({ dayNum: d, dateStr, type: 'HOLIDAY', title: entry.title, description: entry.description });
        else if (dayOfWeek === 0) upcomingList.push({ dayNum: d, dateStr, type: 'HOLIDAY', title: 'Sunday Holiday', description: 'Weekly off day' });
      } else if (type === 'EVENT_DAY') {
        eventCount++;
        if (entry?.title) upcomingList.push({ dayNum: d, dateStr, type: 'EVENT_DAY', title: entry.title, description: entry.description });
      } else if (type === 'EXAM_DAY') {
        examCount++;
        if (entry?.title) upcomingList.push({ dayNum: d, dateStr, type: 'EXAM_DAY', title: entry.title, description: entry.description });
      } else {
        instructionalCount++;
      }
    }

    return { instructionalCount, holidayCount, eventCount, examCount, upcomingList };
  }, [year, month, daysInMonth, entriesMap]);

  const handleDayClick = (dayNum: number) => {
    const formattedMonth = String(month).padStart(2, '0');
    const formattedDay = String(dayNum).padStart(2, '0');
    const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

    const existing = entriesMap.get(dateStr);
    setSelectedDateStr(dateStr);
    if (existing) {
      setDayType(existing.dayType);
      setTitle(existing.title || '');
      setDescription(existing.description || '');
    } else {
      const dayOfWeek = new Date(year, month - 1, dayNum).getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      setDayType(isWeekend ? 'HOLIDAY' : 'INSTRUCTIONAL');
      setTitle(isWeekend ? (dayOfWeek === 0 ? 'Sunday Holiday' : 'Saturday Holiday') : 'Regular Classes');
      setDescription(isWeekend ? 'School Closed' : 'Normal instructional day with regular timetable.');
    }
  };

  const handleSaveDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDateStr) return;
    upsertMutation.mutate({
      date: selectedDateStr,
      dayType,
      title,
      description
    });
  };

  // Currently selected date details for bottom sheet modal
  const selectedEntry = selectedDateStr ? entriesMap.get(selectedDateStr) : null;

  return (
    <div className="space-y-6 animate-fade-in pb-12 max-w-7xl mx-auto font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Academic <span className="text-indigo-600">Calendar</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Configure instructional days, national holidays, examination schedules, and academic events.'
              : 'Official institutional instructional days, holidays, and examination schedules.'}
          </p>
        </div>

        {/* Academic Session Switcher & Manual Refresh */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer"
            title="Refresh Calendar"
          >
            <RefreshCw className={`w-4 h-4 text-indigo-600 ${isRefetching ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs text-xs">
            <span className="font-bold text-slate-500 pl-2 hidden sm:inline">Session:</span>
            <select
              value={selectedAcademicYearId}
              onChange={(e) => {
                const ayId = e.target.value;
                setSelectedAcademicYearId(ayId);
                const selectedAY = academicYears.find((y: any) => y.id === ayId);
                if (selectedAY) {
                  const s = new Date(selectedAY.startDate);
                  setCurrentDate(new Date(s.getFullYear(), s.getMonth(), 1));
                }
              }}
              className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-extrabold px-3 py-1.5 rounded-lg border-0 outline-none cursor-pointer text-xs"
            >
              {academicYears.map((ay: any) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name} {ay.isActive ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Dynamic Month Navigation Bar */}
      <div className="card p-3 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl">
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all shadow-xs cursor-pointer"
            title="Previous Month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-base font-bold text-slate-900 dark:text-white sm:hidden">
            {monthNames[month - 1]} {year}
          </span>
        </div>

        {/* Dynamic Month Quick Switcher Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full custom-scrollbar">
          {yearMonths.map((m) => {
            const isSelected = year === m.year && month === m.month;
            return (
              <button
                key={m.label}
                onClick={() => setCurrentDate(new Date(m.year, m.month - 1, 1))}
                className={`px-3.5 py-1.5 text-xs font-extrabold tracking-wider uppercase rounded-xl transition-all border shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-soft scale-105'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3.5 py-1.5 text-xs font-black bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 rounded-xl hover:bg-indigo-100 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Current Month
          </button>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all shadow-xs shrink-0 cursor-pointer"
            title="Next Month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE-FIRST RESPONSIVE CALENDAR VIEW (< 768px)                          */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-6">
        {/* Sticky Month Header & Legend */}
        <div className="card p-4 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <button onClick={prevMonth} className="p-2 rounded-xl border border-slate-200 text-slate-600"><ChevronLeft className="w-4 h-4" /></button>
            <h2 className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
              {monthNames[month - 1]} {year}
            </h2>
            <button onClick={nextMonth} className="p-2 rounded-xl border border-slate-200 text-slate-600"><ChevronRight className="w-4 h-4" /></button>
          </div>

          {/* Compact Status Legend */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Instructional Day</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span> Holiday</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Event Day</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span> Exam Day</span>
          </div>

          {/* Mobile Week Strip */}
          <div className="grid grid-cols-7 text-center font-extrabold text-[11px] uppercase tracking-wider text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-red-500">SUN</div>
            <div>MON</div>
            <div>TUE</div>
            <div>WED</div>
            <div>THU</div>
            <div>FRI</div>
            <div className="text-amber-500">SAT</div>
          </div>

          {/* Mobile Compact Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 pt-1">
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`m-empty-${i}`} className="h-12" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const formattedMonth = String(month).padStart(2, '0');
              const formattedDay = String(dayNum).padStart(2, '0');
              const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

              const dayOfWeek = new Date(year, month - 1, dayNum).getDay();
              const isSunday = dayOfWeek === 0;
              const isSaturday = dayOfWeek === 6;
              const isWeekend = isSunday || isSaturday;

              const entry = entriesMap.get(dateStr);
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              const type = entry ? entry.dayType : (isWeekend ? 'HOLIDAY' : 'INSTRUCTIONAL');

              let dotColor = 'bg-emerald-500';
              if (type === 'HOLIDAY') dotColor = 'bg-red-500';
              else if (type === 'EVENT_DAY') dotColor = 'bg-amber-500';
              else if (type === 'EXAM_DAY') dotColor = 'bg-blue-500';

              return (
                <button
                  key={`m-day-${dayNum}`}
                  onClick={() => handleDayClick(dayNum)}
                  className={`h-12 flex flex-col items-center justify-center rounded-xl transition-all cursor-pointer relative ${
                    isToday ? 'bg-indigo-50 dark:bg-indigo-950/40' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`text-xs font-extrabold ${
                    isToday
                      ? 'bg-indigo-600 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-xs'
                      : isSunday
                      ? 'text-red-500'
                      : isSaturday
                      ? 'text-amber-500'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}>
                    {dayNum}
                  </span>

                  {/* Compact Status Indicator Dot */}
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor} mt-1`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Monthly Summary Card */}
        <div className="card p-5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-600" /> This Month Summary
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                🎓
              </div>
              <div>
                <p className="text-base font-black text-slate-900 dark:text-white">{monthStats.instructionalCount}</p>
                <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">Instructional Days</p>
              </div>
            </div>

            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 rounded-xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                🚩
              </div>
              <div>
                <p className="text-base font-black text-slate-900 dark:text-white">{monthStats.holidayCount}</p>
                <p className="text-[10px] font-bold text-red-700 dark:text-red-300 uppercase">Holidays</p>
              </div>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 rounded-xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm shrink-0">
                🏆
              </div>
              <div>
                <p className="text-base font-black text-slate-900 dark:text-white">{monthStats.eventCount}</p>
                <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase">Event Days</p>
              </div>
            </div>

            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                📝
              </div>
              <div>
                <p className="text-base font-black text-slate-900 dark:text-white">{monthStats.examCount}</p>
                <p className="text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase">Exam Days</p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Upcoming Events Card */}
        <div className="card p-5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flag className="w-4 h-4 text-indigo-600" /> Upcoming Events
            </h3>
            <span className="text-[10px] font-bold text-indigo-600 uppercase">This Month</span>
          </div>

          {monthStats.upcomingList.length === 0 ? (
            <p className="text-xs text-slate-400 italic text-center py-4">No upcoming holidays or events this month.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
              {monthStats.upcomingList.map((evt, idx) => (
                <div key={idx} onClick={() => handleDayClick(evt.dayNum)} className="p-3.5 bg-white dark:bg-slate-900 flex items-center justify-between cursor-pointer hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center font-mono shrink-0 ${
                      evt.type === 'HOLIDAY' ? 'bg-red-50 text-red-600 dark:bg-red-950/40' :
                      evt.type === 'EXAM_DAY' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/40' : 'bg-amber-50 text-amber-600'
                    }`}>
                      <span className="text-xs font-black">{evt.dayNum}</span>
                      <span className="text-[9px] uppercase font-bold">{monthShortNames[month - 1]}</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{evt.title}</p>
                      <p className={`text-[10px] font-bold ${
                        evt.type === 'HOLIDAY' ? 'text-red-600' : evt.type === 'EXAM_DAY' ? 'text-blue-600' : 'text-amber-600'
                      }`}>
                        {evt.type === 'HOLIDAY' ? 'Holiday' : evt.type === 'EXAM_DAY' ? 'Exam Day' : 'Event Day'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">All Day</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP & TABLET MONTH GRID (>= 768px)                                   */}
      {/* ========================================================================= */}
      <div className="hidden md:block card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs rounded-2xl bg-white dark:bg-slate-900">
        {/* Desktop Banner */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/30">
          <div className="flex items-center gap-3">
            <CalendarIcon className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-wide">
              {monthNames[month - 1]} {year}
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5 text-emerald-600 font-bold"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Instructional Day</span>
            <span className="flex items-center gap-1.5 text-red-600 font-bold"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span> Holiday</span>
            <span className="flex items-center gap-1.5 text-amber-600 font-bold"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Event Day</span>
            <span className="flex items-center gap-1.5 text-blue-600 font-bold"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span> Exam Day</span>
          </div>
        </div>

        {/* Days Header */}
        <div className="grid grid-cols-7 text-center font-bold text-xs uppercase tracking-wider bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 py-3 border-b border-slate-200 dark:border-slate-700">
          <div className="text-red-600 dark:text-red-400">Sunday</div>
          <div>Monday</div>
          <div>Tuesday</div>
          <div>Wednesday</div>
          <div>Thursday</div>
          <div>Friday</div>
          <div className="text-amber-600 dark:text-amber-400">Saturday</div>
        </div>

        {/* Days Grid */}
        {isLoading ? (
          <div className="flex justify-center items-center p-24">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 dark:divide-slate-800 min-h-[520px]">
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`empty-${i}`} className="bg-slate-50/40 dark:bg-slate-950/40 p-2 min-h-[90px]" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const formattedMonth = String(month).padStart(2, '0');
              const formattedDay = String(dayNum).padStart(2, '0');
              const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

              const dayOfWeek = new Date(year, month - 1, dayNum).getDay();
              const isSunday = dayOfWeek === 0;
              const isSaturday = dayOfWeek === 6;
              const isWeekend = isSunday || isSaturday;

              const entry = entriesMap.get(dateStr);
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              const isHoliday = entry ? entry.dayType === 'HOLIDAY' : false;
              const isExam = entry?.dayType === 'EXAM_DAY';
              const isEvent = entry?.dayType === 'EVENT_DAY';
              const isInstructional = entry ? entry.dayType === 'INSTRUCTIONAL' : (!isWeekend);

              return (
                <div
                  key={dateStr}
                  onClick={() => handleDayClick(dayNum)}
                  className={`p-2.5 min-h-[95px] flex flex-col justify-between transition-all group relative border-b border-r border-slate-100 dark:border-slate-800 cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 ${
                    isHoliday ? 'bg-red-50/40 dark:bg-red-950/20' :
                    isEvent ? 'bg-amber-50/40 dark:bg-amber-950/20' :
                    isExam ? 'bg-purple-50/40 dark:bg-purple-950/20' :
                    isToday ? 'bg-indigo-50/30 dark:bg-indigo-950/30 ring-2 ring-indigo-500 ring-inset' : 'bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-sm font-extrabold font-mono ${
                      isToday
                        ? 'bg-indigo-600 text-white rounded-lg w-7 h-7 flex items-center justify-center shadow-xs'
                        : isHoliday
                        ? 'bg-red-600 text-white rounded-lg px-1.5 py-0.5 shadow-xs'
                        : isEvent
                        ? 'bg-amber-500 text-white rounded-lg px-1.5 py-0.5 shadow-xs'
                        : isSunday
                        ? 'text-red-600 dark:text-red-400 font-bold'
                        : isSaturday
                        ? 'text-amber-600 dark:text-amber-400 font-bold'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}>
                      {dayNum}
                    </span>

                    {isAdmin && (
                      <span className="opacity-0 group-hover:opacity-100 text-[10px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded transition-opacity shadow-xs">
                        Edit
                      </span>
                    )}
                  </div>

                  <div className="mt-1 space-y-0.5 text-xs font-semibold">
                    {isHoliday && (
                      <div className="p-1 rounded bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-200">
                        <p className="font-extrabold text-[11px] flex items-center gap-1">
                          <Flag className="w-3 h-3 text-red-600 shrink-0" />
                          {entry?.title || 'Holiday'}
                        </p>
                      </div>
                    )}

                    {isEvent && (
                      <div className="p-1 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200">
                        <p className="font-extrabold text-[11px] flex items-center gap-1">
                          <Award className="w-3 h-3 text-amber-600 shrink-0" />
                          {entry?.title || 'Event Day'}
                        </p>
                      </div>
                    )}

                    {isExam && (
                      <div className="p-1 rounded bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-200">
                        <p className="font-extrabold text-[11px] flex items-center gap-1">
                          <GraduationCap className="w-3 h-3 text-purple-600 shrink-0" />
                          {entry?.title || 'Exam Day'}
                        </p>
                      </div>
                    )}

                    {isInstructional && !isHoliday && !isEvent && !isExam && (
                      <div>
                        <p className="text-emerald-700 dark:text-emerald-400 font-extrabold text-[12px]">
                          Instructional Day
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* TAP-TO-VIEW DATE DETAILS BOTTOM SHEET / MODAL                             */}
      {/* ========================================================================= */}
      {selectedDateStr && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSelectedDateStr(null)} />

          <div className="relative bg-white dark:bg-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in space-y-5 font-sans z-10 max-h-[90vh] overflow-y-auto custom-scrollbar">
            {/* Top Handle bar for mobile bottom sheet */}
            <div className="w-12 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xl shadow-xs shrink-0 ${
                  dayType === 'HOLIDAY' ? 'bg-red-500' :
                  dayType === 'EVENT_DAY' ? 'bg-amber-500' :
                  dayType === 'EXAM_DAY' ? 'bg-blue-600' : 'bg-emerald-600'
                }`}>
                  {dayType === 'HOLIDAY' ? '🚩' : dayType === 'EVENT_DAY' ? '🏆' : dayType === 'EXAM_DAY' ? '📝' : '🎓'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {new Date(selectedDateStr).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full font-black text-[11px] inline-block mt-0.5 ${
                    dayType === 'HOLIDAY' ? 'bg-red-100 text-red-800' :
                    dayType === 'EVENT_DAY' ? 'bg-amber-100 text-amber-800' :
                    dayType === 'EXAM_DAY' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {dayType === 'HOLIDAY' ? 'Holiday' : dayType === 'EVENT_DAY' ? 'Event Day' : dayType === 'EXAM_DAY' ? 'Exam Day' : 'Instructional Day'}
                  </span>
                </div>
              </div>

              <button onClick={() => setSelectedDateStr(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* ADMIN EDIT FORM vs NON-ADMIN READ ONLY */}
            {isAdmin ? (
              <form onSubmit={handleSaveDate} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Day Type Status *
                  </label>
                  <select
                    value={dayType}
                    onChange={(e: any) => setDayType(e.target.value)}
                    className="input-field py-2"
                  >
                    <option value="INSTRUCTIONAL">🟢 Instructional Day (Regular Classes)</option>
                    <option value="HOLIDAY">🔴 Holiday (No Classes)</option>
                    <option value="EXAM_DAY">🔵 Examination Day</option>
                    <option value="EVENT_DAY">🟡 Event / Annual Day</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Title / Event Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Independence Day, Unit Test Begins"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input-field py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Description / Note
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Normal instructional day with regular timetable."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="input-field py-2"
                  />
                </div>

                <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setSelectedDateStr(null)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={upsertMutation.isPending}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition-colors shadow-soft flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {upsertMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Entry
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 text-xs font-medium">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <CalendarCheck className="w-3.5 h-3.5 text-indigo-600" /> Day Type
                  </span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {dayType === 'HOLIDAY' ? 'Holiday' : dayType === 'EVENT_DAY' ? 'Event Day' : dayType === 'EXAM_DAY' ? 'Exam Day' : 'Instructional Day'}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" /> Title
                  </span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {title || (dayType === 'HOLIDAY' ? 'School Closed' : 'Regular Classes')}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-indigo-600" /> Description
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {description || (dayType === 'HOLIDAY' ? 'School holiday / non-working day.' : 'Normal instructional day with regular timetable.')}
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setSelectedDateStr(null)}
                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm rounded-2xl transition-all shadow-md cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicCalendarPage;
