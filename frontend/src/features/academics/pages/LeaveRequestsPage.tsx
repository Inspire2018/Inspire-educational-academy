import React, { useState } from 'react';
import { useLeaveRequests, useSubmitLeave, useUpdateLeaveStatus } from '../hooks/useAcademics';
import { useAuth } from '../../../contexts/AuthContext';
import { ClipboardList, Plus, Clock, CheckCircle2, XCircle, FileText, Loader2, X, Calendar, UserCheck, GraduationCap } from 'lucide-react';
import toast from 'react-hot-toast';

export const LeaveRequestsPage = () => {
  const { user } = useAuth();
  const { data: leaveData, isLoading } = useLeaveRequests();
  const submitLeaveMutation = useSubmitLeave();
  const updateStatusMutation = useUpdateLeaveStatus();

  const [filterRole, setFilterRole] = useState<'ALL' | 'TEACHER' | 'STUDENT'>('ALL');
  const [newLeave, setNewLeave] = useState({ 
    requesterType: user?.role === 'TEACHER' ? 'TEACHER' : 'STUDENT', 
    startDate: '', 
    endDate: '', 
    type: 'SICK', 
    reason: '' 
  });
  const [showModal, setShowModal] = useState(false);

  // Safely parse leave list whether array or wrapped response object
  const leaves = Array.isArray(leaveData) ? leaveData : (leaveData?.data || []);

  const filteredLeaves = leaves.filter((leave: any) => {
    if (filterRole === 'TEACHER') return leave.requesterType === 'TEACHER';
    if (filterRole === 'STUDENT') return leave.requesterType === 'STUDENT';
    return true;
  });

  const getApplicantName = (leave: any) => {
    const reqUser = leave.requesterUser;
    if (reqUser?.studentProfile?.firstName) {
      return `${reqUser.studentProfile.firstName} ${reqUser.studentProfile.lastName}`;
    }
    if (reqUser?.teacherProfile?.firstName) {
      return `${reqUser.teacherProfile.firstName} ${reqUser.teacherProfile.lastName}`;
    }
    return reqUser?.username || reqUser?.email || 'User';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitLeaveMutation.mutateAsync(newLeave);
      toast.success('Leave request submitted successfully');
      setShowModal(false);
      setNewLeave({ 
        requesterType: user?.role === 'TEACHER' ? 'TEACHER' : 'STUDENT', 
        startDate: '', 
        endDate: '', 
        type: 'SICK', 
        reason: '' 
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit leave request');
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status });
      toast.success(`Leave application ${status.toLowerCase()} successfully`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update leave status');
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isParent = user?.role === 'PARENT';

  const pendingCount = leaves.filter((l: any) => l.status === 'PENDING').length;
  const approvedCount = leaves.filter((l: any) => l.status === 'APPROVED').length;
  const rejectedCount = leaves.filter((l: any) => l.status === 'REJECTED').length;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Leave <span className="gradient-text">{isAdmin ? 'Approvals & Management' : 'Requests'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin 
              ? 'Review and approve leave applications submitted by teaching staff and students.' 
              : isParent
              ? 'Inspect leave applications submitted by your son / daughter and track approval statuses.'
              : 'Submit leave applications and track approval statuses.'}
          </p>
        </div>

        {/* Hide Request Leave button for Admins and Parents */}
        {!isAdmin && !isParent && (
          <button 
            onClick={() => setShowModal(true)}
            className="flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark font-medium text-sm transition-colors shadow-soft"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <Plus className="w-4 h-4 mr-2" /> Request Leave
          </button>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-4 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{leaves.length}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{pendingCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Approved</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{approvedCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-900/20 text-red-600">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Rejected</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{rejectedCount}</p>
          </div>
        </div>
      </div>

      {/* Role Filter Tabs (Admin view) */}
      {isAdmin && (
        <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-2">
          <button
            onClick={() => setFilterRole('ALL')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
              filterRole === 'ALL'
                ? 'bg-indigo-600 text-white shadow-soft'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" /> All ({leaves.length})
          </button>
          <button
            onClick={() => setFilterRole('TEACHER')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
              filterRole === 'TEACHER'
                ? 'bg-indigo-600 text-white shadow-soft'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" /> Teacher ({leaves.filter((l: any) => l.requesterType === 'TEACHER').length})
          </button>
          <button
            onClick={() => setFilterRole('STUDENT')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
              filterRole === 'STUDENT'
                ? 'bg-indigo-600 text-white shadow-soft'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" /> Student ({leaves.filter((l: any) => l.requesterType === 'STUDENT').length})
          </button>
        </div>
      )}

      {/* Main Section */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            {isAdmin ? 'Submitted Leave Applications' : isParent ? 'My Child\'s Leave Applications' : 'My Leave Applications'}
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">
            {filteredLeaves.length} Total
          </span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium">No leave applications found.</p>
          </div>
        ) : (
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden p-3 space-y-3">
              {filteredLeaves.map((leave: any) => (
                <div key={leave.id} className="mobile-card-box space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {getApplicantName(leave)}
                      </p>
                      <span className={`inline-block mt-0.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        leave.requesterType === 'TEACHER' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {leave.requesterType}
                      </span>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      leave.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                      leave.status === 'REJECTED' ? 'bg-red-50 text-red-700' :
                      'bg-amber-50 text-amber-700'
                    }`}>
                      {leave.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p><span className="font-semibold text-slate-800 dark:text-slate-200">Type:</span> {leave.type}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      📅 {new Date(leave.startDate).toLocaleDateString()} – {new Date(leave.endDate).toLocaleDateString()}
                    </p>
                    <p className="text-slate-500 italic mt-1">{leave.reason}</p>
                  </div>

                  {isAdmin && leave.status === 'PENDING' && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex justify-end gap-2">
                      <button 
                        onClick={() => handleUpdateStatus(leave.id, 'APPROVED')} 
                        className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button 
                        onClick={() => handleUpdateStatus(leave.id, 'REJECTED')} 
                        className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5">Applicant</th>
                    <th className="px-6 py-3.5">Type & Duration</th>
                    <th className="px-6 py-3.5">Reason</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Approval Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLeaves.map((leave: any) => (
                    <tr key={leave.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {getApplicantName(leave)}
                        </div>
                        <span className={`inline-block mt-0.5 text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded ${
                          leave.requesterType === 'TEACHER' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        }`}>
                          {leave.requesterType}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{leave.type}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {new Date(leave.startDate).toLocaleDateString()} – {new Date(leave.endDate).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <p className="text-slate-600 dark:text-slate-300 text-xs line-clamp-2 max-w-xs leading-relaxed">
                          {leave.reason}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          leave.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                          leave.status === 'REJECTED' ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                          'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                        }`}>
                          {leave.status}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        {isAdmin && leave.status === 'PENDING' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => handleUpdateStatus(leave.id, 'APPROVED')} 
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button 
                              onClick={() => handleUpdateStatus(leave.id, 'REJECTED')} 
                              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            {leave.status === 'PENDING' ? 'Pending Approval' : `Marked ${leave.status}`}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal for Teachers & Students (Hidden for Parents) */}
      {showModal && !isAdmin && !isParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-indigo-600" />
                Request Leave
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Start Date *</label>
                  <input type="date" required value={newLeave.startDate} onChange={e => setNewLeave({...newLeave, startDate: e.target.value})} className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">End Date *</label>
                  <input type="date" required value={newLeave.endDate} onChange={e => setNewLeave({...newLeave, endDate: e.target.value})} className="input-field" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Leave Type *</label>
                <select value={newLeave.type} onChange={e => setNewLeave({...newLeave, type: e.target.value})} className="input-field">
                  <option value="SICK">Sick Leave</option>
                  <option value="CASUAL">Casual Leave</option>
                  <option value="EMERGENCY">Emergency Leave</option>
                  <option value="ON_DUTY">On Duty</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
                <textarea required rows={3} placeholder="Provide details..." value={newLeave.reason} onChange={e => setNewLeave({...newLeave, reason: e.target.value})} className="input-field"></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-lg transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitLeaveMutation.isPending} className="px-5 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors shadow-soft flex items-center" style={{ backgroundColor: 'var(--primary)' }}>
                  {submitLeaveMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveRequestsPage;
