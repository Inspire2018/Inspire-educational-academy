import React, { useState } from 'react';
import { useAdmins, useCreateAdmin, useToggleAdminStatus, useResetAdminPassword, useDeleteAdmin } from '../hooks/useAdmin';
import { useAuth } from '../../../contexts/AuthContext';
import { Shield, Plus, Key, ToggleLeft, ToggleRight, Trash2, Check, X, AlertTriangle, Loader2, ShieldCheck, UserCheck, Lock, ShieldAlert, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';

export const AdminManagementPage: React.FC = () => {
  const { user } = useAuth();
  const { data: admins, isLoading } = useAdmins();
  const createMutation = useCreateAdmin();
  const toggleMutation = useToggleAdminStatus();
  const resetMutation = useResetAdminPassword();
  const deleteMutation = useDeleteAdmin();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [credentials, setCredentials] = useState<any>(null);
  const [adminToDelete, setAdminToDelete] = useState<string | null>(null);

  // Reset Confirmation & Credentials Display Modals
  const [resetConfirmTarget, setResetConfirmTarget] = useState<any | null>(null);
  const [customTempPassword, setCustomTempPassword] = useState('');

  const adminList = admins || [];
  const activeAdminsCount = adminList.filter((a: any) => a.isActive).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await createMutation.mutateAsync({ email: newAdminEmail });
      toast.success('Admin created successfully');
      setCredentials(res.credentials);
      setNewAdminEmail('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create admin');
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await toggleMutation.mutateAsync(id);
      toast.success('Admin status updated');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleExecuteReset = async () => {
    if (!resetConfirmTarget) return;
    try {
      const res = await resetMutation.mutateAsync({
        id: resetConfirmTarget.id,
        customPassword: customTempPassword.trim() || undefined
      } as any);
      toast.success('Admin password reset successfully');
      setCredentials(res.credentials);
      setIsCreateModalOpen(true);
      setResetConfirmTarget(null);
      setCustomTempPassword('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success('Admin deleted successfully');
      setAdminToDelete(null);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete admin');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Administrator <span className="gradient-text">Management</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Manage system administrators, security permissions, and access credentials.
          </p>
        </div>
        <button
          onClick={() => {
            setCredentials(null);
            setIsCreateModalOpen(true);
          }}
          className="flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors shadow-soft font-semibold text-sm shrink-0"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          <Plus className="w-4 h-4 mr-2" /> Add Administrator
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Admins</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{adminList.length}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <UserCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{activeAdminsCount}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4 col-span-2 sm:col-span-1">
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-600">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Role Access</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Full System</p>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" /> System Administrators
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">
            {adminList.length} Total
          </span>
        </div>

        {/* Desktop Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <th className="px-6 py-3.5">Username</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Last Login</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {adminList.map((admin: any) => (
                <tr key={admin.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">👤 {admin.username}</span>
                    {admin.id === user?.id && (
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-[10px] uppercase font-black rounded-full">You</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300 font-mono text-xs">{admin.email || '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${admin.isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                      {admin.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs font-mono">
                    {admin.lastLogin ? format(new Date(admin.lastLogin), 'MMM d, yyyy HH:mm') : 'Never'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button 
                        title={admin.id === user?.id ? "Use Account Settings to change your password" : "Reset Password"}
                        disabled={admin.id === user?.id}
                        onClick={() => {
                          setCustomTempPassword('');
                          setResetConfirmTarget(admin);
                        }}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <button 
                        title={admin.isActive ? "Deactivate" : "Activate"}
                        onClick={() => handleToggle(admin.id)}
                        disabled={admin.id === user?.id}
                        className="p-1.5 text-slate-400 hover:text-amber-600 transition-colors rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        {admin.isActive ? <ToggleRight className="w-4 h-4 text-emerald-500" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>
                      <button 
                        title="Delete Admin"
                        onClick={() => setAdminToDelete(admin.id)}
                        disabled={admin.id === user?.id}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explicit Password Reset Confirmation Modal */}
      {resetConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setResetConfirmTarget(null)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                Reset Administrator Credentials
              </h3>
              <button onClick={() => setResetConfirmTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Account Badge with Username */}
            <div className="bg-slate-50 dark:bg-slate-700/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-600 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-indigo-600" /> Current Username:
                </span>
                <span className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1 rounded border border-indigo-200/60 text-sm">
                  {resetConfirmTarget.username}
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 rounded-xl text-xs text-amber-900 dark:text-amber-300 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                Warning: Invalidate Active Password
              </p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Resetting credentials for administrator <strong className="text-slate-900 dark:text-white">{resetConfirmTarget.username}</strong> will immediately revoke their active password.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Set Custom Temporary Password (Optional)
              </label>
              <input
                type="text"
                value={customTempPassword}
                onChange={(e) => setCustomTempPassword(e.target.value)}
                placeholder="Leave blank to auto-generate secure password"
                className="input-field font-mono text-sm"
              />
              <p className="text-[11px] text-slate-400 italic">
                User will be forced to choose a new secret password upon next login.
              </p>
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
                disabled={resetMutation.isPending}
                className="px-5 py-2 text-xs font-extrabold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-colors shadow-soft flex items-center"
              >
                {resetMutation.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
                Confirm & Reset Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsCreateModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in">
            <button 
              onClick={() => {
                setIsCreateModalOpen(false);
                setCredentials(null);
                setNewAdminEmail('');
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {credentials ? (
              <div className="text-center py-4">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Credentials Generated!</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  Please copy and securely store these credentials. They will not be shown again.
                </p>
                
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 text-left border border-slate-100 dark:border-slate-700 mb-6 space-y-2 text-sm">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-600">
                    <span className="text-xs font-semibold text-slate-500">Username</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{credentials.username}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-500">Password</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{credentials.password}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setCredentials(null);
                  }}
                  className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-600 font-semibold text-sm transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Shield className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">Add Administrator</h3>
                </div>

                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={newAdminEmail}
                      onChange={e => setNewAdminEmail(e.target.value)}
                      placeholder="inspireeducationalacademy.mvs@gmail.com"
                      className="input-field"
                    />
                    <p className="text-xs text-slate-400 mt-2">
                      A unique username and secure password will be automatically generated.
                    </p>
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                    <button 
                      type="button" 
                      onClick={() => setIsCreateModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={createMutation.isPending}
                      className="flex items-center px-5 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 shadow-soft"
                      style={{ backgroundColor: 'var(--primary)' }}
                    >
                      {createMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                      Create Admin
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!adminToDelete}
        title="Delete Administrator"
        message="Are you sure you want to delete this administrator account? This action cannot be undone."
        confirmText="Delete Admin"
        isDestructive={true}
        onConfirm={() => adminToDelete && handleDelete(adminToDelete)}
        onCancel={() => setAdminToDelete(null)}
      />
    </div>
  );
};

export default AdminManagementPage;
