import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchClasses, fetchSubjects } from '../queries/academicsApi';
import { apiClient } from '../../../services/apiClient';
import { 
  Clock, Plus, BookOpen, Trash2, Loader2, X, Grid, Table, Sparkles, 
  UserCheck, AlertTriangle, Calendar, CheckCircle2, Lock, ShieldAlert, Check, Printer, Edit2, AlertCircle, Settings, User, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useAuth } from '../../../contexts/AuthContext';
import { getTimeSlots, saveTimeSlots, TimeSlot, DEFAULT_TIME_SLOTS } from '../../../config/timeSlots';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const TARGET_PERIODS_PER_WEEK = 6; // Standard weekly load target per subject

// Soft pastel color themes per subject for UI
const getSubjectColorTheme = (subjectName: string = '') => {
  const norm = subjectName.toLowerCase();
  if (norm.includes('math')) return 'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/60';
  if (norm.includes('english')) return 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/60';
  if (norm.includes('sci')) return 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60';
  if (norm.includes('soc')) return 'bg-yellow-50 text-yellow-900 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-800/60';
  if (norm.includes('lang') || norm.includes('urdu') || norm.includes('hindi')) return 'bg-purple-50 text-purple-900 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800/60';
  if (norm.includes('comp') || norm.includes('it')) return 'bg-indigo-50 text-indigo-900 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800/60';
  
  const colors = [
    'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/60',
    'bg-teal-50 text-teal-900 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800/60',
    'bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/60',
    'bg-violet-50 text-violet-900 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800/60'
  ];
  let hash = 0;
  for (let i = 0; i < subjectName.length; i++) hash += subjectName.charCodeAt(i);
  return colors[hash % colors.length];
};

