import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTeacher, useDeleteTeacher } from '../hooks/useTeachers';
import { DetailWorkspace } from '../../../layouts/components/DetailWorkspace';
import { 
  Edit, Trash2, Mail, Phone, MapPin, 
  Briefcase, BookOpen, Clock, AlertTriangle 
} from 'lucide-react';
import { format } from 'date-fns';

export const TeacherDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: teacher, isLoading, error } = useTeacher(id || '');
  const deleteMutation = useDeleteTeacher();
  
  const [activeTab, setActiveTab] = useState('Profile');
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" style={{ borderColor: 'var(--primary)' }}></div>
      </div>
    );
  }

  if (error || !teacher) {
    return <div className="p-4 bg-red-50 text-red-600 rounded">Failed to load teacher details.</div>;
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(teacher.id);
      // DetailWorkspace handles navigation if we navigate back programmatically. 
      // But we just deleted the entity. In real life we might redirect to /teachers.
      window.location.href = '/teachers';
    } catch (e) {
      console.error(e);
    }
  };

  const tabs = [
    { id: 'Profile', label: 'Profile' },
    { id: 'Classes', label: 'Classes' }
  ];

  const title = (
    <>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
        {teacher.firstName} {teacher.lastName}
      </h1>
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
        teacher.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
        teacher.status === 'ON_LEAVE' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
        'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
      }`}>
        {teacher.status}
      </span>
    </>
  );

  const subtitle = `${teacher.employeeId} • ${teacher.department || 'No Department'}`;

  const actions = (
    <>
      <Link 
        to={`/teachers/${teacher.id}/edit`}
        className="flex items-center px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-sm border border-gray-200 dark:border-gray-700"
      >
        <Edit className="w-4 h-4 mr-2" />
        Edit Profile
      </Link>
      <button 
        onClick={() => setShowConfirmDelete(true)}
        className="flex items-center px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm dark:bg-red-900/20 dark:hover:bg-red-900/40"
      >
        <Trash2 className="w-4 h-4 mr-2" />
        Delete
      </button>
    </>
  );

  const summaryCard = (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700/50">
      <div className="flex flex-col items-center text-center pb-6 border-b border-gray-100 dark:border-gray-700">
        <div className="w-24 h-24 rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl font-bold mb-4">
          {teacher.firstName[0]}
        </div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          {teacher.firstName} {teacher.lastName}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{teacher.designation || 'Teacher'}</p>
      </div>
      
      <div className="py-6 space-y-4">
        <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
          <Mail className="w-4 h-4" />
          <span>{teacher.user?.email || 'N/A'}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
          <Phone className="w-4 h-4" />
          <span>{teacher.phone || 'N/A'}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
          <MapPin className="w-4 h-4" />
          <span>N/A</span>
        </div>
      </div>

      <div className="pt-6 border-t border-gray-100 dark:border-gray-700">
        <div className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold tracking-wider mb-3">
          Quick Stats
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Joined</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {teacher.joiningDate ? format(new Date(teacher.joiningDate), 'yyyy') : 'N/A'}
            </div>
          </div>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Classes</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {teacher.classesManaged?.length || 0}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <DetailWorkspace
        title={title}
        subtitle={subtitle}
        actions={actions}
        backPath="/teachers"
        summaryCard={summaryCard}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        {activeTab === 'Profile' && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-gray-400" />
              Employment Details
            </h3>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700">
              <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Employee ID</div>
                  <div className="font-medium text-gray-900 dark:text-white">{teacher.employeeId}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Department</div>
                  <div className="font-medium text-gray-900 dark:text-white">{teacher.department || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Designation</div>
                  <div className="font-medium text-gray-900 dark:text-white">{teacher.designation || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Joining Date</div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {teacher.joiningDate ? format(new Date(teacher.joiningDate), 'MMMM d, yyyy') : 'N/A'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Classes' && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-gray-400" />
              Classes Managed
            </h3>
            {teacher.classesManaged && teacher.classesManaged.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {teacher.classesManaged.map((cls: any) => (
                  <div key={cls.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white">
                        {cls.name}
                      </div>
                      <div className="text-sm text-gray-500">Class Teacher</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                <p className="text-gray-500 dark:text-gray-400">No classes currently assigned.</p>
              </div>
            )}
          </div>
        )}


      </DetailWorkspace>

      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Delete Teacher</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Are you sure you want to delete {teacher.firstName} {teacher.lastName}? This action will archive their record.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
