import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useStudent, useDeleteStudent } from '../hooks/useStudents';
import { format } from 'date-fns';
import { Edit, Trash2, RefreshCw, GraduationCap, Calendar, AlertTriangle } from 'lucide-react';
import { DetailWorkspace } from '../../../layouts/components/DetailWorkspace';

import { useAuth } from '../../../contexts/AuthContext';

export const StudentDetailsPage: React.FC = () => {
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === 'ADMIN';
  const { id } = useParams<{ id: string }>();
  const { data: student, isLoading, error } = useStudent(id || '');
  const deleteMutation = useDeleteStudent();
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [activeTab, setActiveTab] = useState('Profile');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Student not found or access restricted</h2>
        <p className="text-xs text-gray-500 mt-1">You may not have permission to view students outside your assigned classes.</p>
        <Link to="/students" className="text-primary hover:underline mt-4 inline-block font-semibold">Return to list</Link>
      </div>
    );
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(student.id);
      window.location.href = '/students';
    } catch (e) {
      console.error(e);
    }
  };

  const currentEnrollment = student.enrollments?.[0];

  const title = (
    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
      Student Profile {!isAdmin && <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full ml-2">Read-Only</span>}
    </h1>
  );

  const actions = isAdmin ? (
    <>
      <Link to={`/students/${student.id}/edit`} className="flex items-center px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <Edit className="w-4 h-4 mr-2" /> Edit
      </Link>
      <button 
        onClick={() => setShowConfirmDelete(true)}
        className="flex items-center px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/30 rounded-lg text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
      >
        <Trash2 className="w-4 h-4 mr-2" /> Delete
      </button>
    </>
  ) : null;

  const summaryCard = (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700/50 flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-3xl mb-4">
          {student.firstName[0]}{student.lastName[0]}
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{student.firstName} {student.lastName}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Admission No: {student.admissionNumber}</p>
        <span className="mt-3 px-3 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs font-semibold rounded-full">
          {student.status}
        </span>
        <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-6"></div>
        <div className="w-full space-y-3 text-left">
          <div className="flex items-center text-sm">
            <GraduationCap className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-gray-700 dark:text-gray-300">
              {currentEnrollment ? currentEnrollment.class.name : 'Not Enrolled'}
            </span>
          </div>
          <div className="flex items-center text-sm">
            <Calendar className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-gray-700 dark:text-gray-300">Admitted: {format(new Date(student.admissionDate), 'MMM d, yyyy')}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const tabs = [
    { id: 'Profile', label: 'Profile' },
  ];

  return (
    <>
      <DetailWorkspace
        title={title}
        actions={actions}
        backPath="/students"
        summaryCard={summaryCard}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        {activeTab === 'Profile' && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Date of Birth</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{format(new Date(student.dateOfBirth), 'MMM d, yyyy')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Gender</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">{student.gender.toLowerCase()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Blood Group</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.bloodGroup?.replace('_', ' ') || 'N/A'}</p>
              </div>
            </div>
            
            <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-6"></div>
            
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Account Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Student Username</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.user?.username || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Account Status</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {student.user?.isActive ? 'Active - Can Login' : 'Disabled'}
                </p>
              </div>
            </div>

            <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-6"></div>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Parent Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Father's Name</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.parent?.fatherName || student.fatherName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Mohalla / Masjid</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.parent?.motherName || student.motherName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Primary Phone</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.parent?.phonePrimary || student.parentPhone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Parent Username</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.parent?.user?.username || 'N/A'}</p>
              </div>
            </div>
            
            <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-6"></div>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Address Details</h3>
            <div className="grid grid-cols-1 gap-y-4 gap-x-6">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">House Address</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{student.houseAddress || 'N/A'}</p>
              </div>
            </div>

            <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-6"></div>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" /> Academic Journey Timeline
            </h3>
            <div className="space-y-3">
              {student.enrollments && student.enrollments.length > 0 ? (
                student.enrollments.map((en: any, idx: number) => (
                  <div key={en.id || idx} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/70 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center text-xs font-mono shrink-0">
                        {idx + 1}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{en.class?.name || 'Class Record'}</p>
                        <p className="text-xs text-slate-500 font-mono">Academic Year: {en.academicYear?.name || 'Session'}</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      en.academicYear?.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }`}>
                      {en.academicYear?.isActive ? 'Current Active' : 'Completed'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic">No enrollment history records found.</p>
              )}
            </div>
          </div>
        )}
      </DetailWorkspace>

      {/* Delete Confirmation Modal */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Deactivate Student?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This will soft delete {student.firstName} {student.lastName}'s profile. Their historical records will remain intact.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowConfirmDelete(false)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                Cancel
              </button>
              <button 
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