export const TimetablePage = () => {
  const { user: authUser } = useAuth();
  const queryClient = useQueryClient();

  // Query full user auth profile for student / teacher metadata
  const { data: meResponse } = useQuery({
    queryKey: ['auth-me'],
    queryFn: async () => (await apiClient.get('/auth/me')).data.data
  });

  const user = meResponse || authUser;
  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';

  const [selectedClassId, setSelectedClassId] = useState('');
  const [viewMode, setViewMode] = useState<'matrix' | 'table'>('matrix');
  const [teacherViewType, setTeacherViewType] = useState<'class' | 'teaching'>('teaching');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfigureSlotsModalOpen, setIsConfigureSlotsModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [periodToDelete, setPeriodToDelete] = useState<string | null>(null);

  // Print Mode state: 'class' | 'teacher' | 'student' | 'blank'
  const [printTemplate, setPrintTemplate] = useState<'class' | 'teacher' | 'student' | 'blank'>('class');
  const [selectedPrintTeacherId, setSelectedPrintTeacherId] = useState('');
  const [selectedPrintStudentId, setSelectedPrintStudentId] = useState('');

  // Configured Time Slots / Periods State
  const [configuredTimeSlots, setConfiguredTimeSlots] = useState<TimeSlot[]>(() => getTimeSlots());
  const [editableTimeSlots, setEditableTimeSlots] = useState<TimeSlot[]>([]);

  const [selectedSlotId, setSelectedSlotId] = useState(configuredTimeSlots[0]?.id || '');
  const [form, setForm] = useState({
    classId: '',
    subjectId: '',
    teacherId: '',
    dayOfWeek: 'MONDAY',
    startTime: configuredTimeSlots[0]?.startTime || '09:00',
    endTime: configuredTimeSlots[0]?.endTime || '10:00',
    roomNumber: 'Room 101'
  });

  // Queries
  const { data: rawClasses = [], isLoading: isLoadingClasses } = useQuery({ queryKey: ['classes'], queryFn: fetchClasses });
  const { data: masterSubjectsData = [] } = useQuery({ queryKey: ['subjects'], queryFn: fetchSubjects });
  const masterSubjects = Array.isArray(masterSubjectsData) ? masterSubjectsData : (masterSubjectsData?.data || []);

  // Fetch Full Roster (Mapped ClassSubjects + Teacher Assignments from Teacher Assignment module)
  const { data: fullRosterData = [] } = useQuery({
    queryKey: ['teacher-roster'],
    queryFn: async () => {
      const res = await apiClient.get('/subjects/roster');
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    }
  });
  const fullRoster = Array.isArray(fullRosterData) ? fullRosterData : [];

  // Fetch Students List for Student Print Option
  const { data: rawStudentsQueryData = [] } = useQuery({
    queryKey: ['students-print-list'],
    queryFn: async () => {
      const res = await apiClient.get('/students');
      const d = res.data?.data ?? res.data;
      if (Array.isArray(d)) return d;
      if (Array.isArray(d?.data)) return d.data;
      if (Array.isArray(res.data)) return res.data;
      return [];
    }
  });
  const studentsList = Array.isArray(rawStudentsQueryData) ? rawStudentsQueryData : (rawStudentsQueryData?.data || []);

  // Filter classes according to Role
  const childEnrollments = user?.parentProfile?.students?.[0]?.enrollments || [];
  const studentEnrollments = isStudent
    ? (user?.studentProfile?.enrollments || [])
    : isParent
    ? childEnrollments
    : [];

  const studentClassIds = studentEnrollments.map((en: any) => en.classId);

  const classes = (isStudent || isParent)
    ? rawClasses.filter((c: any) => studentClassIds.includes(c.id))
    : isTeacher
    ? rawClasses.filter((c: any) => c.teacherId === (user as any).teacherProfile?.id || c.teacher?.id === (user as any).teacherProfile?.id || c.teacher?.userId === user.id)
    : rawClasses;

  // Auto-select initial class
  useEffect(() => {
    if (classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const { data: rawTeachersData = [] } = useQuery({
    queryKey: ['teachers'],
    queryFn: async () => {
      const res = await apiClient.get('/teachers');
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    }
  });
  const teachers = Array.isArray(rawTeachersData) ? rawTeachersData : [];

  // Fetch Class Timetable Periods
  const { data: rawPeriodsData = [], isLoading: isLoadingClassTimetable } = useQuery({
    queryKey: ['timetable', selectedClassId],
    queryFn: async () => {
      if (!selectedClassId) return [];
      const res = await apiClient.get(`/timetable/class/${selectedClassId}`);
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: !!selectedClassId && (!isTeacher || teacherViewType === 'class')
  });
  const periods = Array.isArray(rawPeriodsData) ? rawPeriodsData : [];

  // Fetch Teacher's Complete Teaching Roster (across ALL classes)
  const currentTeacherId = user?.teacherProfile?.id;
  const { data: rawTeacherTeachingPeriods = [], isLoading: isLoadingTeacherTimetable } = useQuery({
    queryKey: ['timetable-teacher', currentTeacherId],
    queryFn: async () => {
      if (!currentTeacherId) return [];
      const res = await apiClient.get(`/timetable/teacher/${currentTeacherId}`);
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isTeacher && teacherViewType === 'teaching' && !!currentTeacherId
  });
  const teacherTeachingPeriods = Array.isArray(rawTeacherTeachingPeriods) ? rawTeacherTeachingPeriods : [];

  // Query for Selected Teacher Print Timetable
  const { data: rawPrintTeacherPeriods = [] } = useQuery({
    queryKey: ['timetable-teacher-print', selectedPrintTeacherId],
    queryFn: async () => {
      if (!selectedPrintTeacherId) return [];
      const res = await apiClient.get(`/timetable/teacher/${selectedPrintTeacherId}`);
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: !!selectedPrintTeacherId && printTemplate === 'teacher'
  });
  const printTeacherPeriods = Array.isArray(rawPrintTeacherPeriods) ? rawPrintTeacherPeriods : [];

  const isRosterMode = isTeacher && teacherViewType === 'teaching';
  const activePeriods = isRosterMode ? teacherTeachingPeriods : periods;
  const isLoadingTimetable = isRosterMode ? isLoadingTeacherTimetable : isLoadingClassTimetable;

  // Selected Class details
  const currentClassObj = useMemo(() => {
    if (!Array.isArray(classes)) return null;
    return classes.find((c: any) => c.id === selectedClassId);
  }, [classes, selectedClassId]);

  // Selected Teacher for Print
  const selectedPrintTeacher = useMemo(() => {
    if (!Array.isArray(teachers)) return null;
    return teachers.find((t: any) => t.id === selectedPrintTeacherId);
  }, [teachers, selectedPrintTeacherId]);

  // Selected Student for Print
  const selectedPrintStudent = useMemo(() => {
    if (!Array.isArray(studentsList)) return null;
    return studentsList.find((s: any) => s.id === selectedPrintStudentId);
  }, [studentsList, selectedPrintStudentId]);

  // Roster items mapped to the currently selected class from Teacher Assignment module
  const classSubjectsMapped = useMemo(() => {
    if (!selectedClassId) return [];
    return fullRoster.filter((r: any) => r.classId === selectedClassId);
  }, [fullRoster, selectedClassId]);

  // Available subjects for selected class in modal
  const modalAvailableSubjects = useMemo(() => {
    const targetClassId = form.classId || selectedClassId;
    if (!targetClassId) return masterSubjects;
    const mapped = fullRoster.filter((r: any) => r.classId === targetClassId);
    if (mapped.length === 0) return masterSubjects;
    return mapped.map((r: any) => r.subject).filter(Boolean);
  }, [form.classId, selectedClassId, fullRoster, masterSubjects]);

  // Auto-fill teacher when classId & subjectId are selected in modal
  useEffect(() => {
    if (form.classId && form.subjectId) {
      const matchedRosterItem = fullRoster.find(
        (r: any) => r.classId === form.classId && r.subjectId === form.subjectId
      );
      const assignedTeacher = (matchedRosterItem?.teacherAssignments && matchedRosterItem.teacherAssignments[0]?.teacher) || 
                              (matchedRosterItem?.teachers && matchedRosterItem.teachers[0]?.teacher);
      if (assignedTeacher) {
        setForm(prev => ({ ...prev, teacherId: assignedTeacher.id }));
      }
    }
  }, [form.classId, form.subjectId, fullRoster]);

  // Slot Availability Evaluator for selected Day & Class & Teacher
  const slotAvailabilityStatus = useMemo(() => {
    const targetClassId = form.classId || selectedClassId;
    const targetDay = form.dayOfWeek;
    const targetTeacherId = form.teacherId;

    return configuredTimeSlots.map((slot) => {
      // 1. Check Class Clash for this slot
      const classClashPeriod = periods.find((p: any) => p.dayOfWeek === targetDay && p.startTime === slot.startTime);
      if (classClashPeriod) {
        const subName = classClashPeriod.classSubject?.subject?.name || classClashPeriod.subject?.name || 'Subject';
        return {
          slot,
          available: false,
          reason: `Occupied by ${subName} (${currentClassObj?.name || 'Class'})`
        };
      }

      // 2. Check Teacher Clash across all teaching periods
      if (targetTeacherId) {
        const teacherClashPeriod = teacherTeachingPeriods.find(
          (p: any) => p.dayOfWeek === targetDay && p.startTime === slot.startTime
        );
        if (teacherClashPeriod) {
          const classNameStr = teacherClashPeriod.class?.name || 'another class';
          const subName = teacherClashPeriod.classSubject?.subject?.name || teacherClashPeriod.subject?.name || 'Subject';
          return {
            slot,
            available: false,
            reason: `Teacher assigned to ${classNameStr} for ${subName}`
          };
        }
      }

      return {
        slot,
        available: true,
        reason: 'Available'
      };
    });
  }, [form.classId, form.dayOfWeek, form.teacherId, selectedClassId, periods, teacherTeachingPeriods, configuredTimeSlots, currentClassObj]);

  // Handle Configure Time Slots Modal
  const handleOpenConfigureSlotsModal = () => {
    setEditableTimeSlots([...configuredTimeSlots]);
    setIsConfigureSlotsModalOpen(true);
  };

  const handleSaveTimeSlots = () => {
    saveTimeSlots(editableTimeSlots);
    setConfiguredTimeSlots(editableTimeSlots);
    setIsConfigureSlotsModalOpen(false);
    toast.success('Period Timings Updated Successfully!');
    queryClient.invalidateQueries({ queryKey: ['timetable'] });
  };

  const handleResetDefaultSlots = () => {
    setEditableTimeSlots([...DEFAULT_TIME_SLOTS]);
  };

  // Helper for rendering print period cell
  const getPrintPeriodForDayAndSlot = (day: string, slot: TimeSlot) => {
    let targetList = activePeriods;
    if (printTemplate === 'teacher' && printTeacherPeriods.length > 0) {
      targetList = printTeacherPeriods;
    }

    const matched = targetList.find((p: any) => {
      if (!p.startTime) return false;
      const pStartH = parseInt(p.startTime.split(':')[0], 10);
      const pStartM = parseInt(p.startTime.split(':')[1] || '0', 10);
      const slotStartH = parseInt(slot.startTime.split(':')[0], 10);
      const slotStartM = parseInt(slot.startTime.split(':')[1] || '0', 10);
      return p.dayOfWeek === day && (p.startTime === slot.startTime || (pStartH === slotStartH && Math.abs(pStartM - slotStartM) <= 15));
    });

    if (!matched) return null;

    const subName = matched.classSubject?.subject?.name || matched.subject?.name || 'Subject';
    const classNameStr = matched.class?.name || currentClassObj?.name || 'Class';
    const teacherName = matched.teacher ? `${matched.teacher.firstName} ${matched.teacher.lastName}` : (user?.teacherProfile ? `${user.teacherProfile.firstName} ${user.teacherProfile.lastName}` : 'Assigned Staff');

    return {
      subName: printTemplate === 'teacher' ? `${subName} (${classNameStr})` : subName,
      teacherName: printTemplate === 'teacher' ? classNameStr : teacherName,
      roomNumber: matched.roomNumber || 'Room 101'
    };
  };

  // Trigger Print Browser Action with Isolated Popup Window (Strict 1-Page A4 Landscape Layout)
  const handleExecutePrint = () => {
    setIsPrintModalOpen(false);

    const printArea = document.getElementById('printable-timetable-area');
    if (!printArea) {
      toast.error('Printable timetable area not found');
      return;
    }

    const printWindow = window.open('', '_blank', 'width=1100,height=850');
    if (!printWindow) {
      toast.error('Please allow popups to print official timetable');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Official Class Timetable - Inspire Educational Academy</title>
          <style>
            @page {
              size: A4 landscape;
              margin: 5mm;
            }
            html, body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              margin: 0;
              padding: 0;
              background: #ffffff !important;
              color: #0f172a !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              height: 100vh;
              overflow: hidden;
            }
            * {
              box-sizing: border-box;
            }
            .print-container {
              width: 100%;
              max-height: 100vh;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              padding: 4px 8px;
              page-break-inside: avoid;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }
            .font-bold { font-weight: 700; }
            .font-semibold { font-weight: 600; }
            .font-extrabold { font-weight: 800; }
            .font-black { font-weight: 900; }
            .uppercase { text-transform: uppercase; }
            
            /* Header */
            .school-header {
              text-align: center;
              border-bottom: 2px solid #1e3a8a;
              padding-bottom: 4px;
              margin-bottom: 6px;
            }
            .school-title {
              font-size: 18px;
              font-weight: 900;
              color: #1e3a8a;
              letter-spacing: 1px;
              margin: 0;
              text-transform: uppercase;
            }
            .document-subtitle {
              font-size: 11px;
              font-weight: 800;
              color: #475569;
              letter-spacing: 1.5px;
              margin-top: 2px;
              text-transform: uppercase;
            }

            /* Metadata Bar */
            .meta-bar {
              display: grid;
              grid-template-columns: 1fr 1fr;
              font-size: 10px;
              font-weight: 600;
              background: #f8fafc !important;
              border: 1px solid #cbd5e1;
              border-radius: 4px;
              padding: 4px 8px;
              row-gap: 2px;
              margin-bottom: 8px;
            }

            /* Timetable Table Grid */
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 8px;
              table-layout: fixed;
            }
            th, td {
              border: 1px solid #475569;
              font-size: 10px;
              vertical-align: top;
              padding: 3px 5px;
              overflow: hidden;
            }
            th {
              background: #1e3a8a !important;
              color: #ffffff !important;
              font-weight: 800;
              text-transform: uppercase;
              text-align: center;
            }
            th.break-header {
              background: #64748b !important;
              color: #ffffff !important;
              font-size: 9px;
              width: 48px;
            }
            td.day-cell {
              background: #f1f5f9 !important;
              font-weight: 800;
              text-transform: uppercase;
              text-align: center;
              vertical-align: middle;
              width: 70px;
              color: #1e3a8a;
            }
            td.break-cell {
              background: #e2e8f0 !important;
              text-align: center;
              vertical-align: middle;
              font-weight: 700;
              font-size: 9px;
              color: #64748b;
            }
            td.slot-cell {
              height: 38px;
              background: #ffffff;
            }
            .subject-title {
              font-weight: 800;
              font-size: 10px;
              color: #0f172a;
              text-transform: uppercase;
              line-height: 1.1;
            }
            .teacher-sub {
              font-size: 9px;
              color: #334155;
              font-weight: 600;
              margin-top: 2px;
            }
            .room-sub {
              font-size: 8px;
              color: #64748b;
              font-family: monospace;
              margin-top: 1px;
            }

            /* Signatures */
            .signatures-grid {
              display: grid;
              grid-template-columns: 1fr 1fr 1fr;
              text-align: center;
              font-size: 10px;
              font-weight: 700;
              margin-top: 10px;
              padding-top: 4px;
            }
            .sig-line {
              margin-bottom: 20px;
              color: #94a3b8;
            }

            /* Notes */
            .erp-notes {
              border-top: 1px solid #cbd5e1;
              padding-top: 4px;
              margin-top: 6px;
              font-size: 8.5px;
              color: #64748b;
              line-height: 1.2;
            }
          </style>
        </head>
        <body>
          <div className="print-container">
            ${printArea.innerHTML}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 600);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Mutations
  const createPeriodMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        classId: form.classId,
        subjectId: form.subjectId,
        teacherId: form.teacherId || undefined,
        dayOfWeek: form.dayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
      };

      return (await apiClient.post('/timetable/period', payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable'] });
      queryClient.invalidateQueries({ queryKey: ['timetable-teacher'] });
      toast.success('Period allotted successfully');
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to allot period');
    }
  });

  const deletePeriodMutation = useMutation({
    mutationFn: async (id: string) => {
      return (await apiClient.delete(`/timetable/period/${id}`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable'] });
      queryClient.invalidateQueries({ queryKey: ['timetable-teacher'] });
      toast.success('Period removed');
      setPeriodToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to remove period');
    }
  });

  const handleOpenModal = (preselectedSubjectId?: string, preselectedTeacherId?: string, preselectedDay?: string, preselectedSlot?: TimeSlot) => {
    const defaultSlot = preselectedSlot || configuredTimeSlots[0];
    const targetClassId = selectedClassId || (classes[0]?.id ?? '');
    
    let initialTeacherId = preselectedTeacherId || '';
    if (targetClassId && preselectedSubjectId && !initialTeacherId) {
      const item = fullRoster.find((r: any) => r.classId === targetClassId && r.subjectId === preselectedSubjectId);
      const t = (item?.teacherAssignments && item.teacherAssignments[0]?.teacher) || (item?.teachers && item.teachers[0]?.teacher);
      if (t) initialTeacherId = t.id;
    }

    setSelectedSlotId(defaultSlot?.id || '');
    setForm({
      classId: targetClassId,
      subjectId: preselectedSubjectId || (classSubjectsMapped[0]?.subject?.id || masterSubjects[0]?.id || ''),
      teacherId: initialTeacherId,
      dayOfWeek: preselectedDay || 'MONDAY',
      startTime: defaultSlot?.startTime || '09:00',
      endTime: defaultSlot?.endTime || '10:00',
      roomNumber: 'Room 101'
    });
    setIsModalOpen(true);
  };

  // Group periods by day
  const periodsByDay = DAYS.reduce((acc, day) => {
    acc[day] = activePeriods.filter((p: any) => p.dayOfWeek === day);
    return acc;
  }, {} as Record<string, any[]>);

  // Prerequisite Check: No Subjects Found
  if (masterSubjects.length === 0) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <BookOpen className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">No Subjects Available</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Please create subjects first before creating class timetables.
        </p>
        <Link
          to="/academics/subjects"
          className="inline-flex items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-soft"
        >
          Go to Subjects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {isStudent ? 'My Class' : isParent ? 'My Child\'s Class' : isTeacher ? 'Teaching & Class' : 'Class'} <span className="gradient-text">Timetable</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin 
              ? 'Clash-free period-based weekly schedule engine with official 1-page A4 landscape printing.'
              : (isStudent || isParent)
              ? 'View weekly slot-based matrix timetable and registered course roster for your child\'s class.'
              : 'Inspect your assigned teaching roster across all classes or view your managed class schedule.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Configure Time Slots Button (Admin Only) */}
          {isAdmin && (
            <button
              onClick={handleOpenConfigureSlotsModal}
              className="flex items-center px-3.5 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors font-bold text-xs shadow-sm cursor-pointer"
              title="Configure Period Timings"
            >
              <Settings className="w-4 h-4 mr-1.5 text-indigo-600 dark:text-indigo-400" />
              Configure Period Timings
            </button>
          )}

          {/* Print Options Button */}
          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="flex items-center px-3.5 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors font-bold text-xs shadow-sm cursor-pointer"
            title="Print Timetable (Official 1-Page A4 Landscape Format)"
          >
            <Printer className="w-4 h-4 mr-1.5 text-indigo-600 dark:text-indigo-400" />
            Print Timetable
          </button>

          {/* View Switcher Tabs */}
          <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center shrink-0">
            <button
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'matrix'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Weekly Grid Matrix
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Table className="w-3.5 h-3.5" /> Registered Subjects Register
            </button>
          </div>

          {isAdmin && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-bold text-xs transition-colors shadow-soft shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Allot Period
            </button>
          )}
        </div>
      </div>

      {/* Control Bar & Class Summary Header */}
      <div className="card p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex-1 max-w-xl">
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              {isRosterMode ? 'Schedule View Scope' : (isStudent || isParent) ? 'Enrolled Class' : 'Select Class / Batch'}
            </label>
            {isRosterMode ? (
              <div className="input-field font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 flex items-center justify-between py-2 text-xs">
                <span>👤 All Assigned Teaching Classes (My Teaching Roster)</span>
                <span className="px-2 py-0.5 bg-indigo-600 text-white text-[10px] rounded-full uppercase">Active Roster</span>
              </div>
            ) : isLoadingClasses ? (
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading class schedule...
              </div>
            ) : (
              <select
                className="input-field font-extrabold text-indigo-600 dark:text-indigo-400 py-2 text-sm bg-slate-50 dark:bg-slate-800"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                {classes.length === 0 && <option value="">No enrolled classes</option>}
                {classes.map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.academicYear?.name || 'Academic Session'})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Teacher View Mode Switcher */}
          {isTeacher && (
            <div className="flex items-center gap-2 p-1.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
              <button
                onClick={() => setTeacherViewType('teaching')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  teacherViewType === 'teaching'
                    ? 'bg-indigo-600 text-white shadow-soft'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                My Teaching Roster
              </button>
              <button
                onClick={() => setTeacherViewType('class')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  teacherViewType === 'class'
                    ? 'bg-indigo-600 text-white shadow-soft'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                Class Teacher Schedule
              </button>
            </div>
          )}
        </div>

        {/* School Standard Metadata Bar */}
        {currentClassObj && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-1">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Academic Year</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{currentClassObj.academicYear?.name || '2026-2027'}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Class</span>
              <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{currentClassObj.name}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Class Teacher</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">
                {currentClassObj.teacher ? `${currentClassObj.teacher.firstName} ${currentClassObj.teacher.lastName}` : 'Unassigned'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Subjects</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{classSubjectsMapped.length} Subjects</span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 col-span-2 sm:col-span-1">
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase block">Weekly Periods</span>
              <span className="font-extrabold text-indigo-700 dark:text-indigo-300">{activePeriods.length} / 36 Allotted</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Timetable View */}
      {isLoadingTimetable ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* MAIN TIMETABLE AREA (3 Cols) */}
          <div className="lg:col-span-3 space-y-6">
            {/* ========================================================= */}
            {/* VIEW MODE 1: WEEKLY GRID MATRIX VIEW */}
            {/* ========================================================= */}
            {viewMode === 'matrix' && (
              <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl">
                <div className="p-4 bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Grid className="w-4 h-4 text-indigo-600" />
                    Weekly Class Timetable Matrix • {isRosterMode ? 'My Teaching Roster' : (currentClassObj?.name || 'Class')}
                  </h3>
                  <span className="text-xs font-mono font-semibold px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full">
                    {activePeriods.length} Periods Scheduled
                  </span>
                </div>

                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-xs text-center border-collapse min-w-[850px]">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                        <th className="p-3 border-r border-slate-200 dark:border-slate-700 w-24 bg-slate-200/60 dark:bg-slate-800 uppercase tracking-wider text-left">
                          Day / Period
                        </th>
                        {configuredTimeSlots.map((slot, idx) => {
                          const isLunchSlot = idx === 3; // Break / Lunch slot after period 3
                          return (
                            <React.Fragment key={slot.id}>
                              {isLunchSlot && (
                                <th className="p-2 border-r border-slate-300 dark:border-slate-700 bg-slate-200/70 dark:bg-slate-800 font-bold text-[10px] uppercase text-slate-500 w-16">
                                  BREAK / LUNCH
                                </th>
                              )}
                              <th className="p-2.5 border-r border-slate-200 dark:border-slate-700 font-mono text-[11px] bg-slate-50 dark:bg-slate-800/70">
                                <div className="font-extrabold text-indigo-600 dark:text-indigo-400">Period {idx + 1}</div>
                                <div className="text-[9px] text-slate-400 font-normal mt-0.5">{slot.startTime} &darr; {slot.endTime}</div>
                              </th>
                            </React.Fragment>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {DAYS.map((day) => {
                        const isToday = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase() === day;
                        const dayPeriods = periodsByDay[day] || [];

                        return (
                          <tr
                            key={day}
                            className={`border-b border-slate-200 dark:border-slate-800 transition-colors ${
                              isToday ? 'bg-indigo-50/30 dark:bg-indigo-950/20' : 'hover:bg-slate-50/40'
                            }`}
                          >
                            {/* Day Header */}
                            <td className={`p-3 border-r border-slate-200 dark:border-slate-700 font-extrabold uppercase text-left ${
                              isToday ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30' : 'text-slate-800 dark:text-slate-200 bg-slate-100/50 dark:bg-slate-800/50'
                            }`}>
                              <div className="flex items-center justify-between">
                                <span>{day.slice(0, 3)}</span>
                                {isToday && <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />}
                              </div>
                            </td>

                            {/* Periods */}
                            {configuredTimeSlots.map((slot, idx) => {
                              const isLunchSlot = idx === 3;
                              const matchedPeriod = dayPeriods.find((p: any) => {
                                if (!p.startTime) return false;
                                const pStartH = parseInt(p.startTime.split(':')[0], 10);
                                const pStartM = parseInt(p.startTime.split(':')[1] || '0', 10);
                                const slotStartH = parseInt(slot.startTime.split(':')[0], 10);
                                const slotStartM = parseInt(slot.startTime.split(':')[1] || '0', 10);
                                return p.startTime === slot.startTime || (pStartH === slotStartH && Math.abs(pStartM - slotStartM) <= 15);
                              });

                              return (
                                <React.Fragment key={slot.id}>
                                  {/* Lunch Column Separator */}
                                  {isLunchSlot && (
                                    <td className="p-1 border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-center font-bold text-[9px] text-slate-400">
                                      LUNCH
                                    </td>
                                  )}

                                  {matchedPeriod ? (
                                    <td className="p-1.5 border-r border-slate-200 dark:border-slate-700 align-top">
                                      {(() => {
                                        const subName = matchedPeriod.classSubject?.subject?.name || matchedPeriod.subject?.name || 'Subject';
                                        const teacherName = matchedPeriod.teacher ? `${matchedPeriod.teacher.firstName} ${matchedPeriod.teacher.lastName}` : (user?.teacherProfile ? `${user.teacherProfile.firstName} ${user.teacherProfile.lastName}` : 'Assigned Staff');
                                        const colorClass = getSubjectColorTheme(subName);

                                        return (
                                          <div className={`p-2.5 rounded-xl border ${colorClass} shadow-2xs space-y-1 relative group text-left transition-all hover:scale-[1.02]`}>
                                            <div className="flex justify-between items-start">
                                              <span className="font-extrabold text-[11px] uppercase tracking-wider block truncate max-w-[110px]" title={subName}>
                                                {subName}
                                              </span>
                                              {isAdmin && (
                                                <button
                                                  onClick={() => setPeriodToDelete(matchedPeriod.id)}
                                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                                                  title="Remove Period"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              )}
                                            </div>

                                            <p className="text-[10px] font-semibold opacity-90 truncate max-w-[120px]">
                                              {teacherName}
                                            </p>

                                            <div className="text-[9px] font-mono opacity-75 flex justify-between pt-0.5 border-t border-black/10 dark:border-white/10">
                                              <span>{matchedPeriod.roomNumber || 'Room 101'}</span>
                                              <span className="font-semibold">{matchedPeriod.startTime || slot.startTime}</span>
                                            </div>
                                          </div>
                                        );
                                      })()}
                                    </td>
                                  ) : (
                                    <td 
                                      onClick={() => isAdmin && handleOpenModal(undefined, undefined, day, slot)}
                                      className={`p-2 border-r border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 text-[10px] font-mono hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 transition-colors ${isAdmin ? 'cursor-pointer' : ''}`}
                                      title={isAdmin ? `Click to allot Period ${idx + 1} for ${day}` : ''}
                                    >
                                      {isAdmin ? <span className="text-slate-400 font-bold hover:text-indigo-600 flex items-center justify-center gap-0.5">+ Allot</span> : '—'}
                                    </td>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW MODE 2: REGISTERED SUBJECTS REGISTER */}
            {/* ========================================================= */}
            {viewMode === 'table' && (
              <div className="card overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl">
                <div className="p-5 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Table className="w-5 h-5 text-indigo-600" />
                      Registered Subjects & Weekly Load Progress
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Class: <strong className="text-indigo-600 dark:text-indigo-400">{currentClassObj?.name || 'Selected Class'}</strong> &bull; Managing weekly load ({TARGET_PERIODS_PER_WEEK} periods/week target)
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 rounded-full">
                    {classSubjectsMapped.length} Registered Subjects
                  </span>
                </div>

                {classSubjectsMapped.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 space-y-3">
                    <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
                    <p className="text-base font-extrabold text-slate-800 dark:text-slate-200">No Subjects Mapped to {currentClassObj?.name || 'this Class'}</p>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Go to the <strong>Teacher Assignment</strong> module to map subjects and assign teachers to this class first.
                    </p>
                    <Link
                      to="/academics/teacher-assignment"
                      className="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-soft"
                    >
                      Go to Teacher Assignment
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-xs text-left min-w-[700px]">
                      <thead>
                        <tr className="bg-indigo-600 text-white uppercase font-bold text-[10px] tracking-wider border-b border-indigo-700">
                          <th className="px-5 py-3.5">SL.No</th>
                          <th className="px-5 py-3.5">Course & Subject</th>
                          <th className="px-5 py-3.5">Course Code</th>
                          <th className="px-5 py-3.5">Assigned Teacher</th>
                          <th className="px-5 py-3.5">Weekly Load Progress</th>
                          <th className="px-5 py-3.5">Allotted Timetable Periods</th>
                          {isAdmin && <th className="px-5 py-3.5 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {classSubjectsMapped.map((r: any, idx: number) => {
                          const subjectObj = r.subject;
                          const assignedTeacher = (r.teacherAssignments && r.teacherAssignments[0]?.teacher) || (r.teachers && r.teachers[0]?.teacher);

                          // Find periods allotted to this specific subject in this class
                          const allottedSlots = activePeriods.filter((p: any) => 
                            p.classSubjectId === r.id || p.subjectId === subjectObj?.id || p.classSubject?.subjectId === subjectObj?.id
                          );

                          const count = allottedSlots.length;
                          const isTargetReached = count >= TARGET_PERIODS_PER_WEEK;
                          const loadPercentage = Math.min(Math.round((count / TARGET_PERIODS_PER_WEEK) * 100), 100);

                          return (
                            <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-5 py-4 font-mono font-bold text-slate-400">
                                {idx + 1}
                              </td>

                              <td className="px-5 py-4 font-extrabold text-slate-900 dark:text-white text-sm">
                                {subjectObj?.name}
                              </td>

                              <td className="px-5 py-4 font-mono font-semibold text-slate-500">
                                {subjectObj?.code}
                              </td>

                              <td className="px-5 py-4">
                                {assignedTeacher ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-6.5 h-6.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold flex items-center justify-center text-xs">
                                      {assignedTeacher.firstName[0]}
                                    </div>
                                    <div>
                                      <p className="font-bold text-xs text-slate-900 dark:text-white">
                                        {assignedTeacher.firstName} {assignedTeacher.lastName}
                                      </p>
                                      <p className="text-[10px] text-slate-400 font-medium">
                                        {assignedTeacher.department ? `${assignedTeacher.department} Dept` : 'Staff'}
                                      </p>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60">
                                    <AlertTriangle className="w-3 h-3 text-amber-500" /> Unassigned
                                  </span>
                                )}
                              </td>

                              {/* Weekly Load Progress Bar */}
                              <td className="px-5 py-4">
                                <div className="space-y-1 max-w-[140px]">
                                  <div className="flex items-center justify-between text-[11px] font-bold">
                                    <span className={isTargetReached ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : 'text-indigo-600 dark:text-indigo-400 font-extrabold'}>
                                      {count} / {TARGET_PERIODS_PER_WEEK}
                                    </span>
                                    {isTargetReached && (
                                      <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 px-1.5 rounded font-extrabold">Done</span>
                                    )}
                                  </div>
                                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full rounded-full transition-all ${isTargetReached ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                                      style={{ width: `${loadPercentage}%` }}
                                    />
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                {allottedSlots.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {allottedSlots.map((slot: any) => (
                                      <span key={slot.id} className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/40 rounded font-mono font-extrabold text-[10px] inline-flex items-center gap-1">
                                        <span>{slot.dayOfWeek?.slice(0, 3)}</span>
                                        <span className="opacity-75">{slot.startTime}-{slot.endTime}</span>
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic">No Periods Allotted Yet</span>
                                )}
                              </td>

                              {isAdmin && (
                                <td className="px-5 py-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenModal(subjectObj?.id, assignedTeacher?.id)}
                                    disabled={isTargetReached}
                                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors shadow-soft inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                                      isTargetReached
                                        ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                    }`}
                                  >
                                    {isTargetReached ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Plus className="w-3.5 h-3.5" />}
                                    {isTargetReached ? 'Full' : 'Allot Period'}
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SIDEBAR: WEEKLY SUBJECT LOAD REQUIREMENT PANEL (1 Col) */}
          <div className="lg:col-span-1 space-y-4">
            <div className="card p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Weekly Requirement
                </span>
                <span className="text-[11px] font-bold text-indigo-600">
                  Target: 6/wk
                </span>
              </div>

              {classSubjectsMapped.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No subjects mapped to this class yet.
                </div>
              ) : (
                <div className="space-y-3.5 pt-1">
                  {classSubjectsMapped.map((r: any) => {
                    const subName = r.subject?.name || 'Subject';
                    const allotted = activePeriods.filter((p: any) => 
                      p.classSubjectId === r.id || p.subjectId === r.subject?.id || p.classSubject?.subjectId === r.subject?.id
                    ).length;
                    const pct = Math.min(Math.round((allotted / TARGET_PERIODS_PER_WEEK) * 100), 100);
                    const isDone = allotted >= TARGET_PERIODS_PER_WEEK;

                    return (
                      <div key={r.id} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white truncate max-w-[120px]">
                            {subName}
                          </span>
                          <span className={`font-mono text-[11px] font-bold ${isDone ? 'text-emerald-600' : 'text-indigo-600'}`}>
                            {allotted} / {TARGET_PERIODS_PER_WEEK}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${isDone ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE TIMETABLE TEMPLATES MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsPrintModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Printer className="w-5 h-5 text-indigo-600" />
                Select Official Print Template
              </h3>
              <button onClick={() => setIsPrintModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPrintTemplate('class')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  printTemplate === 'class'
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 font-extrabold ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <Grid className="w-4 h-4 text-indigo-600" /> 1. Class Timetable
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-normal">
                  Prints official schedule for classrooms and notice boards.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPrintTemplate('teacher')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  printTemplate === 'teacher'
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 font-extrabold ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <User className="w-4 h-4 text-indigo-600" /> 2. Teacher Timetable
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-normal">
                  Prints teaching periods across all classes for faculty.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPrintTemplate('student')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  printTemplate === 'student'
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 font-extrabold ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <UserCheck className="w-4 h-4 text-indigo-600" /> 3. Student Timetable
                </div>
                <p className="text-[10px] text-slate-400 mt-1 font-normal">
                  Prints inherited schedule with student admission details.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPrintTemplate('blank')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  printTemplate === 'blank'
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 font-extrabold ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <FileText className="w-4 h-4 text-indigo-600" /> 4. Blank Template
                </div>
                <p className="text-[10px] text-slate-400 mt-1 font-normal">
                  Prints an empty grid for manual/temporary changes.
                </p>
              </button>
            </div>

            {/* Sub-selectors */}
            {printTemplate === 'teacher' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select Faculty / Teacher *</label>
                <select
                  className="input-field py-2 text-xs font-semibold"
                  value={selectedPrintTeacherId}
                  onChange={(e) => setSelectedPrintTeacherId(e.target.value)}
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t: any) => (
                    <option key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.department || 'Staff'})</option>
                  ))}
                </select>
              </div>
            )}

            {printTemplate === 'student' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select Student *</label>
                <select
                  className="input-field py-2 text-xs font-semibold"
                  value={selectedPrintStudentId}
                  onChange={(e) => setSelectedPrintStudentId(e.target.value)}
                >
                  <option value="">Select Student</option>
                  {studentsList.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.firstName} {s.lastName} (ADM: {s.admissionNumber || 'N/A'})</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecutePrint}
                className="px-5 py-2 text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-soft flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Now (1-Page A4 Landscape)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURE PERIOD TIMINGS MODAL (Admin Only) */}
      {isAdmin && isConfigureSlotsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsConfigureSlotsModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-xl w-full p-6 animate-slide-in space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                Configure Period Timings & Schedule
              </h3>
              <button onClick={() => setIsConfigureSlotsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize the start and end times for each period slot. Changes apply immediately across all class timetables.
            </p>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
              {editableTimeSlots.map((slot, idx) => (
                <div key={slot.id || idx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 grid grid-cols-12 gap-2 items-center text-xs">
                  <div className="col-span-3 font-bold text-slate-800 dark:text-slate-200">
                    Period {idx + 1}
                  </div>

                  <div className="col-span-4">
                    <label className="text-[10px] text-slate-400 font-bold block">Start Time</label>
                    <input
                      type="time"
                      className="input-field py-1 text-xs font-mono font-bold"
                      value={slot.startTime}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditableTimeSlots(prev => prev.map((s, i) => i === idx ? { ...s, startTime: val, label: `Slot ${i + 1} (${val} - ${s.endTime})` } : s));
                      }}
                    />
                  </div>

                  <div className="col-span-4">
                    <label className="text-[10px] text-slate-400 font-bold block">End Time</label>
                    <input
                      type="time"
                      className="input-field py-1 text-xs font-mono font-bold"
                      value={slot.endTime}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditableTimeSlots(prev => prev.map((s, i) => i === idx ? { ...s, endTime: val, label: `Slot ${i + 1} (${s.startTime} - ${val})` } : s));
                      }}
                    />
                  </div>

                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => setEditableTimeSlots(prev => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                      title="Remove Period Slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={handleResetDefaultSlots}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                Reset Defaults
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = editableTimeSlots.length + 1;
                    setEditableTimeSlots(prev => [
                      ...prev,
                      { id: `SLOT_${nextNum}`, label: `Slot ${nextNum}`, startTime: '16:30', endTime: '17:30' }
                    ]);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors"
                >
                  + Add Period Slot
                </button>

                <button
                  type="button"
                  onClick={handleSaveTimeSlots}
                  className="px-4 py-1.5 text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-soft transition-colors"
                >
                  Save Timings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SMART CLASH-FREE PERIOD ALLOTMENT MODAL */}
      {isAdmin && isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-slide-in space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-600" />
                Smart Period Allotment Engine
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createPeriodMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Target Class *</label>
                <select
                  required
                  className="input-field font-semibold text-xs"
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                >
                  <option value="">Select Class</option>
                  {classes.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Mapped Subject *</label>
                  <select
                    required
                    className="input-field font-bold text-xs text-indigo-600 dark:text-indigo-400"
                    value={form.subjectId}
                    onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                  >
                    <option value="">Select Subject</option>
                    {modalAvailableSubjects.map((s: any) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Assigned Teacher *</label>
                  <select
                    required
                    className="input-field font-semibold text-xs"
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map((t: any) => (
                      <option key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.department || 'Staff'})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Day of Week *</label>
                <select
                  className="input-field font-semibold text-xs"
                  value={form.dayOfWeek}
                  onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              {/* SMART PERIOD AVAILABILITY GRID & SELECTOR */}
              <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>Period Availability for {form.dayOfWeek}</span>
                  <span className="text-[10px] text-indigo-600 font-bold">Auto-checked for Class & Teacher Clashes</span>
                </label>

                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                  {slotAvailabilityStatus.map(({ slot, available, reason }, idx) => {
                    const isSelected = selectedSlotId === slot.id;

                    return (
                      <div
                        key={slot.id}
                        onClick={() => {
                          if (!available) {
                            toast.error(`Period locked: ${reason}`);
                            return;
                          }
                          setSelectedSlotId(slot.id);
                          setForm({ ...form, startTime: slot.startTime, endTime: slot.endTime });
                        }}
                        className={`p-2.5 rounded-xl border text-xs transition-all flex flex-col justify-between ${
                          !available
                            ? 'bg-red-50/70 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200 opacity-90 cursor-not-allowed'
                            : isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-600 text-indigo-900 dark:text-indigo-100 shadow-xs ring-1 ring-indigo-600 cursor-pointer'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-300 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className={!available ? 'text-red-700 dark:text-red-300' : isSelected ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : 'text-slate-800 dark:text-slate-200'}>
                            Period {idx + 1}
                          </span>
                          {!available ? (
                            <Lock className="w-3.5 h-3.5 text-red-600" />
                          ) : isSelected ? (
                            <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          ) : (
                            <span className="text-[10px] text-emerald-600 font-bold">Available</span>
                          )}
                        </div>

                        <div className="text-[10px] font-mono mt-1">
                          {!available ? (
                            <span className="text-red-700 dark:text-red-300 font-semibold block truncate" title={reason}>
                              🔴 {reason}
                            </span>
                          ) : (
                            <span className="text-slate-400">{slot.startTime} &darr; {slot.endTime}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Room / Venue</label>
                <input
                  type="text"
                  className="input-field py-1.5 text-xs font-medium"
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  placeholder="e.g. Room 101"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPeriodMutation.isPending}
                  className="px-5 py-2 text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors shadow-soft flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {createPeriodMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Allotment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdmin && (
        <ConfirmModal
          isOpen={!!periodToDelete}
          title="Remove Timetable Period"
          message="Are you sure you want to remove this period slot from the timetable?"
          confirmText="Remove Period"
          isDestructive={true}
          onConfirm={() => periodToDelete && deletePeriodMutation.mutate(periodToDelete)}
          onCancel={() => setPeriodToDelete(null)}
        />
      )}

      {/* ========================================================================= */}
      {/* OFFICIAL SCHOOL PRINT TEMPLATE (1-PAGE A4 LANDSCAPE INK-SAVING MONOCHROME FORMAT) */}
      {/* ========================================================================= */}
      <div id="printable-timetable-area" className="hidden">
        {/* School Header */}
        <div className="school-header">
          <h1 className="school-title">INSPIRE EDUCATIONAL ACADEMY</h1>
          <h2 className="document-subtitle">
            {printTemplate === 'class' ? 'OFFICIAL CLASS TIMETABLE' :
             printTemplate === 'teacher' ? 'FACULTY TEACHING TIMETABLE' :
             printTemplate === 'student' ? 'STUDENT ACADEMIC TIMETABLE' :
             'BLANK CLASS TIMETABLE TEMPLATE'}
          </h2>
        </div>

        {/* Metadata Bar */}
        <div className="meta-bar">
          <div><span className="font-extrabold text-slate-800">Academic Session:</span> {currentClassObj?.academicYear?.name || '2026-2027'}</div>
          <div className="text-right"><span className="font-extrabold text-slate-800">Effective Date:</span> 10 June 2026</div>

          {printTemplate === 'class' && (
            <>
              <div><span className="font-extrabold text-slate-800">Class & Section:</span> {currentClassObj?.name || 'Class 10 - A'}</div>
              <div className="text-right"><span className="font-extrabold text-slate-800">Class Teacher:</span> {currentClassObj?.teacher ? `${currentClassObj.teacher.firstName} ${currentClassObj.teacher.lastName}` : 'Unassigned'}</div>
            </>
          )}

          {printTemplate === 'teacher' && (
            <>
              <div><span className="font-extrabold text-slate-800">Teacher Name:</span> {selectedPrintTeacher ? `${selectedPrintTeacher.firstName} ${selectedPrintTeacher.lastName}` : 'Staff Member'}</div>
              <div className="text-right"><span className="font-extrabold text-slate-800">Faculty ID:</span> {selectedPrintTeacher?.employeeId || 'STAFF'} &bull; {selectedPrintTeacher?.department || 'General'} Dept</div>
            </>
          )}

          {printTemplate === 'student' && (
            <>
              <div><span className="font-extrabold text-slate-800">Student Name:</span> {selectedPrintStudent ? `${selectedPrintStudent.firstName} ${selectedPrintStudent.lastName}` : 'Student'}</div>
              <div className="text-right"><span className="font-extrabold text-slate-800">Admission No:</span> {selectedPrintStudent?.admissionNumber || 'ADM-2026-001'} &bull; Class: {currentClassObj?.name}</div>
            </>
          )}

          {printTemplate === 'blank' && (
            <>
              <div><span className="font-extrabold text-slate-800">Class & Section:</span> {currentClassObj?.name || 'Class 10 - A'}</div>
              <div className="text-right"><span className="font-extrabold text-slate-800">Generated Date:</span> {new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
            </>
          )}
        </div>

        {/* Timetable Table Grid */}
        <table>
          <thead>
            <tr>
              <th className="day-cell">Day / Period</th>
              {configuredTimeSlots.map((slot, idx) => (
                <React.Fragment key={slot.id}>
                  {idx === 3 && (
                    <th className="break-header">BREAK</th>
                  )}
                  <th>
                    <div>Period {idx + 1}</div>
                    <div style={{ fontSize: '8.5px', fontWeight: 500, marginTop: '1px' }}>{slot.startTime} - {slot.endTime}</div>
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day}>
                <td className="day-cell">{day.slice(0, 3)}</td>
                {configuredTimeSlots.map((slot, idx) => {
                  const periodItem = getPrintPeriodForDayAndSlot(day, slot);
                  return (
                    <React.Fragment key={slot.id}>
                      {idx === 3 && (
                        <td className="break-cell">
                          LUNCH
                        </td>
                      )}
                      <td className="slot-cell">
                        {printTemplate !== 'blank' && periodItem ? (
                          <div>
                            <div className="subject-title">{periodItem.subName}</div>
                            <div className="teacher-sub">{periodItem.teacherName}</div>
                            <div className="room-sub">{periodItem.roomNumber || 'Room 101'}</div>
                          </div>
                        ) : null}
                      </td>
                    </React.Fragment>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Signatures */}
        <div className="signatures-grid">
          <div>
            <div className="sig-line">________________________</div>
            <div>Class Teacher</div>
          </div>
          <div>
            <div className="sig-line">________________________</div>
            <div>Academic Coordinator</div>
          </div>
          <div>
            <div className="sig-line">________________________</div>
            <div>Principal</div>
          </div>
        </div>

        {/* Notes */}
        <div className="erp-notes">
          <span className="font-extrabold">ERP OFFICIAL NOTES: </span>
          <span>1. Students should report 10 minutes before Period 1. &bull; 2. Attendance is marked during the first 10 minutes of every period. &bull; 3. Official document generated from INSPIRE EDUCATIONAL ACADEMY ERP.</span>
        </div>
      </div>
    </div>
  );
};

export default TimetablePage;
