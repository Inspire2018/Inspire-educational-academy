import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useSettings, useUpdateSettings, useChangeCredentials } from '../hooks/useSettings';
import { Save, Loader2, Settings, Building, ShieldCheck, Lock, User, Eye, EyeOff, Info, GraduationCap, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../contexts/AuthContext';
import { formatDate } from '../../../utils/dateUtils';

export const SettingsDashboard: React.FC = () => {
  const { user: authUser } = useAuth();
  const queryClient = useQueryClient();

  // Fetch full logged-in user profile from backend (/auth/me)
  const { data: meResponse, isLoading: isLoadingMe } = useQuery({
    queryKey: ['auth-me'],
    queryFn: async () => (await apiClient.get('/auth/me')).data.data
  });

  const user = meResponse || authUser;
  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';

  const { data: groupedSettings, isLoading: isLoadingSettings, error } = useSettings();
  const updateMutation = useUpdateSettings();
  const changeCredentialsMutation = useChangeCredentials();
  
  const [activeCategory, setActiveCategory] = useState(isAdmin ? 'SCHOOL' : 'PROFILE');
  const [localValues, setLocalValues] = useState<Record<string, string>>({});

  // Dedicated Account Credentials State (Isolated from settings refetches)
  const [accountCredentials, setAccountCredentials] = useState({
    currentPassword: '',
    newUsername: '',
    newPassword: ''
  });
  
  // Feedback Messages State
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Show/Hide password toggles for security tab
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const allCategories = [
    { id: 'SCHOOL', label: 'Institute Profile', icon: Building, adminOnly: true },
    { id: 'PROFILE', label: 'My Personal Profile', icon: User, adminOnly: false },
    { id: 'ACCOUNT', label: 'Account Security', icon: Lock, adminOnly: false },
  ];

  const categories = allCategories.filter(cat => !cat.adminOnly || isAdmin);

  useEffect(() => {
    if (activeCategory !== 'ACCOUNT' && groupedSettings && groupedSettings[activeCategory]) {
      setLocalValues(groupedSettings[activeCategory]);
    }
  }, [groupedSettings, activeCategory]);

  // Clear messages when switching tabs
  const handleCategorySwitch = (id: string) => {
    setActiveCategory(id);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // Validation function for Username & Password rules
  const validateCredentialsInput = (username?: string, password?: string) => {
    if (username && username.trim()) {
      const u = username.trim();
      if (u.length < 3) return 'Username must be at least 3 characters long.';
      if (u.length > 30) return 'Username must not exceed 30 characters.';
      if (!/^[a-zA-Z0-9_.]+$/.test(u)) return 'Username can only contain letters, numbers, underscores (_), and dots (.)';
    }

    if (password && password.trim()) {
      const p = password.trim();
      if (p.length < 8) return 'Password must be at least 8 characters long.';
      if (p.length > 20) return 'Password must not exceed 20 characters.';
      if (!/[A-Z]/.test(p)) return 'Password must contain at least one uppercase letter (A-Z).';
      if (!/[a-z]/.test(p)) return 'Password must contain at least one lowercase letter (a-z).';
      if (!/[0-9]/.test(p)) return 'Password must contain at least one number (0-9).';
      if (/\s/.test(p)) return 'Password cannot contain spaces.';
      if (username && p.toLowerCase().includes(username.toLowerCase())) {
        return 'Password cannot contain your username.';
      }
    }

    return null;
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (activeCategory === 'ACCOUNT') {
        if (!accountCredentials.currentPassword) {
          const msg = 'Current Password is required to save credential changes.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }

        const newUsername = accountCredentials.newUsername?.trim();
        const newPassword = accountCredentials.newPassword?.trim();

        if (!newUsername && !newPassword) {
          const msg = 'Please enter a new username or a new password.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }

        // Real-time rule validation
        const valError = validateCredentialsInput(newUsername, newPassword);
        if (valError) {
          setErrorMessage(valError);
          toast.error(valError);
          return;
        }

        const payload: any = { currentPassword: accountCredentials.currentPassword };
        if (newUsername) payload.newUsername = newUsername;
        if (newPassword) payload.newPassword = newPassword;

        const res = await changeCredentialsMutation.mutateAsync(payload);
        const succMsg = res?.message || 'Account credentials updated successfully!';
        setSuccessMessage(succMsg);
        toast.success(succMsg);
        setAccountCredentials({ currentPassword: '', newUsername: '', newPassword: '' });
        queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      } else if (activeCategory === 'SCHOOL') {
        if (!isAdmin) {
          const msg = 'Only administrators can update institute settings.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        await updateMutation.mutateAsync({ category: activeCategory, updates: localValues });
        setSuccessMessage('Institute settings saved successfully');
        toast.success('Institute settings saved successfully');
      }
    } catch (err: any) {
      console.error('Credentials save error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to save credentials.';
      setErrorMessage(errorMsg);
      toast.error(errorMsg);
    }
  };

  const handleChange = (key: string, value: string) => {
    setLocalValues(prev => ({ ...prev, [key]: value }));
  };

  if (isLoadingSettings || isLoadingMe) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (error) {
    return <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100">Error loading system settings.</div>;
  }

  // Extract Profile Records
  const studentProf = user?.studentProfile;
  const teacherProf = user?.teacherProfile;
  const parentProf = user?.parentProfile;
  const childProf = parentProf?.students?.[0];
  const enrollment = studentProf?.enrollments?.[0] || childProf?.enrollments?.[0];

  const fullName = studentProf
    ? `${studentProf.firstName} ${studentProf.lastName}`
    : teacherProf
    ? `${teacherProf.firstName} ${teacherProf.lastName}`
    : parentProf
    ? (parentProf.fatherName || parentProf.motherName || parentProf.guardianName || `Parent of ${childProf?.firstName || 'Student'}`.trim())
    : user?.username;

  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          System <span className="gradient-text">Settings & Profile</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isAdmin
            ? 'Configure global institute profiles, security credentials, and preferences.'
            : 'Inspect your administrator-registered personal profile and manage login security.'}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-3 stagger-children">
        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600">
            <User className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Account User</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white text-base truncate max-w-[200px]">{fullName}</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Account Status</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">ACTIVE</p>
          </div>
        </div>

        <div className="kpi-card flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-600">
            <Settings className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">System Role</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white uppercase text-base">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Layout Grid */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Navigation Tabs */}
        <div className="w-full md:w-64 shrink-0">
          <div className="card p-2 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col gap-1">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySwitch(cat.id)}
                  className={`flex items-center gap-3 px-4 py-3 text-left text-sm font-semibold rounded-xl transition-all ${
                    active
                      ? 'bg-primary text-white shadow-soft'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  style={active ? { backgroundColor: 'var(--primary)' } : {}}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Form Card */}
        <div className="flex-1">
          {activeCategory === 'PROFILE' ? (
            <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-600" />
                  {isParent ? "My Pupil's (Child's) Personal Record" : "My Registered Personal Record"}
                </h3>
                <span className="px-3 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 rounded-full text-xs font-bold flex items-center gap-1 border border-amber-200/60">
                  🔒 Read-Only Record (Admin Managed)
                </span>
              </div>

              {/* Student Profile View */}
              {isStudent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Student Name</p>
                    <p className="font-extrabold text-slate-900 dark:text-white text-base mt-0.5">
                      {studentProf ? `${studentProf.firstName} ${studentProf.lastName}` : user?.username}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Admission Number</p>
                    <p className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400 text-base mt-0.5">
                      {studentProf?.admissionNumber || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Enrolled Class</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {enrollment?.class?.name || 'Assigned Class'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Roll Number</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {enrollment?.rollNumber || studentProf?.rollNumber || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Gender</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {studentProf?.gender || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Date of Birth</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {formatDate(studentProf?.dateOfBirth || studentProf?.dob)}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Blood Group</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {studentProf?.bloodGroup?.replace('_POS', '+').replace('_NEG', '-') || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Father's Name</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {studentProf?.fatherName || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Mother's Name</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {studentProf?.motherName || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Parent Contact Phone</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {studentProf?.parentPhone || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 sm:col-span-2 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">House Address</p>
                    <p className="font-medium text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {studentProf?.houseAddress || studentProf?.address || 'N/A'}
                    </p>
                  </div>
                </div>
              )}

              {/* Parent View of Pupil (Child) Record */}
              {isParent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/40">
                    <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" /> Pupil (Child) Name
                    </p>
                    <p className="font-extrabold text-slate-900 dark:text-white text-base mt-0.5">
                      {childProf ? `${childProf.firstName} ${childProf.lastName}` : 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/40">
                    <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase">Child Admission Number</p>
                    <p className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400 text-base mt-0.5">
                      {childProf?.admissionNumber || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Enrolled Class</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {enrollment?.class?.name || 'Assigned Class'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Roll Number</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {enrollment?.rollNumber || childProf?.rollNumber || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Gender</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {childProf?.gender || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Date of Birth</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {formatDate(childProf?.dateOfBirth || childProf?.dob)}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Father's Name</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {parentProf?.fatherName || childProf?.fatherName || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Mother's Name</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {parentProf?.motherName || childProf?.motherName || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Parent Contact Phone</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {parentProf?.guardianPhone || childProf?.parentPhone || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 sm:col-span-2 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">House Address</p>
                    <p className="font-medium text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {parentProf?.address || childProf?.houseAddress || childProf?.address || 'N/A'}
                    </p>
                  </div>
                </div>
              )}

              {/* Teacher Profile View */}
              {isTeacher && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Teacher Name</p>
                    <p className="font-extrabold text-slate-900 dark:text-white text-base mt-0.5">
                      {teacherProf ? `${teacherProf.firstName} ${teacherProf.lastName}` : user?.username}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Employee ID</p>
                    <p className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400 text-base mt-0.5">
                      {teacherProf?.employeeId || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Email</p>
                    <p className="font-mono text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {teacherProf?.email || user?.email || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Phone</p>
                    <p className="font-mono text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {teacherProf?.phone || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Department</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {teacherProf?.department || 'Academics'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Qualification</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {teacherProf?.qualification || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Experience</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {teacherProf?.experience ? `${teacherProf.experience} years` : 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Joining Date</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                      {formatDate(teacherProf?.joiningDate)}
                    </p>
                  </div>
                </div>
              )}

              {/* Admin Profile View */}
              {isAdmin && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">Username</p>
                    <p className="font-extrabold text-slate-900 dark:text-white text-base mt-0.5">{user?.username}</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <p className="text-xs font-bold text-slate-400 uppercase">System Role</p>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400 text-base mt-0.5">SYSTEM ADMINISTRATOR</p>
                  </div>
                </div>
              )}
            </div>
          ) : activeCategory === 'ACCOUNT' ? (
            <form onSubmit={handleSave} className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-5 h-5 text-indigo-600" />
                  Account Security & Login Credentials
                </h3>
                <button 
                  type="submit"
                  disabled={changeCredentialsMutation.isPending}
                  className="flex items-center px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors font-semibold text-sm disabled:opacity-50 shadow-soft"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {changeCredentialsMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Save Changes
                </button>
              </div>

              {/* Inline Error Alert Box */}
              {errorMessage && (
                <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  {errorMessage}
                </div>
              )}

              {/* Inline Success Alert Box */}
              {successMessage && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-fade-in">
                  <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                  {successMessage}
                </div>
              )}

              {/* Requirement Guidelines Alert Card */}
              <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl text-xs space-y-2">
                <p className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5 text-sm">
                  <Info className="w-4 h-4 text-indigo-600" />
                  Credential Format & Combination Rules
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-700 dark:text-slate-300 pt-1">
                  <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-indigo-100 dark:border-slate-700">
                    <p className="font-bold text-slate-900 dark:text-white mb-1">👤 Username Guidelines:</p>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <li>Between <strong>3 and 30 characters</strong> long.</li>
                      <li>Letters, numbers, underscores (<code>_</code>), and dots (<code>.</code>).</li>
                      <li>Case-insensitive login enabled.</li>
                    </ul>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-indigo-100 dark:border-slate-700">
                    <p className="font-bold text-slate-900 dark:text-white mb-1">🔒 Password Guidelines:</p>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <li>Between <strong>8 and 20 characters</strong> long.</li>
                      <li>At least <strong>1 uppercase letter</strong> (A-Z).</li>
                      <li>At least <strong>1 lowercase letter</strong> (a-z).</li>
                      <li>At least <strong>1 number</strong> (0-9). No spaces.</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="space-y-1.5 relative">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Current Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={accountCredentials.currentPassword}
                      placeholder="Required to save changes"
                      onChange={(e) => setAccountCredentials({ ...accountCredentials, currentPassword: e.target.value })}
                      className="input-field pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    New Username (Optional)
                  </label>
                  <input
                    type="text"
                    value={accountCredentials.newUsername}
                    placeholder={`Current: ${user?.username}`}
                    onChange={(e) => setAccountCredentials({ ...accountCredentials, newUsername: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    New Password (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={accountCredentials.newPassword}
                      placeholder="Leave blank to keep current password"
                      onChange={(e) => setAccountCredentials({ ...accountCredentials, newPassword: e.target.value })}
                      className="input-field pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSave} className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building className="w-5 h-5 text-indigo-600" />
                  Institute Profile
                </h3>
                <button 
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex items-center px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors font-semibold text-sm disabled:opacity-50 shadow-soft"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Save Changes
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Institute Name</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={localValues.instituteName || ''}
                    placeholder="Inspire Educational Academy"
                    onChange={(e) => handleChange('instituteName', e.target.value)}
                    className="input-field disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Institute Email</label>
                  <input
                    type="email"
                    disabled={!isAdmin}
                    value={localValues.instituteEmail || ''}
                    placeholder="inspireeducationalacademy.mvs@gmail.com"
                    onChange={(e) => handleChange('instituteEmail', e.target.value)}
                    className="input-field disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800"
                  />
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsDashboard;
