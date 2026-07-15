import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import TrainerOverview from './TrainerOverview';
import TrainerCourses from './TrainerCourses';
import TrainerVideos from './TrainerVideos';
import TrainerMaterials from './TrainerMaterials';
import TrainerAssignments from './TrainerAssignments';
import TrainerTests from './TrainerTests';
import TrainerPerformance from './TrainerPerformance';
import TrainerAttendance from './TrainerAttendance';
import TrainerReports from './TrainerReports';
import TrainerProfile from './TrainerProfile';
import TrainerSettings from './TrainerSettings';
import Certificates from './Certificates';
import TrainerInternships from './TrainerInternships';
import ManageWorkshops from './ManageWorkshops';

interface TrainerDashboardProps {
  token: string;
  onProfileUpdate: (newToken?: string) => void;
  user?: any;
}

export default function TrainerDashboard({ token, onProfileUpdate, user }: TrainerDashboardProps) {
  return (
    <Routes>
      <Route path="dashboard" element={<TrainerOverview token={token} user={user} />} />
      <Route path="courses" element={<TrainerCourses token={token} />} />
      <Route path="videos" element={<TrainerVideos token={token} />} />
      <Route path="materials" element={<TrainerMaterials token={token} />} />
      <Route path="assignments" element={<TrainerAssignments token={token} />} />
      <Route path="tests" element={<TrainerTests token={token} />} />
      <Route path="performance" element={<TrainerPerformance token={token} />} />
      <Route path="attendance" element={<TrainerAttendance token={token} />} />
      <Route path="certificates" element={<Certificates token={token} />} />
      <Route path="internships" element={<TrainerInternships token={token} />} />
      <Route path="workshops" element={<ManageWorkshops token={token} />} />
      <Route path="reports" element={<TrainerReports token={token} />} />
      <Route path="profile" element={<TrainerProfile token={token} onProfileUpdate={onProfileUpdate} />} />
      <Route path="settings" element={<TrainerSettings token={token} />} />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
}
