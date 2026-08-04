import { apiClient } from '../../../services/apiClient';

export const fetchSubjects = async () => {
  const response = await apiClient.get('/subjects');
  return response.data?.data ?? response.data;
};

export const createSubject = async (data: any) => {
  const response = await apiClient.post('/subjects', data);
  return response.data?.data ?? response.data;
};

export const fetchClasses = async () => {
  const response = await apiClient.get('/classes');
  return response.data?.data ?? response.data;
};

export const fetchTimetable = async (classId: string) => {
  const response = await apiClient.get(`/timetable/class/${classId}`);
  return response.data?.data ?? response.data;
};

export const createTimetablePeriod = async (data: any) => {
  const response = await apiClient.post('/timetable/period', data);
  return response.data?.data ?? response.data;
};

export const fetchAttendance = async (classId: string, date: string) => {
  const params = new URLSearchParams({ classId, date });
  const response = await apiClient.get(`/attendance?${params.toString()}`);
  return response.data?.data ?? response.data;
};

export const markAttendance = async (data: any) => {
  const response = await apiClient.post('/attendance', data);
  return response.data?.data ?? response.data;
};

export const fetchLeaveRequests = async (filters: any = {}) => {
  const params = new URLSearchParams(filters);
  const response = await apiClient.get(`/leave?${params.toString()}`);
  return response.data?.data ?? response.data;
};

export const submitLeaveRequest = async (data: any) => {
  const response = await apiClient.post('/leave', data);
  return response.data?.data ?? response.data;
};

export const updateLeaveStatus = async ({ id, status }: { id: string, status: string }) => {
  const response = await apiClient.patch(`/leave/${id}/status`, { status });
  return response.data?.data ?? response.data;
};

export const fetchExams = async (filters: any = {}) => {
  const params = new URLSearchParams(filters);
  const response = await apiClient.get(`/exams?${params.toString()}`);
  return response.data?.data ?? response.data;
};

export const createExam = async (data: any) => {
  const response = await apiClient.post('/exams', data);
  return response.data?.data ?? response.data;
};

export const fetchReportCard = async (studentId: string, examId: string) => {
  const params = new URLSearchParams({ studentId, examId });
  const response = await apiClient.get(`/exams/report-card?${params.toString()}`);
  return response.data?.data ?? response.data;
};

export const enterMarks = async (data: any) => {
  const response = await apiClient.post('/exams/marks', data);
  return response.data?.data ?? response.data;
};
