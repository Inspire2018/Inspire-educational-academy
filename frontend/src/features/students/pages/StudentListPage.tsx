import React, { useState } from 'react';
import { useStudents, useDeleteStudent } from '../hooks/useStudents';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { DataTable } from '../../../components/tables/DataTable';
import { Link } from 'react-router-dom';
import { 
  Plus, Edit, Trash2, Users, UserCheck, BookOpenCheck, Key, 
  ToggleLeft, ToggleRight, X, AlertTriangle, ShieldAlert, Check, 
  Loader2, User, Download, GraduationCap, Filter, Printer, RotateCcw, Search 
} from 'lucide-react';
import { format } from 'date-fns';
import { useToggleStudentStatus, useResetStudentPassword } from '../hooks/useStudents';
import toast from 'react-hot-toast';
import { useAuth } from '../../../contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { exportMasterReportToExcel } from '../../../utils/excelExport';

export const StudentListPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [recordsPerPage, setRecordsPerPage] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);

  // Reset Confirmation & Credentials Display Modals
  const [resetConfirmTarget, setResetConfirmTarget] = useState<any | null>(null);
  const [resetAccountTarget, setResetAccountTarget] = useState<'student' | 'parent'>('student');
  const [customTempPassword, setCustomTempPassword] = useState('');
  const [credentialsModalData, setCredentialsModalData] = useState<any>(null);

  // Promotion Modal State
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [targetAcademicYearId, setTargetAcademicYearId] = useState('');
  const [targetClassId, setTargetClassId] = useState('');
  const [promotionActions, setPromotionActions] = useState<Record<string, any>>({});
  const [isPromoting, setIsPromoting] = useState(false);

  const isTeacher = user?.role === 'TEACHER';
  const teacherId = (user as any)?.teacherProfile?.id;

  // Fetch Academic Years & Classes for Filter Dropdowns
  const { data: academicYears = [] } = useQuery({
    queryKey: ['academic-years-filter'],
    queryFn: async () => {
      const { data } = await apiClient.get('/calendar/academic-years');
      return data.data || [];
    }
  });

  const { data: rawClasses = [] } = useQuery({
    queryKey: ['classes-filter'],
    queryFn: async () => {
      const { data } = await apiClient.get('/classes');
      return data.data || [];
    }
  });

  // Fetch Teacher Roster & Timetable for teacher class resolution
  const { data: fullRosterData = [] } = useQuery({
    queryKey: ['teacher-roster-students'],
    queryFn: async () => {
      const res = await apiClient.get('/subjects/roster');
      const d = res.data?.data ?? res.data;
      return Array.isArray(d) ? d : [];
    },
    enabled: isTeacher && !!teacherId
  });
  const fullRoster = Array.isArray(fullRosterData) ? fullRosterData : [];

  const { data: teacherPeriodsData = [] } = useQuery({
    queryKey: ['timetable-teacher-students', teacherId],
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
    ? rawClasses.filter((c: any) => teacherAssignedClassIds.includes(c.id))
    : rawClasses;

  // Fetch Students with backend filters & pagination
  const { data: responseData, isLoading, error } = useStudents({
    page,
    limit: recordsPerPage,
    ...(searchTerm ? { search: searchTerm } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(selectedAcademicYearId ? { academicYearId: selectedAcademicYearId } : {}),
    ...(selectedClassId ? { classId: selectedClassId } : {})
  });

  // Filter students list to ONLY those enrolled in teacher's assigned classes
  const studentsList = React.useMemo(() => {
    const rawList = Array.isArray(responseData)
      ? responseData
      : (responseData?.data || []);

    if (!isTeacher) return rawList;

    return rawList.filter((s: any) => {
      const studentClassIds: string[] = [];
      if (s.enrollments && Array.isArray(s.enrollments)) {
        s.enrollments.forEach((e: any) => {
          if (e.classId) studentClassIds.push(e.classId);
        });
      }
      if (s.classId) studentClassIds.push(s.classId);

      return studentClassIds.some((cid: string) => teacherAssignedClassIds.includes(cid));
    });
  }, [responseData, isTeacher, teacherAssignedClassIds]);

  const pagination = responseData?.pagination || {
    total: studentsList.length,
    page: page,
    limit: recordsPerPage,
    totalPages: 1
  };

  const deleteStudent = useDeleteStudent();
  const toggleStudentStatus = useToggleStudentStatus();
  const resetStudentPassword = useResetStudentPassword();

  // Reset Filters Handler
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('active');
    setSelectedAcademicYearId('');
    setSelectedClassId('');
    setRecordsPerPage(10);
    setPage(1);
    toast.success('Filters reset to default view.');
  };

  const handleExecuteReset = async () => {
    if (!resetConfirmTarget) return;
    try {
      const res = await resetStudentPassword.mutateAsync({
        id: resetConfirmTarget.id,
        target: resetAccountTarget,
        customPassword: customTempPassword.trim() || undefined
      } as any);
      toast.success(`${resetAccountTarget === 'student' ? 'Student' : 'Parent'} credentials reset successfully`);
      setCredentialsModalData(res.credentials);
      setResetConfirmTarget(null);
      setCustomTempPassword('');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to reset credentials');
    }
  };

  // Export Filtered Student Records using School Master Report Template
  const handleExportStudents = () => {
    if (studentsList.length === 0) {
      toast.error('No student records available under current filters to export.');
      return;
    }

    const selectedAYObj = academicYears.find((ay: any) => ay.id === selectedAcademicYearId);
    const selectedClassObj = classes.find((c: any) => c.id === selectedClassId);

    const exportData = studentsList.map((s: any) => ({
      'Admission No': s.admissionNumber,
      'Student Name': `${s.firstName} ${s.lastName}`,
      'Username': s.user?.username || 'N/A',
      'Class': s.enrollments?.[0]?.class?.name || 'Unassigned',
      'Gender': s.gender,
      'Parent Name': s.parent?.fatherName || s.fatherName || 'N/A',
      'Parent Phone': s.parent?.phonePrimary || s.parentPhone || 'N/A',
      'Status': s.status === 'GRADUATED' ? 'Passed Out' : s.status === 'LEFT' ? 'Dropped Out' : s.status
    }));

    const ayPart = selectedAYObj?.name?.replace(/[^a-zA-Z0-9-]/g, '') || 'All_Years';
    const classPart = selectedClassObj?.name?.replace(/[^a-zA-Z0-9-]/g, '') || 'All_Classes';
    const fileName = `Student_Master_Report_${ayPart}_${classPart}.xlsx`;

    exportMasterReportToExcel(
      exportData,
      {
        title: 'Student Master Report',
        academicYear: selectedAYObj?.name || 'All',
        className: selectedClassObj?.name || 'All',
        statusFilter: statusFilter.toUpperCase(),
        generatedBy: user?.email || user?.username || 'Admin'
      },
      fileName
    );

    toast.success(`Exported ${exportData.length} filtered student records to Excel (${fileName})!`);
  };

  // Year-End Promotion Submit with Safety Guard
  const handleExecutePromotion = async () => {
    if (!targetAcademicYearId) {
      toast.error('Please select the Target Academic Year for promotion.');
      return;
    }

    // Promotion Safety Guard: Check if target academic year matches current source year
    if (selectedAcademicYearId && targetAcademicYearId === selectedAcademicYearId) {
      toast.error('Promotion already completed for this academic year. Target academic year must be a new session.');
      return;
    }

    const promotions = Object.entries(promotionActions).map(([studentId, config]: any) => ({
      studentId,
      action: config.action || 'PROMOTE',
      targetClassId: config.targetClassId || targetClassId
    }));

    if (promotions.length === 0) {
      toast.error('No students selected for promotion.');
      return;
    }

    try {
      setIsPromoting(true);
      await apiClient.post('/students/promote', {
        targetAcademicYearId,
        promotions
      });
      toast.success(`Successfully executed promotion for ${promotions.length} students!`);
      setShowPromotionModal(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to execute promotion.');
    } finally {
      setIsPromoting(false);
    }
  };

  const activeCount = studentsList.filter((s: any) => !s.deletedAt && s.status === 'ACTIVE').length;
  const enrolledCount = studentsList.filter((s: any) => s.enrollments && s.enrollments.length > 0).length;

  const baseColumns = [
    {
      header: 'Admission No',
      accessor: 'admissionNumber',
      className: 'font-mono font-bold text-slate-700 dark:text-slate-300',
    },
    {
      header: 'Student Name',
      accessor: (row: any) => (
        <div className={`flex items-center ${row.deletedAt ? 'opacity-50' : ''}`}>
          <div className="h-9 w-9 flex-shrink-0">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/40 dark:to-purple-900/40 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-xs">
              {row.firstName[0]}
            </div>
          </div>
          <div className="ml-3">
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              {!row.deletedAt ? (
                <Link
                  to={`/students/${row.id}`}
                  className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 hover:underline transition-colors"
                  title="View Student Profile"
                >
                  {row.firstName} {row.lastName}
                </Link>
              ) : (
                <span className="line-through text-slate-400">
                  {row.firstName} {row.lastName}
                </span>
              )}
              {row.deletedAt && (
                <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-red-100 text-red-700 dark:bg-red-900/30 rounded">DELETED</span>
              )}
            </div>
            <div className="text-slate-400 text-[11px] font-mono">{row.user?.username || 'No username'}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Class',
      accessor: (row: any) => {
        const enrollment = row.enrollments?.[0];
        if (!enrollment) return <span className="text-slate-400 text-xs italic">Unassigned</span>;
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
            {enrollment.class?.name || 'Assigned'}
          </span>
        );
      },
    },
    {
      header: 'Parent',
      accessor: (row: any) => row.parent?.fatherName || row.fatherName || 'N/A',
    },
    {
      header: 'Phone',
      accessor: (row: any) => (
        <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
          {row.parent?.phonePrimary || row.parentPhone || 'N/A'}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: (row: any) => {
        if (row.deletedAt) {
          return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300">DELETED</span>;
        }
        if (row.status === 'GRADUATED') {
          return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">PASSED OUT</span>;
        }
        if (row.status === 'TRANSFERRED') {
          return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">TRANSFERRED</span>;
        }
        if (row.status === 'LEFT') {
          return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300">DROPPED OUT</span>;
        }
        if (!row.user?.isActive) {
          return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">DEACTIVATED</span>;
        }
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">ACTIVE</span>;
      },
    },
    {
      header: 'Profile',
      accessor: (row: any) => (
        <Link
          to={`/students/${row.id}`}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-extrabold text-xs rounded-xl transition-all shadow-sm"
        >
          <User className="w-3.5 h-3.5" /> View
        </Link>
      )
    }
  ];

  const actionColumn = {
    header: 'Actions',
    accessor: (row: any) => (
      <div className="flex items-center gap-1.5">
        {!row.deletedAt ? (
          <>
            <button
              onClick={() => window.print()}
              className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Print Profile"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setCustomTempPassword('');
                setResetAccountTarget('student');
                setResetConfirmTarget({
                  id: row.id,
                  name: `${row.firstName} ${row.lastName}`,
                  admissionNumber: row.admissionNumber,
                  username: row.user?.username || 'N/A',
                  parentUsername: row.parent?.user?.username || 'N/A'
                });
              }}
              className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Reset Student or Parent Credentials"
            >
              <Key className="w-4 h-4" />
            </button>
            <button
              onClick={async () => {
                try {
                  await toggleStudentStatus.mutateAsync(row.id);
                  toast.success('Student status updated');
                } catch (e: any) {
                  toast.error(e?.response?.data?.message || 'Failed to toggle status');
                }
              }}
              className="p-1.5 text-slate-400 hover:text-amber-600 transition-colors rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20"
              title={row.user?.isActive ? "Deactivate Student Access" : "Activate Student Access"}
            >
              {row.user?.isActive ? <ToggleRight className="w-4 h-4 text-emerald-500" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
            </button>
            <Link to={`/students/${row.id}/edit`} className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Edit Student">
              <Edit className="w-4 h-4" />
            </Link>
            <button 
              className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20" title="Delete Student"
              onClick={() => setStudentToDelete(row.id)}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        ) : (
          <span className="text-xs text-slate-400 italic">Archived</span>
        )}
      </div>
    ),
  };

  const columns = isAdmin ? [...baseColumns, actionColumn] : baseColumns;

  if (error) {
    return <div className="text-red-500 p-4 rounded-2xl bg-red-50 dark:bg-red-900/10 border border-red-100">Failed to load students.</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Student <span className="gradient-text">Management</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin ? 'Manage student admissions, permanent profiles, promotions, and academic records.' : 'View student directory and class enrollments.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Excel Export Button */}
          <button
            onClick={handleExportStudents}
            className="flex items-center px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-sm transition-all shadow-soft gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>

          {isAdmin && (
            <button
              onClick={() => setShowPromotionModal(true)}
              className="flex items-center px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold text-sm transition-all shadow-soft gap-2 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              Promote Students
            </button>
          )}

          {isAdmin && (
            <Link 
              to="/students/new"
              className="flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors font-semibold text-sm shadow-soft"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Student
            </Link>
          )}
        </div>
      </div>

      {/* Filter-First Toolbar */}
      <div className="card p-4 border border-slate-100 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-2xl space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
            <Filter className="w-4 h-4 text-indigo-600" />
            Filter Records First
          </div>
          <button
            onClick={handleResetFilters}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Academic Year Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Academic Year</label>
            <select
              value={selectedAcademicYearId}
              onChange={(e) => { setSelectedAcademicYearId(e.target.value); setPage(1); }}
              className="w-full input-field py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((ay: any) => (
                <option key={ay.id} value={ay.id}>{ay.name} {ay.isActive ? '(Active)' : ''}</option>
              ))}
            </select>
          </div>

          {/* Class Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Class</label>
            <select
              value={selectedClassId}
              onChange={(e) => { setSelectedClassId(e.target.value); setPage(1); }}
              className="w-full input-field py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
            >
              <option value="">All Classes</option>
              {classes.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="w-full input-field py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
            >
              <option value="active">Active</option>
              <option value="graduated">Passed Out</option>
              <option value="transferred">Transferred</option>
              <option value="left">Dropped Out</option>
              <option value="discontinued">Discontinued</option>
              <option value="all">All Records</option>
            </select>
          </div>

          {/* Search Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Name, Adm No, Phone..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                className="w-full input-field pl-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Records per Page */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Records Per Page</label>
            <select
              value={recordsPerPage}
              onChange={(e) => { setRecordsPerPage(Number(e.target.value)); setPage(1); }}
              className="w-full input-field py-1.5 text-xs bg-slate-50 dark:bg-slate-800 font-bold"
            >
              <option value={10}>10 per page</option>
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Filtered Records</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{pagination.total}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <UserCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Students</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{activeCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4 col-span-2 sm:col-span-1">
          <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600">
            <BookOpenCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Enrolled in Class</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{enrolledCount}</p>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm p-4">
        <DataTable 
          data={studentsList} 
          columns={columns} 
          isLoading={isLoading}
          onSearch={(val) => { setSearchTerm(val); setPage(1); }}
          pagination={pagination}
          onPageChange={setPage}
        />
      </div>

      {/* Year-End Promotion Modal */}
      {showPromotionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowPromotionModal(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full p-6 animate-slide-in space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-6 h-6 text-purple-600" />
                Year-End Promotion Workflow
              </h3>
              <button onClick={() => setShowPromotionModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Target Academic Year *</label>
                <select
                  value={targetAcademicYearId}
                  onChange={(e) => setTargetAcademicYearId(e.target.value)}
                  className="input-field font-bold"
                >
                  <option value="">-- Select Target Year --</option>
                  {academicYears.map((ay: any) => (
                    <option key={ay.id} value={ay.id}>{ay.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Default Target Class *</label>
                <select
                  value={targetClassId}
                  onChange={(e) => setTargetClassId(e.target.value)}
                  className="input-field font-bold"
                >
                  <option value="">-- Select Target Class --</option>
                  {classes.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Students Promotion Grid */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden text-xs">
              <div className="bg-slate-100 dark:bg-slate-700/60 p-3 font-bold text-slate-700 dark:text-slate-300 flex justify-between">
                <span>Loaded Students ({studentsList.length})</span>
                <span>Select Action per Student</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-60 overflow-y-auto">
                {studentsList.map((s: any) => {
                  const currentAction = promotionActions[s.id]?.action || 'PROMOTE';
                  return (
                    <div key={s.id} className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-800">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{s.firstName} {s.lastName}</p>
                        <p className="text-[11px] font-mono text-slate-400">Adm: {s.admissionNumber} | Class: {s.enrollments?.[0]?.class?.name || 'N/A'}</p>
                      </div>
                      <select
                        value={currentAction}
                        onChange={(e) => {
                          setPromotionActions({
                            ...promotionActions,
                            [s.id]: { action: e.target.value, targetClassId }
                          });
                        }}
                        className="input-field py-1 text-xs font-bold w-44"
                      >
                        <option value="PROMOTE">✓ Promote (Next Class)</option>
                        <option value="REPEAT">↻ Repeat (Same Class)</option>
                        <option value="PASSED_OUT">🎓 Passed Out (Graduate)</option>
                        <option value="TRANSFERRED">✈ Transferred</option>
                        <option value="DROPPED_OUT">✕ Dropped Out</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setShowPromotionModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecutePromotion}
                disabled={isPromoting}
                className="px-5 py-2 text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors shadow-soft flex items-center gap-2"
              >
                {isPromoting && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm & Execute Promotion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      <ConfirmModal
        isOpen={!!studentToDelete}
        title="Delete Student"
        message="Are you sure you want to delete this student? This action can be undone later by an administrator."
        confirmText="Delete Student"
        isDestructive={true}
        onConfirm={() => {
          if (studentToDelete) {
            deleteStudent.mutate(studentToDelete, {
              onSuccess: () => {
                toast.success('Student deleted successfully');
                setStudentToDelete(null);
              },
              onError: (err: any) => {
                toast.error(err?.response?.data?.message || 'Failed to delete student');
                setStudentToDelete(null);
              }
            });
          }
        }}
        onCancel={() => setStudentToDelete(null)}
      />

      {/* Reset Password Modal */}
      {resetConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setResetConfirmTarget(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                Reset Account Credentials
              </h3>
              <button onClick={() => setResetConfirmTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center bg-slate-100 dark:bg-slate-700/60 p-1 rounded-xl border border-slate-200/80 dark:border-slate-600">
              <button
                type="button"
                onClick={() => setResetAccountTarget('student')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  resetAccountTarget === 'student'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Student Account
              </button>
              <button
                type="button"
                onClick={() => setResetAccountTarget('parent')}
                disabled={!resetConfirmTarget.parentUsername || resetConfirmTarget.parentUsername === 'N/A'}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  resetAccountTarget === 'parent'
                    ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <Users className="w-3.5 h-3.5" />
                Parent Account
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-700/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-600 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Target Student:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{resetConfirmTarget.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Selected Account:</span>
                <span className="font-extrabold uppercase text-indigo-600 dark:text-indigo-400">{resetAccountTarget} Account</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Username / Login ID:</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {resetAccountTarget === 'student' ? resetConfirmTarget.username : resetConfirmTarget.parentUsername}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Admission No:</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{resetConfirmTarget.admissionNumber}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Set Custom Temporary Password (Optional)
              </label>
              <input
                type="text"
                value={customTempPassword}
                onChange={(e) => setCustomTempPassword(e.target.value)}
                placeholder="Leave blank to auto-generate password"
                className="input-field font-mono text-sm w-full"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setResetConfirmTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteReset}
                disabled={resetStudentPassword.isPending}
                className="px-5 py-2 text-xs font-extrabold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-soft flex items-center"
              >
                {resetStudentPassword.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
                Confirm & Reset Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Credentials Output Modal */}
      {credentialsModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setCredentialsModalData(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in">
            <button onClick={() => setCredentialsModalData(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center py-2">
              <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Key className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">New Credentials Generated</h3>
              <div className="space-y-3 text-left my-4">
                {credentialsModalData.student && (
                  <div className="bg-slate-50 dark:bg-slate-700/50 p-3 rounded-xl text-xs">
                    <p className="font-bold text-indigo-600 mb-1">Student Account</p>
                    <p>Username: <strong className="font-mono">{credentialsModalData.student.username}</strong></p>
                    <p>Password: <strong className="font-mono text-indigo-600">{credentialsModalData.student.password}</strong></p>
                  </div>
                )}
                {credentialsModalData.parent && (
                  <div className="bg-slate-50 dark:bg-slate-700/50 p-3 rounded-xl text-xs">
                    <p className="font-bold text-purple-600 mb-1">Parent Account</p>
                    <p>Username: <strong className="font-mono">{credentialsModalData.parent.username}</strong></p>
                    <p>Password: <strong className="font-mono text-purple-600">{credentialsModalData.parent.password}</strong></p>
                  </div>
                )}
              </div>
              <button
                onClick={() => setCredentialsModalData(null)}
                className="w-full py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentListPage;
