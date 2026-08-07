import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { z } from 'zod';
import { FormProvider, Input } from '../../../components/forms/FormSystem';
import { Save, ArrowLeft, Loader2, Check, Key, Copy, UserCheck, Briefcase, BookOpenCheck, Printer } from 'lucide-react';
import { useCreateTeacher, useUpdateTeacher, useTeacher } from '../hooks/useTeachers';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import toast from 'react-hot-toast';

const teacherSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  qualification: z.string().optional(),
  experience: z.string().optional(),
  department: z.string().min(2, 'Department is required'),
  designation: z.string().min(2, 'Designation is required'),
  address: z.string().optional(),
  joiningDate: z.string().min(1, 'Joining date is required'),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'RESIGNED', 'RETIRED']),
  classId: z.string().optional(),
});

type TeacherFormData = z.infer<typeof teacherSchema>;

export const TeacherFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  // Fetch classes for Class Teacher allotment
  const { data: classes = [] } = useQuery({
    queryKey: ['classes-allotment'],
    queryFn: async () => (await apiClient.get('/classes')).data.data || []
  });

  const { data: teacher, isLoading: isLoadingTeacher } = useTeacher(id || '');
  const createMutation = useCreateTeacher();
  const updateMutation = useUpdateTeacher();

  const [createdCredentials, setCreatedCredentials] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (data: TeacherFormData) => {
    try {
      if (isEditing) {
        await updateMutation.mutateAsync({ id: id as string, data });
        toast.success('Teacher updated successfully');
        navigate('/teachers');
      } else {
        const result = await createMutation.mutateAsync(data);
        toast.success('Teacher profile created successfully');
        if (result.credentials) {
          setCreatedCredentials({
            ...result.credentials,
            teacherName: `${data.firstName} ${data.lastName}`,
          });
        } else {
          navigate('/teachers');
        }
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to save teacher');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintCredentials = (cred: any, name: string) => {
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
          <tr><td>Teacher Name</td><td>${name}</td></tr>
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

  if (isEditing && isLoadingTeacher) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  if (createdCredentials) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in py-8">
        <div className="card p-8 text-center border border-emerald-100 dark:border-emerald-900/50 shadow-soft">
          <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Teacher Profile Created!</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">Please save and provide these credentials to the teacher.</p>
          
          <div className="max-w-md mx-auto bg-slate-50 dark:bg-slate-700/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 mb-6 text-left">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center text-sm">
                <Key className="w-4 h-4 mr-2 text-indigo-600" />
                Teacher Account Credentials
              </h3>
              <button 
                onClick={() => copyToClipboard(`Username: ${createdCredentials.username}\nPassword: ${createdCredentials.password}`)}
                className="text-slate-400 hover:text-indigo-600 transition-colors p-1"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-600 pb-1.5">
                <span className="text-slate-500 text-xs">Username</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{createdCredentials.username}</span>
              </div>
              <div className="flex justify-between pt-0.5">
                <span className="text-slate-500 text-xs">Password</span>
                <span className="font-mono font-bold text-indigo-600 text-sm">{createdCredentials.password}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => handlePrintCredentials(createdCredentials, createdCredentials.teacherName || '')}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4 text-indigo-600" />
              Print Credential Slip
            </button>
            <button
              onClick={() => navigate('/teachers')}
              className="px-8 py-3 bg-primary text-white rounded-xl hover:bg-primary-dark font-semibold text-sm transition-colors shadow-soft"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              Go to Teacher Directory
            </button>
          </div>
        </div>
      </div>
    );
  }

  const defaultValues: Partial<TeacherFormData> = isEditing && teacher ? {
    firstName: teacher.firstName,
    lastName: teacher.lastName,
    email: teacher.user?.email || '',
    phone: teacher.phone || '',
    qualification: teacher.qualification || '',
    experience: teacher.experience || '',
    department: teacher.department || '',
    designation: teacher.designation || '',
    address: teacher.address || '',
    joiningDate: teacher.joiningDate ? new Date(teacher.joiningDate).toISOString().split('T')[0] : '',
    status: teacher.status as any || 'ACTIVE',
    classId: teacher.classesManaged?.[0]?.id || '',
  } : {
    status: 'ACTIVE',
    joiningDate: new Date().toISOString().split('T')[0],
    classId: '',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/teachers" className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {isEditing ? 'Edit Teacher Profile' : <>New Teacher <span className="gradient-text">Registration</span></>}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isEditing ? 'Update teaching staff personal and employment information.' : 'Fill out the form below to register a new teacher.'}
          </p>
        </div>
      </div>

      <div className="card p-6 sm:p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
        <FormProvider schema={teacherSchema} onSubmit={onSubmit} defaultValues={defaultValues}>
          {({ register }) => (
            <div className="space-y-8">
              
              {/* Personal Information */}
              <div>
                <div className="flex items-center gap-2 mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-lg">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Personal Information</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input name="firstName" label="First Name *" placeholder="Mohammed" />
                  <Input name="lastName" label="Last Name *" placeholder="Imran" />
                  <Input name="email" label="Email Address *" type="email" placeholder="mohammed.imran@gmail.com" />
                  <Input name="phone" label="Phone Number *" placeholder="+91 9876543210" />
                  <Input name="qualification" label="Qualification (Optional)" placeholder="M.Sc. Mathematics" />
                  <Input name="experience" label="Experience (Optional)" placeholder="5 years" />
                </div>
                <div className="mt-6">
                  <Input name="address" label="Residential Address (Optional)" placeholder="123 Main St, City" />
                </div>
              </div>

              {/* Employment Details */}
              <div>
                <div className="flex items-center gap-2 mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Employment & Department Details</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input name="department" label="Department *" placeholder="Science, Mathematics, etc." />
                  <Input name="designation" label="Designation *" placeholder="Senior Lecturer, HOD" />
                  <Input name="joiningDate" label="Joining Date *" type="date" />
                  
                  {isEditing && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Employment Status *</label>
                      <select 
                        {...register("status")}
                        className="input-field"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="ON_LEAVE">On Leave</option>
                        <option value="SUSPENDED">Suspended</option>
                        <option value="RESIGNED">Resigned</option>
                        <option value="RETIRED">Retired</option>
                      </select>
                    </div>
                  )}

                  {/* Class Teacher Allotment Field */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
                      <BookOpenCheck className="w-3.5 h-3.5 text-indigo-600" />
                      Assign as Class Teacher (Optional)
                    </label>
                    <select
                      {...register("classId")}
                      className="input-field font-semibold text-slate-800 dark:text-white"
                    >
                      <option value="">-- No Class Allotted --</option>
                      {classes.map((c: any) => {
                        const isAssignedToOther = c.teacherId && c.teacherId !== teacher?.id;
                        const assignedTeacherName = c.teacher ? `${c.teacher.firstName} ${c.teacher.lastName}` : 'Assigned';
                        return (
                          <option key={c.id} value={c.id} disabled={isAssignedToOther}>
                            {c.name} {isAssignedToOther ? `(Allotted to ${assignedTeacherName})` : ''}
                          </option>
                        );
                      })}
                    </select>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Classes already allotted to a Class Teacher are disabled for selection.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end pt-6 border-t border-slate-100 dark:border-slate-800 gap-3">
                <Link to="/teachers" className="px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors">
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50 font-semibold text-sm shadow-soft"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  {isEditing ? 'Save Changes' : 'Create Teacher Profile'}
                </button>
              </div>
            </div>
          )}
        </FormProvider>
      </div>
    </div>
  );
};

export default TeacherFormPage;
