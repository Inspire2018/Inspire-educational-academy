import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { FormProvider, Input } from '../../../components/forms/FormSystem';
import { z } from 'zod';
import { useCreateStudent, useUpdateStudent, useStudent } from '../hooks/useStudents';
import { ArrowLeft, Loader2, Save, Key, Copy, Check, UserPlus, GraduationCap, Users, BookOpenCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { useAuth } from '../../../contexts/AuthContext';

const studentSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required").or(z.literal('')),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  bloodGroup: z.enum(['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'O_POS', 'O_NEG', 'AB_POS', 'AB_NEG', '']).optional(),
  admissionDate: z.string().min(1, "Admission date is required"),
  classId: z.string().min(1, "Assigning a class is mandatory for student admission"),
  fatherName: z.string().min(2, "Father's name is required"),
  motherName: z.string().min(2, "Mother's name is required"),
  parentPhone: z.string().min(10, "Valid phone number is required"),
  houseAddress: z.string().min(5, "Address is required"),
  aadhaarNumber: z.string().optional(),
  previousClass: z.string().optional(),
  previousResult: z.enum(['PASS', 'FAIL', 'DROPOUT', 'DISCONTINUED']).optional().or(z.literal('')),
});

type StudentFormData = z.infer<typeof studentSchema>;

