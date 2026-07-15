import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './Dashboard';
import ManageStudents from './ManageStudents';
import ManageTrainers from './ManageTrainers';
import ManageCourses from './ManageCourses';
import ManageAssignments from './ManageAssignments';
import ManageQuizzes from './ManageQuizzes';
import ManageInternships from './ManageInternships';
import ManageWorkshops from './ManageWorkshops';
import Attendance from './Attendance';
import Certificates from './Certificates';
import Reports from './Reports';
import Settings from './Settings';
import TrainerProfile from './TrainerProfile';

interface AdminDashboardProps {
  token: string;
  onProfileUpdate: (newToken?: string) => void;
  user?: any;
}

export default function AdminDashboard({ token, onProfileUpdate, user }: AdminDashboardProps) {
  return (
    <Routes>
      <Route path="dashboard" element={<Dashboard token={token} user={user} />} />
      <Route path="students" element={<ManageStudents token={token} />} />
      <Route path="trainers" element={<ManageTrainers token={token} />} />
      <Route path="courses" element={<ManageCourses token={token} />} />
      <Route path="assignments" element={<ManageAssignments token={token} />} />
      <Route path="tests" element={<ManageQuizzes token={token} />} />
      <Route path="internships" element={<ManageInternships token={token} />} />
      <Route path="workshops" element={<ManageWorkshops token={token} />} />
      <Route path="attendance" element={<Attendance token={token} />} />
      <Route path="certificates" element={<Certificates token={token} />} />
      <Route path="reports" element={<Reports token={token} />} />
      <Route path="settings" element={<Settings token={token} onProfileUpdate={onProfileUpdate} />} />
      <Route path="profile" element={<TrainerProfile token={token} onProfileUpdate={onProfileUpdate} />} />
      {/* Default redirect to nested dashboard */}
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
}
