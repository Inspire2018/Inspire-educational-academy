import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/apiClient';
import { UserCheck, BookOpen, Plus, Loader2, UserPlus, BookOpenCheck, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../contexts/AuthContext';

export const TeacherRosterPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  // Fetch Roster Data
  const { data: roster = [], isLoading } = useQuery({
    queryKey: ['teacher-roster'],
    queryFn: async () => (await apiClient.get('/subjects/roster')).data.data
  });

  // Fetch Classes, Subjects, and Teachers
  const { data: classes = [] } = useQuery({
    queryKey: ['classes-roster'],
    queryFn: async () => (await apiClient.get('/classes')).data.data
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects-roster'],
    queryFn: async () => (await apiClient.get('/subjects')).data.data
  });

  const { data: teachers = [] } = useQuery({
    queryKey: ['teachers-roster'],
    queryFn: async () => (await apiClient.get('/teachers')).data.data
  });

  // Mutation: Assign Subject to Class
  const assignSubjectToClass = useMutation({
    mutationFn: async () => {
      return (await apiClient.post('/subjects/assign-class', {
        classId: selectedClassId,
        subjectId: selectedSubjectId
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-roster'] });
      toast.success('Subject assigned to class successfully');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Subject already assigned to this class');
    }
  });

  // Mutation: Assign Teacher to Class-Subject
  const assignTeacherToSubject = useMutation({
    mutationFn: async (classSubjectId: string) => {
      return (await apiClient.post('/subjects/assign-teacher', {
        classSubjectId,
        teacherId: selectedTeacherId
      })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-roster'] });
      toast.success('Teacher assigned to class subject successfully');
      setSelectedTeacherId('');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to assign teacher');
    }
  });

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Teacher <span className="gradient-text">Assignment (Roster)</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Assign teaching staff to specific classes and subjects (Teacher → Class → Subject).
        </p>
      </div>

      {/* Admin Roster Allocation Bar */}
      {isAdmin && (
        <div className="card p-5 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            <UserPlus className="w-4 h-4" />
            Step 1: Map Subject to Class
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Select Class *</label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full input-field py-2 text-xs"
              >
                <option value="">-- Select Target Class --</option>
                {classes.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.academicYear?.name || 'Session'})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Select Subject *</label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full input-field py-2 text-xs"
              >
                <option value="">-- Select Subject --</option>
                {subjects.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  if (!selectedClassId || !selectedSubjectId) {
                    toast.error('Please select both Class and Subject.');
                    return;
                  }
                  assignSubjectToClass.mutate();
                }}
                disabled={assignSubjectToClass.isPending}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-soft"
              >
                {assignSubjectToClass.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Map Subject to Class
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Teacher Roster List */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm p-4">
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-indigo-600" />
            Class Subject Roster & Assigned Subject Teachers
          </h2>
          <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-600 dark:text-slate-300">
            {roster.length} Class Subjects Registered
          </span>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          </div>
        ) : roster.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            No class-subject assignments created yet. Map subjects to classes above to build the roster.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase font-bold text-slate-500 border-b border-slate-100 dark:border-slate-800">
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Course Code</th>
                  <th className="px-4 py-3">Assigned Subject Teacher</th>
                  {isAdmin && <th className="px-4 py-3 text-right">Assign / Change Teacher</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {roster.map((r: any) => {
                  const assignedTeacher = r.teachers?.[0]?.teacher;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                        {r.class?.name}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-600 dark:text-indigo-400">
                        {r.subject?.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">
                        {r.subject?.code}
                      </td>
                      <td className="px-4 py-3">
                        {assignedTeacher ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-[10px]">
                              {assignedTeacher.firstName[0]}
                            </div>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {assignedTeacher.firstName} {assignedTeacher.lastName} ({assignedTeacher.department || 'Staff'})
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No Teacher Assigned</span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <select
                              onChange={(e) => setSelectedTeacherId(e.target.value)}
                              className="input-field py-1 text-xs w-44 font-medium"
                            >
                              <option value="">Select Teacher...</option>
                              {teachers.map((t: any) => (
                                <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                if (!selectedTeacherId) {
                                  toast.error('Please choose a teacher from the dropdown first.');
                                  return;
                                }
                                assignTeacherToSubject.mutate(r.id);
                              }}
                              disabled={assignTeacherToSubject.isPending}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors text-[11px]"
                            >
                              Assign
                            </button>
                          </div>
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
    </div>
  );
};

export default TeacherRosterPage;