export const StudentFormPage: React.FC = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;
  const navigate = useNavigate();

  // Fetch active classes for mandatory class selection
  const { data: classes = [], isLoading: isLoadingClasses } = useQuery({
    queryKey: ['classes-admission'],
    queryFn: async () => (await apiClient.get('/classes')).data.data || []
  });

  const { data: student, isLoading: isLoadingStudent } = useStudent(id || '');
  const createMutation = useCreateStudent();
  const updateMutation = useUpdateStudent();

  const [createdCredentials, setCreatedCredentials] = useState<any>(null);
  const [copiedStudent, setCopiedStudent] = useState(false);
  const [copiedParent, setCopiedParent] = useState(false);

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (data: StudentFormData) => {
    try {
      const payload = {
        ...data,
        email: data.email || undefined,
        bloodGroup: data.bloodGroup || undefined,
        previousResult: data.previousResult || undefined,
        dateOfBirth: new Date(data.dateOfBirth).toISOString(),
        admissionDate: new Date(data.admissionDate).toISOString(),
      };

      if (isEditing) {
        await updateMutation.mutateAsync({ id, data: payload });
        toast.success('Student updated successfully');
        navigate(`/students`);
      } else {
        const result = await createMutation.mutateAsync(payload);
        toast.success('Student admitted successfully!');
        if (result.credentials) {
          setCreatedCredentials({ ...result.credentials, studentObj: result.student, id: result.id });
        } else {
          navigate(`/students`);
        }
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to save student');
    }
  };

  const copyToClipboard = (text: string, type: 'student' | 'parent') => {
    navigator.clipboard.writeText(text);
    if (type === 'student') {
      setCopiedStudent(true);
      setTimeout(() => setCopiedStudent(false), 2000);
    } else {
      setCopiedParent(true);
      setTimeout(() => setCopiedParent(false), 2000);
    }
  };

  if ((isEditing && isLoadingStudent) || isLoadingClasses) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  // Prerequisite Setup Completion Check: No Classes Found
  if (!isEditing && classes.length === 0) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <BookOpenCheck className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">No Classes Have Been Created</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Please create a class before admitting students. Students automatically inherit their timetable, teachers, and subjects upon admission.
        </p>
        <Link
          to="/academics/classes"
          className="inline-flex items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-soft"
        >
          Go to Classes
        </Link>
      </div>
    );
  }

  const defaultValues: Partial<StudentFormData> = isEditing && student ? {
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.user?.email || '',
    dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : '',
    gender: student.gender as any,
    bloodGroup: student.bloodGroup || '',
    admissionDate: student.admissionDate ? new Date(student.admissionDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    classId: student.enrollments?.[0]?.classId || classes[0]?.id || '',
    fatherName: student.fatherName || '',
    motherName: student.motherName || '',
    parentPhone: student.parentPhone || '',
    houseAddress: student.houseAddress || '',
    aadhaarNumber: student.aadhaarNumber || '',
    previousClass: student.previousClass || '',
    previousResult: (student.previousResult as any) || '',
  } : {
    gender: 'MALE',
    bloodGroup: '',
    admissionDate: new Date().toISOString().split('T')[0],
    classId: classes[0]?.id || '',
    previousResult: '',
    email: '',
  };

  if (createdCredentials) {
    const studentObj = createdCredentials.studentObj || {};
    const classObj = classes.find((c: any) => c.id === studentObj.classId || c.id === defaultValues.classId);
    const generatedOnStr = format(new Date(), 'dd-MMM-yyyy hh:mm a');

    return (
      <div className="max-w-xl mx-auto space-y-6 animate-fade-in py-8">
        <div className="card p-8 border border-slate-200 dark:border-slate-700 shadow-soft space-y-6 bg-white dark:bg-slate-900">
          
          {/* Slip Top Header */}
          <div className="text-center pb-4 border-b-2 border-slate-800 dark:border-slate-200">
            <h2 className="text-xl font-extrabold tracking-wider text-slate-900 dark:text-white uppercase">INSPIRE EDUCATIONAL ACADEMY</h2>
            <p className="text-xs font-bold tracking-widest text-indigo-600 dark:text-indigo-400 mt-1 uppercase">ADMISSION SLIP</p>
          </div>

          {/* Student Profile Info */}
          <div className="space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-500">Admission No:</span>
              <strong className="font-mono text-slate-900 dark:text-white text-sm">{studentObj.admissionNumber || 'ADM2026-0001'}</strong>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Student Name:</span>
              <strong className="text-slate-900 dark:text-white">{studentObj.firstName} {studentObj.lastName}</strong>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Assigned Class:</span>
              <strong className="text-slate-900 dark:text-white">{classObj?.name || 'Class Assigned'}</strong>
            </div>
          </div>

          {/* Student Credentials Block */}
          {createdCredentials.student && (
            <div className="pt-3 border-t border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 text-xs">
              <p className="font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider text-[11px]">Student Login</p>
              <div className="flex justify-between bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl font-mono">
                <span>Username: <strong>{createdCredentials.student.username}</strong></span>
                <span>Password: <strong className="text-indigo-600 dark:text-indigo-400">{createdCredentials.student.password}</strong></span>
              </div>
            </div>
          )}

          {/* Parent Credentials Block */}
          {createdCredentials.parent && (
            <div className="pt-3 border-t border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 text-xs">
              <p className="font-extrabold text-purple-600 dark:text-purple-400 uppercase tracking-wider text-[11px]">Parent Login</p>
              <div className="flex justify-between bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl font-mono">
                <span>Username: <strong>{createdCredentials.parent.username}</strong></span>
                <span>Password: <strong className="text-purple-600 dark:text-purple-400">{createdCredentials.parent.password}</strong></span>
              </div>
            </div>
          )}

          {/* Timestamp & Generator Info */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 space-y-1">
            <div className="flex justify-between">
              <span>Generated On:</span>
              <span className="font-mono">{generatedOnStr}</span>
            </div>
            <div className="flex justify-between">
              <span>Generated By:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">{user?.username || 'Administrator'}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Print Admission Slip
            </button>
            <button
              type="button"
              onClick={() => navigate('/students')}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition-colors shadow-soft cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/students" className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {isEditing ? 'Edit Student Profile' : <>New Student <span className="gradient-text">Admission</span></>}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isEditing ? 'Update student personal and parent information.' : 'Fill out the form below to enroll a new student.'}
          </p>
        </div>
      </div>

      <div className="card p-6 sm:p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
        <FormProvider schema={studentSchema} onSubmit={onSubmit} defaultValues={defaultValues}>
          {({ register, formState: { errors } }) => (
            <div className="space-y-8">
              
              {/* Mandatory Class Assignment Section */}
              <div className="bg-indigo-50/70 dark:bg-indigo-950/40 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 space-y-2">
                <label className="block text-xs font-extrabold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">
                  Assign Class * (Mandatory)
                </label>
                <select
                  {...register("classId")}
                  className="w-full input-field font-bold bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-800"
                >
                  <option value="">-- Select Class --</option>
                  {classes.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.academicYear?.name || 'Active Session'})</option>
                  ))}
                </select>
                {errors.classId && <p className="text-xs text-red-500 font-bold">{errors.classId.message as string}</p>}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Admitted students will automatically inherit this class's timetable, assigned teachers, and subjects.
                </p>
              </div>

              {/* Student Details Section */}
              <div>
                <div className="flex items-center gap-2 mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Student Personal Details</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input name="firstName" label="First Name *" placeholder="Mohammed" />
                  <Input name="lastName" label="Last Name *" placeholder="Imran" />
                  <Input name="email" label="Student Email (Optional)" type="email" placeholder="mohammed.imran@gmail.com" />
                  <Input name="dateOfBirth" label="Date of Birth *" type="date" />
                  <Input name="aadhaarNumber" label="Aadhaar Number (Optional)" placeholder="1234 5678 9012" />
                  
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Gender *</label>
                    <select 
                      {...register("gender")}
                      className="input-field"
                    >
                      <option value="">Select Gender</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Blood Group (Optional)</label>
                    <select 
                      {...register("bloodGroup")}
                      className="input-field"
                    >
                      <option value="">Select Blood Group</option>
                      <option value="A_POS">A+</option>
                      <option value="A_NEG">A-</option>
                      <option value="B_POS">B+</option>
                      <option value="B_NEG">B-</option>
                      <option value="O_POS">O+</option>
                      <option value="O_NEG">O-</option>
                      <option value="AB_POS">AB+</option>
                      <option value="AB_NEG">AB-</option>
                    </select>
                  </div>
                  <Input name="admissionDate" label="Admission Date *" type="date" />
                  
                  <Input name="previousClass" label="Previous Class (Optional)" placeholder="Grade 7" />
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Previous Result (Optional)</label>
                    <select 
                      {...register("previousResult")}
                      className="input-field"
                    >
                      <option value="">Select Result</option>
                      <option value="PASS">Pass</option>
                      <option value="FAIL">Fail</option>
                      <option value="DROPOUT">Dropout</option>
                      <option value="DISCONTINUED">Discontinued</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Parent & Address Details Section */}
              <div>
                <div className="flex items-center gap-2 mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 rounded-lg">
                    <Users className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Parent & Contact Details</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input name="fatherName" label="Father's Name *" placeholder="Mohammed Naseem" />
                  <Input name="motherName" label="Mohalla / Masjid *" placeholder="e.g. Mohalla Market / Jama Masjid" />
                  <Input name="parentPhone" label="Parent Primary Phone *" placeholder="+91 9876543210" />
                </div>
                <div className="mt-6">
                  <Input name="houseAddress" label="Complete Residential Address *" placeholder="123, Main Street, Area, City - Pincode" />
                </div>
              </div>

              <div className="flex items-center justify-end pt-6 border-t border-slate-100 dark:border-slate-800 gap-3">
                <Link to="/students" className="px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors">
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors disabled:opacity-50 font-semibold text-sm shadow-soft"
                >
                  {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  {isEditing ? 'Save Changes' : 'Create Student Admission'}
                </button>
              </div>

            </div>
          )}
        </FormProvider>
      </div>
    </div>
  );
};

export default StudentFormPage;
