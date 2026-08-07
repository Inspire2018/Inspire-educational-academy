import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './contexts/ThemeProvider';
import { AuthProvider } from './contexts/AuthContext';
import { ErrorBoundary } from './app/ErrorBoundary';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './config/queryClient';

// Layouts & Guards
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './features/auth/ProtectedRoute';

// Pages
import { DashboardDispatcher } from './features/dashboard/DashboardRegistry';
import { StudentListPage } from './features/students/pages/StudentListPage';
import { StudentDetailsPage } from './features/students/pages/StudentDetailsPage';
import { StudentFormPage } from './features/students/pages/StudentFormPage';
import { SettingsDashboard } from './features/settings/pages/SettingsDashboard';
import { TeacherListPage } from './features/teachers/pages/TeacherListPage';
import { TeacherFormPage } from './features/teachers/pages/TeacherFormPage';
import { TeacherDetailsPage } from './features/teachers/pages/TeacherDetailsPage';
import { AdminManagementPage } from './features/admin/pages/AdminManagementPage';

import ClassesPage from './features/academics/pages/ClassesPage';
import TimeSlotsPage from './features/academics/pages/TimeSlotsPage';
import SubjectsPage from './features/academics/pages/SubjectsPage';
import TimetablePage from './features/academics/pages/TimetablePage';
import AttendancePage from './features/academics/pages/AttendancePage';
import TeacherAttendancePage from './features/academics/pages/TeacherAttendancePage';
import LeaveRequestsPage from './features/academics/pages/LeaveRequestsPage';
import ExamsPage from './features/academics/pages/ExamsPage';
import MarksEntryPage from './features/academics/pages/MarksEntryPage';
import ReportCardPage from './features/academics/pages/ReportCardPage';
import HomeworkPage from './features/academics/pages/HomeworkPage';
import AcademicCalendarPage from './features/academics/pages/AcademicCalendarPage';
import AcademicYearsPage from './features/academics/pages/AcademicYearsPage';
import TeacherAssignmentPage from './features/academics/pages/TeacherAssignmentPage';

import LoginPage from './features/auth/pages/LoginPage';

const UnauthorizedPage = () => <div className="p-8 text-center text-red-500"><h1 className="text-2xl font-bold">403 - Unauthorized</h1></div>;
const NotFoundPage = () => <div className="p-8 text-center"><h1 className="text-2xl font-bold">404 - Not Found</h1></div>;

import { AcademicYearProvider } from './contexts/AcademicYearContext';

import { ScrollToTop } from './components/ui/ScrollToTop';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <ThemeProvider>
          <AuthProvider>
            <AcademicYearProvider>
              <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
              <Router>
                <ScrollToTop />
                <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                
                {/* Protected Dashboard Routes */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <DashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardDispatcher />} />
                  
                  {/* Student Routes */}
                  <Route path="students">
                    <Route index element={<StudentListPage />} />
                    <Route path="new" element={<StudentFormPage />} />
                    <Route path=":id" element={<StudentDetailsPage />} />
                    <Route path=":id/edit" element={<StudentFormPage />} />
                  </Route>
                  
                  <Route path="teachers" element={<ProtectedRoute requiredRoles={['ADMIN']}><TeacherListPage /></ProtectedRoute>} />
                  <Route path="teachers/new" element={<ProtectedRoute requiredRoles={['ADMIN']}><TeacherFormPage /></ProtectedRoute>} />
                  <Route path="teachers/:id" element={<ProtectedRoute requiredRoles={['ADMIN']}><TeacherDetailsPage /></ProtectedRoute>} />
                  <Route path="teachers/:id/edit" element={<ProtectedRoute requiredRoles={['ADMIN']}><TeacherFormPage /></ProtectedRoute>} />
                  
                  <Route path="settings" element={<ProtectedRoute requiredRoles={['ADMIN']}><SettingsDashboard /></ProtectedRoute>} />
                  <Route path="admins" element={<ProtectedRoute requiredRoles={['ADMIN']}><AdminManagementPage /></ProtectedRoute>} />

                  {/* Academics Routes */}
                  <Route path="academics/academic-years" element={<ProtectedRoute requiredRoles={['ADMIN']}><AcademicYearsPage /></ProtectedRoute>} />
                  <Route path="academics/calendar" element={<AcademicCalendarPage />} />
                  <Route path="academics/classes" element={<ProtectedRoute requiredRoles={['ADMIN']}><ClassesPage /></ProtectedRoute>} />
                  <Route path="academics/teacher-assignment" element={<ProtectedRoute requiredRoles={['ADMIN']}><TeacherAssignmentPage /></ProtectedRoute>} />
                  <Route path="academics/time-slots" element={<ProtectedRoute requiredRoles={['ADMIN']}><TimeSlotsPage /></ProtectedRoute>} />
                  <Route path="academics/subjects" element={<ProtectedRoute requiredRoles={['ADMIN']}><SubjectsPage /></ProtectedRoute>} />
                  <Route path="academics/timetable" element={<TimetablePage />} />
                  <Route path="academics/attendance" element={<AttendancePage />} />
                  <Route path="academics/teacher-attendance" element={<ProtectedRoute requiredRoles={['ADMIN']}><TeacherAttendancePage /></ProtectedRoute>} />
                  <Route path="academics/leave" element={<LeaveRequestsPage />} />
                  <Route path="academics/homework" element={<HomeworkPage />} />
                  <Route path="academics/exams" element={<ExamsPage />} />
                  <Route path="academics/marks-entry" element={<MarksEntryPage />} />
                  <Route path="academics/report-card" element={<ReportCardPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Router>
          </AcademicYearProvider>
        </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

export default App;
