import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useAuth } from '../../../contexts/AuthContext';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, 
  Loader2, X, Info, Edit3, Sparkles, GraduationCap, RefreshCw, Flag, Award
} from 'lucide-react';
import toast from 'react-hot-toast';

export const AcademicCalendarPage = () => {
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

  // Dynamically compute the exact months included in the selected Academic Year
  const yearMonths = React.useMemo(() => {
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

  // Query Calendar entries for current month with refetchOnWindowFocus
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
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];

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

  const entriesMap = new Map();
  calendarData.forEach((entry: any) => {
    const dateOnly = parseDateStr(entry.date);
    entriesMap.set(dateOnly, entry);
  });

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
      setDayType('INSTRUCTIONAL');
      setTitle('');
      setDescription('');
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

  return (
    <div className="space-y-6 animate-fade-in pb-12 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Academic <span className="gradient-text">Calendar</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Configure instructional days, national holidays, examination schedules, and academic events.'
              : 'Inspect official institutional instructional days, holidays, and examination schedules.'}
          </p>
        </div>

        {/* Academic Session Switcher & Manual Refresh */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-sm"
            title="Refresh Calendar"
          >
            <RefreshCw className={`w-4 h-4 text-indigo-600 ${isRefetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-xs">
            <span className="font-bold text-slate-500 pl-2">Session:</span>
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
              className="bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 font-extrabold px-3 py-1.5 rounded-lg border-0 outline-none cursor-pointer text-xs"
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
      <div className="card p-3 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl">
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all shadow-sm shrink-0"
            title="Previous Month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Month Quick Switcher Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full custom-scrollbar">
          {yearMonths.map((m) => {
            const isSelected = year === m.year && month === m.month;
            return (
              <button
                key={m.label}
                onClick={() => setCurrentDate(new Date(m.year, m.month - 1, 1))}
                className={`px-4 py-2 text-xs font-extrabold tracking-wider uppercase rounded-xl transition-all border shrink-0 ${
                  isSelected
                    ? 'bg-primary text-white border-primary shadow-soft scale-105'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
                style={isSelected ? { backgroundColor: 'var(--primary)' } : undefined}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-4 py-2 text-xs font-black bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 rounded-xl hover:bg-indigo-100 transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" /> Current Month
          </button>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all shadow-sm shrink-0"
            title="Next Month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Calendar Grid Card */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900">
        {/* Banner */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/30">
          <div className="flex items-center gap-3">
            <CalendarIcon className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-wide">
              {monthNames[month - 1]} {year}
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1 text-red-600 font-bold"><Flag className="w-3.5 h-3.5" /> National Holiday</span>
            <span className="flex items-center gap-1 text-amber-600 font-bold"><Award className="w-3.5 h-3.5" /> Event Day</span>
            <span className="flex items-center gap-1 text-emerald-600 font-bold">✓ Instructional</span>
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
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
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
                  onClick={() => isAdmin && handleDayClick(dayNum)}
                  className={`p-2.5 min-h-[95px] flex flex-col justify-between transition-all group relative border-b border-r border-slate-100 dark:border-slate-800 ${
                    isAdmin ? 'cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20' : ''
                  } ${
                    isHoliday ? 'bg-red-50/40 dark:bg-red-950/20' :
                    isEvent ? 'bg-amber-50/40 dark:bg-amber-950/20' :
                    isExam ? 'bg-purple-50/40 dark:bg-purple-950/20' :
                    isToday ? 'bg-indigo-50/30 dark:bg-indigo-950/30 ring-2 ring-indigo-500 ring-inset' : 'bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-sm font-extrabold font-mono ${
                      isToday
                        ? 'bg-indigo-600 text-white rounded-lg w-7 h-7 flex items-center justify-center shadow-soft'
                        : isHoliday
                        ? 'bg-red-600 text-white rounded-lg px-1.5 py-0.5 shadow-sm'
                        : isEvent
                        ? 'bg-amber-500 text-white rounded-lg px-1.5 py-0.5 shadow-sm'
                        : isSunday
                        ? 'text-red-600 dark:text-red-400 font-bold'
                        : isSaturday
                        ? 'text-amber-600 dark:text-amber-400 font-bold'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}>
                      {dayNum}
                    </span>

                    {isAdmin && (
                      <span className="opacity-0 group-hover:opacity-100 text-[10px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded transition-opacity shadow-sm">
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
                        {entry?.description && (
                          <p className="text-[10px] text-red-600 dark:text-red-300 font-medium line-clamp-2 mt-0.5">
                            {entry.description}
                          </p>
                        )}
                      </div>
                    )}

                    {isEvent && (
                      <div className="p-1 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200">
                        <p className="font-extrabold text-[11px] flex items-center gap-1">
                          <Award className="w-3 h-3 text-amber-600 shrink-0" />
                          {entry?.title || 'Event Day'}
                        </p>
                        {entry?.description && (
                          <p className="text-[10px] text-amber-700 dark:text-amber-300 font-medium line-clamp-2 mt-0.5">
                            {entry.description}
                          </p>
                        )}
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
                        {entry?.description && (
                          <p className="text-slate-500 text-[10px] font-normal">
                            ({entry.description})
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin Edit Date Popup Modal */}
      {selectedDateStr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedDateStr(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-indigo-600" />
                Configure Date ({selectedDateStr})
              </h3>
              <button onClick={() => setSelectedDateStr(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDate} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Day Type Status *
                </label>
                <select
                  value={dayType}
                  onChange={(e: any) => setDayType(e.target.value)}
                  className="input-field"
                >
                  <option value="INSTRUCTIONAL">✓ Instructional Day (Regular Classes)</option>
                  <option value="HOLIDAY">🚩 Holiday (No Classes)</option>
                  <option value="EXAM_DAY">📝 Examination Day</option>
                  <option value="EVENT_DAY">🏆 Event / Annual Day</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Title / Event Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Independence Day, Annual Sports Day"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description / Note (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Flag hoisting & cultural performance"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSelectedDateStr(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={upsertMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-soft flex items-center gap-2"
                >
                  {upsertMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicCalendarPage;
