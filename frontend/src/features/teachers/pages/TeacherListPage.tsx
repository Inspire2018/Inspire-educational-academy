import React, { useState } from 'react';
import { useTeachers, useDeleteTeacher } from '../hooks/useTeachers';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { DataTable } from '../../../components/tables/DataTable';
import { format } from 'date-fns';
import { 
  Edit, Trash2, Plus, UserCheck, Users, Briefcase, Key, 
  ToggleLeft, ToggleRight, X, AlertTriangle, ShieldAlert, Loader2, User, Download, Filter, RotateCcw, Search, Printer 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToggleTeacherStatus, useResetTeacherPassword } from '../hooks/useTeachers';
import toast from 'react-hot-toast';
import { exportMasterReportToExcel } from '../../../utils/excelExport';
import { useAuth } from '../../../contexts/AuthContext';

export const TeacherListPage: React.FC = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'deleted' | 'all'>('active');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [teacherToDelete, setTeacherToDelete] = useState<string | null>(null);

  // Reset Confirmation & Credentials Display Modals
  const [resetConfirmTarget, setResetConfirmTarget] = useState<any | null>(null);
  const [customTempPassword, setCustomTempPassword] = useState('');
  const [credentialsModalData, setCredentialsModalData] = useState<any>(null);
  
  const { data: teachers, isLoading, error } = useTeachers({ 
    ...(searchTerm ? { search: searchTerm } : {}),
    statusFilter: statusFilter
  });

  const deleteTeacher = useDeleteTeacher();
  const toggleTeacherStatus = useToggleTeacherStatus();
  const resetTeacherPassword = useResetTeacherPassword();

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('active');
    setSelectedDepartment('');
    toast.success('Teacher filters reset to default view.');
  };

  const handleExecuteReset = async () => {
    if (!resetConfirmTarget) return;
    try {
      const res = await resetTeacherPassword.mutateAsync({
        id: resetConfirmTarget.id,
        customPassword: customTempPassword.trim() || undefined
      } as any);
      toast.success('Teacher credentials reset successfully');
      setCredentialsModalData({
        ...res.credentials,
        teacherName: resetConfirmTarget.name,
        employeeId: resetConfirmTarget.employeeId,
      });
      setResetConfirmTarget(null);
      setCustomTempPassword('');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to reset credentials');
    }
  };

  const handlePrintCredentials = (cred: any) => {
    const schoolName = document.title.replace(' | Campus Management', '') || 'Inspire Educational Academy';
    const printWindow = window.open('', '_blank', 'width=480,height=600');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>Teacher Credentials</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; margin: 0; padding: 24px; color: #1e293b; }
        .slip { border: 2px solid #6366f1; border-radius: 12px; padding: 28px 24px; max-width: 400px; margin: auto; }
        .header { text-align: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 18px; }
        .school { font-size: 18px; font-weight: 800; color: #4f46e5; }
        .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
        .badge { display: inline-block; background: #eef2ff; color: #4f46e5; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; margin-top: 8px; }
        .section-title { font-size: 11px; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        td { padding: 7px 4px; border-bottom: 1px solid #f1f5f9; }
        td:first-child { color: #64748b; font-weight: 500; width: 44%; }
        td:last-child { font-weight: 700; font-family: 'Courier New', monospace; color: #1e293b; }
        .password { color: #4f46e5; font-size: 15px; }
        .footer { margin-top: 20px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
        @media print { body { padding: 0; } }
      </style></head><body>
      <div class="slip">
        <div class="header">
          <div class="school">${schoolName}</div>
          <div class="subtitle">Teacher Account Credential Slip</div>
          <div class="badge">CONFIDENTIAL — Keep Secure</div>
        </div>
        <div class="section-title">Teacher Information</div>
        <table>
          <tr><td>Teacher Name</td><td>${cred.teacherName || '—'}</td></tr>
          <tr><td>Employee ID</td><td>${cred.employeeId || '—'}</td></tr>
        </table>
        <br/>
        <div class="section-title">Login Credentials</div>
        <table>
          <tr><td>Username</td><td>${cred.username}</td></tr>
          <tr><td>Password</td><td class="password">${cred.password}</td></tr>
        </table>
        <div class="footer">Please change your password on first login &bull; Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
      </div>
      <script>window.onload = function(){ window.print(); window.close(); }<\/script>
      </body></html>
    `);
    printWindow.document.close();
  };

  const handlePrintTeacherProfile = (row: any) => {
    const schoolName = document.title.replace(' | Campus Management', '') || 'Inspire Educational Academy';
    const printWindow = window.open('', '_blank', 'width=520,height=640');
    if (!printWindow) return;
    const statusLabel = row.deletedAt ? 'DELETED' : (!row.user?.isActive ? 'DEACTIVATED' : 'ACTIVE');
    const statusColor = row.deletedAt ? '#dc2626' : (!row.user?.isActive ? '#d97706' : '#16a34a');
    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>Teacher Profile — ${row.firstName} ${row.lastName}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; margin: 0; padding: 24px; color: #1e293b; }
        .slip { border: 2px solid #6366f1; border-radius: 12px; padding: 28px 24px; max-width: 440px; margin: auto; }
        .header { text-align: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 18px; }
        .school { font-size: 18px; font-weight: 800; color: #4f46e5; }
        .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
        .avatar { width: 56px; height: 56px; border-radius: 50%; background: #eef2ff; color: #4f46e5; font-size: 22px; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 12px auto 4px; border: 2px solid #c7d2fe; }
        .name { font-size: 17px; font-weight: 800; color: #1e293b; margin-top: 6px; }
        .emp-id { font-size: 11px; color: #64748b; font-family: monospace; margin-top: 2px; }
        .status-badge { display: inline-block; padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; color: ${statusColor}; background: ${statusColor}18; margin-top: 6px; }
        .section-title { font-size: 10px; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 0.06em; margin: 16px 0 8px; }
        table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        td { padding: 6px 4px; border-bottom: 1px solid #f1f5f9; }
        td:first-child { color: #64748b; font-weight: 500; width: 42%; }
        td:last-child { font-weight: 600; color: #1e293b; }
        .footer { margin-top: 18px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
        @media print { body { padding: 0; } }
      </style></head><body>
      <div class="slip">
        <div class="header">
          <div class="school">${schoolName}</div>
          <div class="subtitle">Teacher Profile Card</div>
          <div class="avatar">${row.firstName[0]}${row.lastName[0]}</div>
          <div class="name">${row.firstName} ${row.lastName}</div>
          <div class="emp-id">${row.employeeId}</div>
          <div class="status-badge">${statusLabel}</div>
        </div>
        <div class="section-title">Professional Details</div>
        <table>
          <tr><td>Department</td><td>${row.department || 'Unassigned'}</td></tr>
          <tr><td>Designation</td><td>${row.designation || 'Teacher'}</td></tr>
          <tr><td>Qualification</td><td>${row.qualification || '—'}</td></tr>
          <tr><td>Experience</td><td>${row.experience || '—'}</td></tr>
        </table>
        <div class="section-title">Contact</div>
        <table>
          <tr><td>Phone</td><td>${row.phone || '—'}</td></tr>
          <tr><td>Email</td><td>${row.email || '—'}</td></tr>
        </table>
        <div class="section-title">Account</div>
        <table>
          <tr><td>Username</td><td style="font-family:monospace">${row.user?.username || '—'}</td></tr>
        </table>
        <div class="footer">Printed: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} &bull; ${schoolName}</div>
      </div>
      <script>window.onload = function(){ window.print(); window.close(); }<\/script>
      </body></html>
    `);
    printWindow.document.close();
  };

  const allTeachersList = teachers || [];

  // Filter teachers by department if selected
  const filteredTeachers = allTeachersList.filter((t: any) => {
    if (!selectedDepartment) return true;
    return t.department === selectedDepartment;
  });

  const activeCount = filteredTeachers.filter((t: any) => !t.deletedAt && t.status === 'ACTIVE').length;
  const deptList = Array.from(new Set(allTeachersList.map((t: any) => t.department).filter(Boolean)));

  // Excel Export Handler for Teachers (Master Report Template)
  const handleExportTeachers = () => {
    if (filteredTeachers.length === 0) {
      toast.error('No teacher records available under current filters to export.');
      return;
    }

    const exportData = filteredTeachers.map((t: any) => ({
      'Employee ID': t.employeeId,
      'Teacher Name': `${t.firstName} ${t.lastName}`,
      'Username': t.user?.username || 'N/A',
      'Department': t.department || 'Unassigned',
      'Designation': t.designation || 'Teacher',
      'Phone': t.phone || 'N/A',
      'Status': t.deletedAt ? 'DELETED' : t.user?.isActive ? 'ACTIVE' : 'DEACTIVATED'
    }));

    const fileName = `Teacher_Master_Report_${new Date().getFullYear()}.xlsx`;

    exportMasterReportToExcel(
      exportData,
      {
        title: 'Teacher Master Report',
        statusFilter: statusFilter.toUpperCase(),
        generatedBy: user?.email || user?.username || 'Admin'
      },
      fileName
    );

    toast.success(`Exported ${exportData.length} filtered teacher records to Excel (${fileName})!`);
  };

  const columns = [
    {
      header: 'Employee ID',
      accessor: 'employeeId',
      className: 'font-mono font-bold text-slate-700 dark:text-slate-300',
    },
    {
      header: 'Teacher Name',
      accessor: (row: any) => (
        <div className={`flex items-center ${row.deletedAt ? 'opacity-50' : ''}`}>
          <div className="h-9 w-9 flex-shrink-0">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/40 dark:to-teal-900/40 flex items-center justify-center text-emerald-700 dark:text-emerald-300 font-bold text-xs">
              {row.firstName[0]}
            </div>
          </div>
          <div className="ml-3">
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              {!row.deletedAt ? (
                <Link
                  to={`/teachers/${row.id}`}
                  className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 hover:underline transition-colors"
                  title="View Teacher Profile"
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
      header: 'Department',
      accessor: (row: any) => row.department ? (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
          {row.department}
        </span>
      ) : (
        <span className="text-slate-400 text-xs italic">Unassigned</span>
      ),
    },
    {
      header: 'Phone',
      accessor: (row: any) => (
        <span className="font-mono text-xs text-slate-600 dark:text-slate-400">{row.phone || 'N/A'}</span>
      )
    },
    {
      header: 'Status',
      accessor: (row: any) => {
        if (row.deletedAt) {
          return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300">DELETED</span>;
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
          to={`/teachers/${row.id}`}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-extrabold text-xs rounded-xl transition-all shadow-sm"
        >
          <User className="w-3.5 h-3.5" /> View
        </Link>
      )
    },
    {
      header: 'Actions',
      accessor: (row: any) => (
        <div className="flex items-center gap-1.5">
          {!row.deletedAt ? (
            <>
              <button
                onClick={() => handlePrintTeacherProfile(row)}
                className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Print Teacher Profile"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setCustomTempPassword('');
                  setResetConfirmTarget({
                    id: row.id,
                    name: `${row.firstName} ${row.lastName}`,
                    employeeId: row.employeeId,
                    username: row.user?.username || 'N/A'
                  });
                }}
                className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Reset Credentials / Password"
              >
                <Key className="w-4 h-4" />
              </button>
              <button
                onClick={async () => {
                  try {
                    await toggleTeacherStatus.mutateAsync(row.id);
                    toast.success('Teacher status updated');
                  } catch (e: any) {
                    toast.error(e?.response?.data?.message || 'Failed to toggle status');
                  }
                }}
                className="p-1.5 text-slate-400 hover:text-amber-600 transition-colors rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20"
                title={row.user?.isActive ? "Deactivate Teacher Access" : "Activate Teacher Access"}
              >
                {row.user?.isActive ? <ToggleRight className="w-4 h-4 text-emerald-500" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
              </button>
              <Link to={`/teachers/${row.id}/edit`} className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Edit Teacher">
                <Edit className="w-4 h-4" />
              </Link>
              <button 
                className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20" title="Delete Teacher"
                onClick={() => setTeacherToDelete(row.id)}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          ) : (
            <span className="text-xs text-slate-400 italic">Archived</span>
          )}
        </div>
      ),
    }
  ];

  if (error) {
    return <div className="text-red-500 p-4 rounded-2xl bg-red-50 dark:bg-red-900/10 border border-red-100">Failed to load teachers.</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Teacher <span className="gradient-text">Management</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage teaching staff profiles, departments, and course allocations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Excel Export Button */}
          <button
            onClick={handleExportTeachers}
            className="flex items-center px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-sm transition-all shadow-soft gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>

          <Link 
            to="/teachers/new"
            className="flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors font-semibold text-sm shadow-soft"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Teacher
          </Link>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="card p-4 border border-slate-100 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-2xl space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
            <Filter className="w-4 h-4 text-emerald-600" />
            Filter Staff Records First
          </div>
          <button
            onClick={handleResetFilters}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Staff Status</label>
            <select
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              className="w-full input-field py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
            >
              <option value="active">Active Staff (Default)</option>
              <option value="deleted">Archived / Deleted</option>
              <option value="all">All Records</option>
            </select>
          </div>

          {/* Department Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Department</label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full input-field py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
            >
              <option value="">All Departments</option>
              {deptList.map((d: any) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Search Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search Name, Emp ID, Phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full input-field pl-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <UserCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Filtered Staff</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{filteredTeachers.length}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Active Profiles</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{activeCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-600">
            <Briefcase className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Departments</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{deptList.length}</p>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm p-4">
        <DataTable 
          data={filteredTeachers} 
          columns={columns} 
          isLoading={isLoading}
          onSearch={setSearchTerm}
        />
      </div>

      <ConfirmModal
        isOpen={!!teacherToDelete}
        title="Delete Teacher"
        message="Are you sure you want to delete this teacher? This will archive their profile. It can be restored later."
        confirmText="Delete Teacher"
        isDestructive={true}
        onConfirm={() => {
          if (teacherToDelete) {
            deleteTeacher.mutate(teacherToDelete, {
              onSuccess: () => {
                toast.success('Teacher deleted successfully');
                setTeacherToDelete(null);
              },
              onError: (err: any) => {
                toast.error(err?.response?.data?.message || 'Failed to delete teacher');
                setTeacherToDelete(null);
              }
            });
          }
        }}
        onCancel={() => setTeacherToDelete(null)}
      />

      {/* Explicit Password Reset Confirmation Modal */}
      {resetConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setResetConfirmTarget(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                Reset Teacher Credentials
              </h3>
              <button onClick={() => setResetConfirmTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-700/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-600 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Target Teacher:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{resetConfirmTarget.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Username / Login ID:</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{resetConfirmTarget.username || resetConfirmTarget.employeeId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Employee ID:</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{resetConfirmTarget.employeeId}</span>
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
                disabled={resetTeacherPassword.isPending}
                className="px-5 py-2 text-xs font-extrabold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-colors shadow-soft flex items-center"
              >
                {resetTeacherPassword.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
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
              <p className="text-xs text-slate-500 mb-4">Save and hand over this slip to the teacher securely.</p>

              {credentialsModalData.teacherName && (
                <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl px-4 py-2 text-left mb-3">
                  <p className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">{credentialsModalData.teacherName}</p>
                  <p className="text-[11px] text-indigo-500 font-mono">{credentialsModalData.employeeId}</p>
                </div>
              )}

              <div className="space-y-4 text-left my-4">
                <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 text-xs">
                  <p className="font-bold text-indigo-600 uppercase mb-2">Teacher Login Credentials</p>
                  <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-600 pb-1.5 mb-1.5">
                    <span className="text-slate-500">Username</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white">{credentialsModalData.username}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Password</span>
                    <span className="font-mono font-extrabold text-indigo-600 text-sm">{credentialsModalData.password}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handlePrintCredentials(credentialsModalData)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Print Slip
                </button>
                <button
                  onClick={() => setCredentialsModalData(null)}
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-700 transition-colors shadow-soft"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherListPage;
