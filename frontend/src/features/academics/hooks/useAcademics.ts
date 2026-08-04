import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { academicsKeys } from '../queries/academicsKeys';
import { fetchSubjects, createSubject, fetchTimetable, createTimetablePeriod, fetchAttendance, markAttendance, fetchLeaveRequests, submitLeaveRequest, updateLeaveStatus, fetchExams, createExam, fetchReportCard, enterMarks } from '../queries/academicsApi';

export const useSubjects = () => {
  return useQuery({
    queryKey: academicsKeys.subjects(),
    queryFn: fetchSubjects,
  });
};

export const useCreateSubject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSubject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: academicsKeys.subjects() });
    },
  });
};

export const useTimetable = (classId: string) => {
  return useQuery({
    queryKey: academicsKeys.timetable(classId),
    queryFn: () => fetchTimetable(classId),
    enabled: !!classId,
  });
};

export const useCreateTimetablePeriod = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTimetablePeriod,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: academicsKeys.timetable(variables.classId) });
    },
  });
};

export const useAttendance = (classId: string, date: string) => {
  return useQuery({
    queryKey: [...academicsKeys.all, 'attendance', classId, date],
    queryFn: () => fetchAttendance(classId, date),
    enabled: !!classId && !!date,
  });
};

export const useMarkAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAttendance,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...academicsKeys.all, 'attendance', variables.classId, variables.date] });
    },
  });
};

export const useLeaveRequests = (filters?: any) => {
  return useQuery({
    queryKey: [...academicsKeys.all, 'leaveRequests', filters],
    queryFn: () => fetchLeaveRequests(filters),
  });
};

export const useSubmitLeave = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submitLeaveRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...academicsKeys.all, 'leaveRequests'] });
    },
  });
};

export const useUpdateLeaveStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateLeaveStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...academicsKeys.all, 'leaveRequests'] });
    },
  });
};

export const useExams = (filters?: any) => {
  return useQuery({
    queryKey: [...academicsKeys.all, 'exams', filters],
    queryFn: () => fetchExams(filters),
  });
};

export const useCreateExam = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createExam,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...academicsKeys.all, 'exams'] });
    },
  });
};

export const useReportCard = (studentId: string, examId: string) => {
  return useQuery({
    queryKey: [...academicsKeys.all, 'reportCard', studentId, examId],
    queryFn: () => fetchReportCard(studentId, examId),
    enabled: !!studentId && !!examId,
  });
};

export const useEnterMarks = () => {
  return useMutation({
    mutationFn: enterMarks
  });
};
