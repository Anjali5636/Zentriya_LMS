import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import StudentOverview from './StudentOverview';
import StudentCourses from './StudentCourses';
import StudentVideos from './StudentVideos';
import StudentMaterials from './StudentMaterials';
import StudentAssignments from './StudentAssignments';
import StudentTests from './StudentTests';
import StudentAttendance from './StudentAttendance';
import StudentCertificates from './StudentCertificates';
import StudentInternships from './StudentInternships';
import StudentProfile from './StudentProfile';
import StudentSettings from './StudentSettings';
import StudentProgressView from './StudentProgressView';
import ManageWorkshops from './ManageWorkshops';

interface StudentDashboardProps {
  token: string;
  onOpenCertificate?: (cert: any) => void;
  onProfileUpdate: (newToken?: string) => void;
  user?: any;
}

export default function StudentDashboard({ token, onOpenCertificate, onProfileUpdate, user }: StudentDashboardProps) {
  return (
    <Routes>
      <Route path="dashboard" element={<StudentOverview token={token} user={user} />} />
      <Route path="progress" element={<StudentProgressView token={token} />} />
      <Route path="courses" element={<StudentCourses token={token} />} />
      <Route path="videos" element={<StudentVideos token={token} />} />
      <Route path="materials" element={<StudentMaterials token={token} />} />
      <Route path="assignments" element={<StudentAssignments token={token} />} />
      <Route path="tests" element={<StudentTests token={token} />} />
      <Route path="attendance" element={<StudentAttendance token={token} />} />
      <Route path="certificates" element={<StudentCertificates token={token} />} />
      <Route path="internships" element={<StudentInternships token={token} />} />
      <Route path="workshops" element={<ManageWorkshops token={token} />} />
      <Route path="profile" element={<StudentProfile token={token} onProfileUpdate={onProfileUpdate} />} />
      <Route path="settings" element={<StudentSettings token={token} />} />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
}
