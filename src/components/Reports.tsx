import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, Users, BookOpen, Briefcase, CalendarClock, Award, BarChart3, LineChart, PieChart, 
  Download, FileText, CheckCircle, Search, Mail, ChevronDown, ChevronUp, AlertCircle, RefreshCw,
  Play, ClipboardList, CheckSquare, Calendar, ShieldAlert, GraduationCap, ArrowUpDown, Video
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  PieChart as RePieChart, Pie, LineChart as ReLineChart, Line
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

interface ReportsProps {
  token: string;
}

export default function Reports({ token }: ReportsProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'progress' | 'classroom'>('analytics');
  const [classroomSubTab, setClassroomSubTab] = useState<'attendance' | 'participation' | 'completion'>('attendance');
  
  // Analytics states
  const [analytics, setAnalytics] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [internships, setInternships] = useState<any[]>([]);
  const [classroomReport, setClassroomReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Advanced Enterprise Analytics states
  const [adminAnalytics, setAdminAnalytics] = useState<any>(null);

  // Student progress reports states
  const [progressReports, setProgressReports] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  // Advanced Filters State
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [filterCourse, setFilterCourse] = useState<string>('All');
  const [filterTrainer, setFilterTrainer] = useState<string>('All');
  const [filterStudent, setFilterStudent] = useState<string>('All');
  const [filterDepartment, setFilterDepartment] = useState<string>('All');
  const [filterInternship, setFilterInternship] = useState<string>('All');
  const [filterCertStatus, setFilterCertStatus] = useState<string>('All');

  const headers = { Authorization: `Bearer ${token}` };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [anRes, coRes, usRes, intRes, progRes, entRes, classRes] = await Promise.all([
        fetch('/api/analytics', { headers }),
        fetch('/api/courses', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/internships', { headers }),
        fetch('/api/progress/students', { headers }),
        fetch('/api/reports/admin-analytics', { headers }),
        fetch('/api/workshops/reports/classroom', { headers }).catch(() => null)
      ]);

      if (anRes.ok) setAnalytics(await anRes.json());
      if (coRes.ok) setCourses(await coRes.json());
      if (usRes.ok) setUsers(await usRes.json());
      if (intRes.ok) setInternships(await intRes.json());
      if (progRes.ok) setProgressReports(await progRes.json());
      if (entRes.ok) setAdminAnalytics(await entRes.json());
      if (classRes && classRes.ok) setClassroomReport(await classRes.json());
    } catch (err) {
      console.error('Error fetching report analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [token]);

  // Extract unique filter elements dynamically from reports
  const uniqueCourses = Array.from(new Set(progressReports.map(r => r.courseTitle).filter(Boolean)));
  const uniqueTrainers = Array.from(new Set(progressReports.map(r => r.trainerName).filter(Boolean)));
  const uniqueStudents = Array.from(new Set(progressReports.map(r => r.studentName).filter(Boolean)));
  const uniqueDepartments = Array.from(new Set(progressReports.map(r => r.studentDepartment).filter(Boolean)));
  const uniqueInternships = Array.from(new Set(progressReports.map(r => r.internshipTitle).filter(Boolean)));

  // Perform advanced filter evaluation
  const filteredProgressReports = progressReports.filter((r) => {
    // 1. Unified Search Query across multi-fields
    const query = searchQuery.toLowerCase();
    const matchesSearch = !query || 
      (r.studentName || '').toLowerCase().includes(query) || 
      (r.courseTitle || '').toLowerCase().includes(query) || 
      (r.trainerName || '').toLowerCase().includes(query) || 
      (r.certificateId || '').toLowerCase().includes(query) || 
      (r.studentEmail || '').toLowerCase().includes(query) ||
      (r.internshipTitle || '').toLowerCase().includes(query);

    // 2. Course Filter
    const matchesCourse = filterCourse === 'All' || r.courseTitle === filterCourse;

    // 3. Trainer Filter
    const matchesTrainer = filterTrainer === 'All' || r.trainerName === filterTrainer;

    // 4. Student Filter
    const matchesStudent = filterStudent === 'All' || r.studentName === filterStudent;

    // 5. Department Filter
    const matchesDepartment = filterDepartment === 'All' || r.studentDepartment === filterDepartment;

    // 6. Internship Filter
    const matchesInternship = filterInternship === 'All' || r.internshipTitle === filterInternship;

    // 7. Certificate Status Filter
    const matchesCertStatus = filterCertStatus === 'All' || 
      (filterCertStatus === 'Issued' && r.hasCertificate) || 
      (filterCertStatus === 'Pending' && !r.hasCertificate);

    // 8. Date Range Filter (compares against updatedAt timestamp)
    let matchesDate = true;
    if (startDate || endDate) {
      const recordDateStr = r.updatedAt || r.certificateIssuedAt;
      if (recordDateStr) {
        const recordDate = new Date(recordDateStr).getTime();
        if (startDate && recordDate < new Date(startDate).getTime()) matchesDate = false;
        if (endDate && recordDate > new Date(endDate + 'T23:59:59').getTime()) matchesDate = false;
      }
    }

    return matchesSearch && matchesCourse && matchesTrainer && matchesStudent && matchesDepartment && matchesInternship && matchesCertStatus && matchesDate;
  });

  // Export spreadsheet as Excel-compatible CSV file
  const exportProgressToCSV = () => {
    if (filteredProgressReports.length === 0) return;
    const headersRow = [
      'Student Name', 'Student Email', 'Department', 'Course Name', 'Trainer', 
      'Overall Progress %', 'Completed Videos', 'Pending Videos', 
      'Completed Assignments', 'Pending Assignments', 'Attendance Percentage', 
      'Internship', 'Internship Progress %', 'Certificate Status', 'Certificate ID', 'Last Updated'
    ];
    
    const rows = filteredProgressReports.map((r) => [
      r.studentName,
      r.studentEmail,
      r.studentDepartment || 'IT',
      r.courseTitle,
      r.trainerName || 'Unknown',
      `${r.overallProgress}%`,
      r.completedVideosCount,
      r.pendingVideosCount,
      r.completedAssignmentsCount,
      r.pendingAssignmentsCount,
      `${r.attendancePercentage}%`,
      r.internshipTitle || 'None',
      `${r.internshipProgress || 0}%`,
      r.hasCertificate ? 'Issued' : 'Pending',
      r.certificateId || 'N/A',
      r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : 'N/A'
    ]);

    const csvContent = [headersRow, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Zentriya_LMS_Enterprise_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Styled PDF Print Exporter
  const exportProgressToPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const rowsHtml = filteredProgressReports.map((r, idx) => `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <strong>${r.studentName}</strong><br/>
          <span style="color: #64748b; font-size: 10px;">${r.studentEmail}</span>
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${r.courseTitle}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${r.studentDepartment || 'IT'}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: bold; color: #4f46e5;">${r.overallProgress}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${r.completedVideosCount}/${r.completedVideosCount + r.pendingVideosCount}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${r.completedAssignmentsCount}/${r.completedAssignmentsCount + r.pendingAssignmentsCount}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: bold;">${r.attendancePercentage}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <span style="padding: 2px 6px; border-radius: 9999px; font-weight: bold; font-size: 9px; 
            background-color: ${r.hasCertificate ? '#fef3c7' : '#f1f5f9'}; 
            color: ${r.hasCertificate ? '#d97706' : '#64748b'};">
            ${r.hasCertificate ? 'Issued' : 'Pending'}
          </span>
        </td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Zentriya LMS - Academic Progress Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1e293b; margin: 40px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
            h1 { font-size: 20px; color: #0f172a; margin: 0; }
            p { color: #64748b; margin: 2px 0 0 0; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { text-align: left; padding: 12px 10px; background-color: #f1f5f9; font-weight: bold; font-size: 11px; color: #475569; border-bottom: 2px solid #cbd5e1; }
            .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>Academic Progress & Performance Report</h1>
              <p>Corporate Syllabus Audit Ledger</p>
            </div>
            <div style="text-align: right;">
              <p style="font-weight: bold; color: #0f172a;">Zentriya Learning System</p>
              <p>Generated: ${new Date().toLocaleDateString()}</p>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Department</th>
                <th>Completion</th>
                <th>Lectures</th>
                <th>Assignments</th>
                <th>Attendance</th>
                <th>Certificate</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <div class="footer">
            Confidential Report - Generated by Zentriya LMS Administration Portal. All rights reserved.
          </div>
          <script>
            window.onload = function() { 
              setTimeout(function() {
                window.print(); 
                window.close();
              }, 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const resetAllFilters = () => {
    setStartDate('');
    setEndDate('');
    setFilterCourse('All');
    setFilterTrainer('All');
    setFilterStudent('All');
    setFilterDepartment('All');
    setFilterInternship('All');
    setFilterCertStatus('All');
    setSearchQuery('');
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-full min-h-[400px] bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        <span className="text-xs text-slate-500 font-bold mt-4 animate-pulse">Assembling Enterprise Analytical Models...</span>
      </div>
    );
  }

  const kpis = adminAnalytics?.kpis || {};

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="admin-reports-view">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Enterprise Reports & Analytics</span>
            <span className="text-xs bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-brand-100">
              Live Core Feed
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor real-time syllabus tracking, student registrations, assignment audits, and placement performance metrics.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 p-1 bg-slate-200/60 rounded-xl select-none">
          <button
            onClick={() => setActiveTab('analytics')}
            id="tab-analytics"
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Syllabus Analytics
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            id="tab-progress"
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'progress' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Student Progress Ledger
          </button>
          <button
            onClick={() => setActiveTab('classroom')}
            id="tab-classroom"
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'classroom' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Virtual Classroom Reports
          </button>
        </div>
      </div>

      {activeTab === 'analytics' ? (
        // TAB 1: VISUAL ANALYTICS DASHBOARD
        <div className="space-y-6">
          
          {/* 12 Enterprise KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Total Enrolled</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.totalStudents || 0}</span>
                <Users className="h-4 w-4 text-brand-600" />
              </div>
              <span className="text-[9px] text-emerald-600 font-bold mt-1">Active Trainees</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-2">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Instructors</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.totalTrainers || 0}</span>
                <GraduationCap className="h-4 w-4 text-indigo-600" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Staff Members</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-3">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Total Courses</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.totalCourses || 0}</span>
                <BookOpen className="h-4 w-4 text-emerald-600" />
              </div>
              <span className="text-[9px] text-emerald-600 font-bold mt-1">{kpis.publishedCourses || 0} Published</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-4">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Assignments</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.totalAssignments || 0}</span>
                <ClipboardList className="h-4 w-4 text-amber-600" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Syllabus Milestones</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-5">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Quiz Exams</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.totalQuizzes || 0}</span>
                <CheckSquare className="h-4 w-4 text-rose-600" />
              </div>
              <span className="text-[9px] text-emerald-600 font-bold mt-1">Auto-Graded</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-6">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Certificates</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.certificatesIssued || 0}</span>
                <Award className="h-4 w-4 text-yellow-600" />
              </div>
              <span className="text-[9px] text-emerald-600 font-bold mt-1">Verified Credentials</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-7">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Placements</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.internshipApplications || 0}</span>
                <Briefcase className="h-4 w-4 text-cyan-600" />
              </div>
              <span className="text-[9px] text-indigo-600 font-bold mt-1">{kpis.completedInternships || 0} Completed</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-8">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Active Interns</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.activeInternships || 0}</span>
                <Play className="h-4 w-4 text-purple-600" />
              </div>
              <span className="text-[9px] text-purple-600 font-bold mt-1">Under Mentorship</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-9">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Attendance Rate</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.attendancePercentage || 0}%</span>
                <CalendarClock className="h-4 w-4 text-teal-600" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Cohort Attendance</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-10">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Log Records</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{kpis.totalAttendanceRecords || 0}</span>
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Roster Entries</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-11">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Sync Index</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-emerald-600">100%</span>
                <RefreshCw className="h-4 w-4 text-emerald-600" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Real-time Connection</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="kpi-12">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Telemetry Status</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-blue-600">SECURE</span>
                <Award className="h-4 w-4 text-blue-600" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Compliance Match</span>
            </div>

          </div>

          {/* 8 Analytics Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Chart 1: Student Registration Trend */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-reg-trend">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <LineChart className="h-4.5 w-4.5 text-brand-600" />
                <span>1. Student Registration Trend</span>
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ReLineChart data={adminAnalytics?.studentRegistrationTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} />
                  </ReLineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Course Enrollment Statistics */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-course-enrollment">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <BarChart3 className="h-4.5 w-4.5 text-indigo-600" />
                <span>2. Course Enrollment Statistics</span>
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={adminAnalytics?.courseEnrollmentStats || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="title" stroke="#94a3b8" fontSize={8} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="enrolled" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 3: Assignment Submission Rate */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-sub-rate">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <CheckSquare className="h-4.5 w-4.5 text-emerald-600" />
                <span>3. Assignment Submission Rate (%)</span>
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={adminAnalytics?.assignmentSubmissionRate || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="courseTitle" stroke="#94a3b8" fontSize={8} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} unit="%" />
                    <Tooltip />
                    <Bar dataKey="submissionRate" fill="#10b981" radius={[4, 4, 0, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 4: Quiz Pass vs Fail */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-pass-fail">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <PieChart className="h-4.5 w-4.5 text-rose-600" />
                <span>4. Quiz Pass vs Fail Ratio</span>
              </h3>
              <div className="h-52 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Tooltip />
                    <Pie
                      data={adminAnalytics?.quizPassFail || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={55}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(adminAnalytics?.quizPassFail || []).map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </RePieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-[10px] font-semibold mt-2">
                {(adminAnalytics?.quizPassFail || []).map((entry: any) => (
                  <span key={entry.name} className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.name}: {entry.value}
                  </span>
                ))}
              </div>
            </div>

            {/* Chart 5: Attendance Analytics */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-attendance">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <Users className="h-4.5 w-4.5 text-amber-600" />
                <span>5. Roster Attendance Distribution</span>
              </h3>
              <div className="h-52 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Tooltip />
                    <Pie
                      data={adminAnalytics?.attendanceAnalytics || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={55}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(adminAnalytics?.attendanceAnalytics || []).map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </RePieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-[10px] font-semibold mt-2">
                {(adminAnalytics?.attendanceAnalytics || []).map((entry: any) => (
                  <span key={entry.name} className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.name}: {entry.value}
                  </span>
                ))}
              </div>
            </div>

            {/* Chart 6: Internship Progress Distribution */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-intern-status">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <Briefcase className="h-4.5 w-4.5 text-cyan-600" />
                <span>6. Internship Progress Distribution</span>
              </h3>
              <div className="h-52 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Tooltip />
                    <Pie
                      data={adminAnalytics?.internshipProgressDistribution || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={55}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(adminAnalytics?.internshipProgressDistribution || []).map((entry: any, index: number) => {
                        const colors = ['#06b6d4', '#6366f1', '#f59e0b', '#10b981', '#ef4444'];
                        return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                      })}
                    </Pie>
                  </RePieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-3 text-[10px] font-semibold mt-2">
                {(adminAnalytics?.internshipProgressDistribution || []).map((entry: any, idx: number) => {
                  const colors = ['#06b6d4', '#6366f1', '#f59e0b', '#10b981', '#ef4444'];
                  return (
                    <span key={entry.name} className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }} />
                      {entry.name}: {entry.value}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Chart 7: Certificate Issuance Trend */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="chart-certificate-trend">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <Award className="h-4.5 w-4.5 text-yellow-600" />
                <span>7. Certificate Issuance Trend</span>
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ReLineChart data={adminAnalytics?.certificateIssuanceTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} />
                  </ReLineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 8: Monthly Activity Report */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between md:col-span-2" id="chart-monthly-activity">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <TrendingUp className="h-4.5 w-4.5 text-brand-600" />
                <span>8. Monthly Activity Report (Syllabus Actions)</span>
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={adminAnalytics?.monthlyActivityReport || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 9, fontWeight: 'bold' }} />
                    <Bar dataKey="submissions" fill="#4f46e5" name="Assignments Submitted" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="quizAttempts" fill="#f59e0b" name="Quizzes Completed" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="attendanceLogs" fill="#10b981" name="Attendance Logs" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Recent LMS Core Activities Feed */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100" id="recent-activities-feed">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
              <Calendar className="h-4.5 w-4.5 text-brand-600" />
              <span>Latest LMS Activities Feed</span>
            </h3>
            <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-2">
              {(adminAnalytics?.recentActivities || []).map((act: any, idx: number) => (
                <div key={idx} className="flex items-start justify-between text-xs border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <span className="p-1.5 bg-slate-100 rounded-lg text-slate-600 shrink-0 mt-0.5 font-bold">
                      {act.type.toUpperCase().substring(0, 4)}
                    </span>
                    <div>
                      <h4 className="font-bold text-slate-800">{act.title}</h4>
                      <p className="text-[11px] text-slate-400 font-medium">{act.desc}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {new Date(act.date).toLocaleDateString()}
                  </span>
                </div>
              ))}
              {(!adminAnalytics?.recentActivities || adminAnalytics.recentActivities.length === 0) && (
                <p className="text-center py-6 text-slate-400 font-semibold">No recent activity found.</p>
              )}
            </div>
          </div>

        </div>
      ) : (
        // TAB 2: ADVANCED ENTERPRISE PROGRESS LEDGER
        <div className="space-y-6">
          
          {/* Advanced Multi-Filters Control Panel */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="advanced-filters-panel">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <ArrowUpDown className="h-4 w-4 text-brand-600" />
                <span>Advanced Reports Audit Panel</span>
              </span>
              <button
                onClick={resetAllFilters}
                className="text-xs text-brand-600 hover:text-brand-800 font-bold transition-all cursor-pointer flex items-center gap-1"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Clear All
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold">
              
              {/* Date Filters */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-slate-50 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-slate-50 font-medium"
                />
              </div>

              {/* Course Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Course Syllabus</label>
                <select
                  value={filterCourse}
                  onChange={(e) => setFilterCourse(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
                >
                  <option value="All">All Active Courses</option>
                  {uniqueCourses.map(title => (
                    <option key={title} value={title}>{title}</option>
                  ))}
                </select>
              </div>

              {/* Trainer Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Assigned Trainer</label>
                <select
                  value={filterTrainer}
                  onChange={(e) => setFilterTrainer(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
                >
                  <option value="All">All Instructors</option>
                  {uniqueTrainers.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Student Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Trainee Profile</label>
                <select
                  value={filterStudent}
                  onChange={(e) => setFilterStudent(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
                >
                  <option value="All">All Students</option>
                  {uniqueStudents.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Department Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Department</label>
                <select
                  value={filterDepartment}
                  onChange={(e) => setFilterDepartment(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
                >
                  <option value="All">All Departments</option>
                  {uniqueDepartments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              {/* Internship Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Placement Status</label>
                <select
                  value={filterInternship}
                  onChange={(e) => setFilterInternship(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
                >
                  <option value="All">All Placements</option>
                  {uniqueInternships.map(intern => (
                    <option key={intern} value={intern}>{intern}</option>
                  ))}
                </select>
              </div>

              {/* Certificate Status Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider">Certificate Status</label>
                <select
                  value={filterCertStatus}
                  onChange={(e) => setFilterCertStatus(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Issued">Issued</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-100">
              {/* Search Bar */}
              <div className="relative flex-1 w-full max-w-md">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search students, emails, trainers, certificates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl w-full text-xs font-semibold outline-none bg-slate-50 focus:ring-1 focus:ring-brand-500"
                />
              </div>

              {/* Multi-Format Export Buttons */}
              <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
                <button
                  onClick={exportProgressToPDF}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow cursor-pointer transition-colors"
                  id="btn-export-pdf"
                >
                  <FileText className="h-4 w-4" /> Export PDF Report
                </button>
                <button
                  onClick={exportProgressToCSV}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow cursor-pointer transition-colors"
                  id="btn-export-csv"
                >
                  <Download className="h-4 w-4" /> Export Spreadsheet CSV
                </button>
              </div>
            </div>
          </div>

          {/* Main ledger table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <th className="px-6 py-4">Student Profile</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">Course Name</th>
                    <th className="px-6 py-4">Syllabus Completion</th>
                    <th className="px-6 py-4">Lecture Watch Rate</th>
                    <th className="px-6 py-4">Submitted Assignments</th>
                    <th className="px-6 py-4">Attendance Rate</th>
                    <th className="px-6 py-4">Milestone Certificate</th>
                    <th className="px-6 py-4 text-right">Expansion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredProgressReports.map((record, idx) => {
                    const rowKey = `${record.studentId}-${record.courseId}-${idx}`;
                    const isExpanded = expandedRowKey === rowKey;
                    
                    return (
                      <React.Fragment key={rowKey}>
                        <tr
                          onClick={() => setExpandedRowKey(isExpanded ? null : rowKey)}
                          className={`hover:bg-slate-50/45 cursor-pointer transition-colors ${isExpanded ? 'bg-indigo-50/15' : ''}`}
                        >
                          <td className="px-6 py-4 flex items-center gap-2.5">
                            <div className="h-8.5 w-8.5 rounded-full bg-slate-100 text-slate-700 font-extrabold flex items-center justify-center uppercase border border-slate-200">
                              {record.studentName.charAt(0)}
                            </div>
                            <div>
                              <strong className="text-slate-900 font-bold block text-xs">{record.studentName}</strong>
                              <span className="text-[9px] text-slate-400 font-mono block">{record.studentEmail}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded font-bold text-[10px] uppercase">{record.studentDepartment || 'IT'}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold text-[10px]">{record.courseTitle}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden shrink-0">
                                <div className="bg-brand-600 h-full rounded-full" style={{ width: `${record.overallProgress}%` }} />
                              </div>
                              <span className="font-mono font-bold text-slate-900">{record.overallProgress}%</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono font-semibold">
                            {record.completedVideosCount} Completed
                          </td>
                          <td className="px-6 py-4 font-mono font-semibold">
                            {record.completedAssignmentsCount} Submitted
                          </td>
                          <td className="px-6 py-4 font-mono font-bold text-slate-800">
                            {record.attendancePercentage}%
                          </td>
                          <td className="px-6 py-4">
                            {record.hasCertificate ? (
                              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-bold border border-amber-100 text-[10px]">
                                <Award className="h-3.5 w-3.5" /> Issued
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Not issued</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button className="p-1 rounded hover:bg-slate-100 text-slate-500">
                              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                          </td>
                        </tr>

                        {/* Expansion Panel */}
                        <AnimatePresence>
                          {isExpanded && (
                            <tr>
                              <td colSpan={9} className="bg-slate-50/50 p-6 border-t border-b border-slate-100">
                                <motion.div
                                  initial={{ opacity: 0, y: -8 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -8 }}
                                  className="grid grid-cols-1 md:grid-cols-3 gap-6"
                                >
                                  {/* Section 1: Lectures watch rate */}
                                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                    <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                      <Play className="h-4 w-4 text-brand-600 fill-brand-600" />
                                      <span>Lectures Breakdown</span>
                                    </h4>
                                    <div className="space-y-1 max-h-[140px] overflow-y-auto">
                                      {record.completedVideos.map((v: any, vIdx: number) => (
                                        <div key={v._id || `cv-${vIdx}`} className="text-[11px] text-slate-700 font-medium">✓ Watch Completed: <span className="font-bold">{v.title}</span></div>
                                      ))}
                                      {record.pendingVideos.map((v: any, vIdx: number) => (
                                        <div key={v._id || `pv-${vIdx}`} className="text-[11px] text-slate-400 font-medium font-semibold">⏱ Remaining: {v.title}</div>
                                      ))}
                                      {record.completedVideos.length === 0 && record.pendingVideos.length === 0 && (
                                        <div className="text-[10px] text-slate-400 italic">No syllabus videos uploaded.</div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Section 2: Assignment evaluation */}
                                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                    <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                      <ClipboardList className="h-4 w-4 text-indigo-600" />
                                      <span>Submitted Assignments</span>
                                    </h4>
                                    <div className="space-y-1 max-h-[140px] overflow-y-auto">
                                      {record.completedAssignments.map((a: any, aIdx: number) => (
                                        <div key={a._id || `ca-${aIdx}`} className="text-[11px] text-slate-700 font-medium">✓ Submitted: <span className="font-bold">{a.title}</span></div>
                                      ))}
                                      {record.pendingAssignments.map((a: any, aIdx: number) => (
                                        <div key={a._id || `pa-${aIdx}`} className="text-[11px] text-slate-400 font-medium font-semibold">⏱ Pending submission: {a.title}</div>
                                      ))}
                                      {record.completedAssignments.length === 0 && record.pendingAssignments.length === 0 && (
                                        <div className="text-[10px] text-slate-400 italic">No course assignments assigned.</div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Section 3: Quiz details & placement milestones */}
                                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between">
                                    <div>
                                      <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                        <CheckSquare className="h-4 w-4 text-emerald-600" />
                                        <span>Quizzes & Placements</span>
                                      </h4>
                                      <div className="space-y-1.5 mb-3 max-h-[80px] overflow-y-auto">
                                        {record.quizScores.map((score: any, sIdx: number) => (
                                          <div key={score.testId || `score-${sIdx}`} className="flex justify-between font-mono text-[10px]">
                                            <span className="font-semibold text-slate-500 truncate max-w-[120px]">{score.title}</span>
                                            <span className="font-bold text-brand-600">{score.score}/{score.totalQuestions} ({score.percentage}%)</span>
                                          </div>
                                        ))}
                                        {(!record.quizScores || record.quizScores.length === 0) && (
                                          <div className="text-[10px] text-slate-400 italic">No quizzes attempted yet.</div>
                                        )}
                                      </div>
                                    </div>

                                    <div className="pt-2 border-t border-slate-50 flex items-center justify-between text-[11px]">
                                      <span className="text-slate-400 font-bold uppercase text-[9px]">Placement Mentorship:</span>
                                      <span className="font-bold text-indigo-600 font-mono">
                                        {record.internshipTitle ? `${record.internshipTitle} (${record.internshipProgress}%)` : 'Not Enrolled'}
                                      </span>
                                    </div>
                                  </div>

                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    );
                  })}
                  {filteredProgressReports.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-16 text-center text-slate-400 font-semibold bg-white rounded-b-2xl">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <ShieldAlert className="h-8 w-8 text-slate-300" />
                          <span className="text-sm text-slate-500">No student progress reports matched the selected filters.</span>
                          <button
                            onClick={resetAllFilters}
                            className="text-xs text-brand-600 hover:underline font-bold transition-all"
                          >
                            Reset filters and search query
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {activeTab === 'classroom' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b pb-4 mb-4 gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider flex items-center gap-2">
                  <Video className="h-5 w-5 text-indigo-600" />
                  Real-Time Classroom Reports & Ledger
                </h3>
                <p className="text-[10px] text-slate-500 mt-1">
                  Monitor live attendee durations, participation grades, early exits, and syllabus session completion metrics.
                </p>
              </div>

              {/* Sub-tab selection */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  onClick={() => setClassroomSubTab('attendance')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    classroomSubTab === 'attendance' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Attendance Ledger
                </button>
                <button
                  onClick={() => setClassroomSubTab('participation')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    classroomSubTab === 'participation' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Student Participation
                </button>
                <button
                  onClick={() => setClassroomSubTab('completion')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    classroomSubTab === 'completion' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Course Completion
                </button>
              </div>
            </div>

            {/* Attendance subtab */}
            {classroomSubTab === 'attendance' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-slate-800 uppercase">Live Session Access Log</h4>
                  <button
                    onClick={() => {
                      const data = classroomReport?.sessionAttendanceReport || [];
                      let csv = "Student Name,Student Email,Join Time,Left Time,Minutes,Percentage,Early Exit,Status\n";
                      data.forEach((r: any) => {
                        csv += `"${r.studentName || ''}","${r.studentEmail || ''}","${r.joinTime || ''}","${r.leftTime || ''}",${r.durationMinutes || 0},${r.attendancePercentage || 0},${r.earlyExit ? 'Yes' : 'No'},"${r.status || ''}"\n`;
                      });
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const link = document.createElement("a");
                      link.href = URL.createObjectURL(blob);
                      link.setAttribute("download", "classroom_attendance_report.csv");
                      link.click();
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg transition-all cursor-pointer shadow-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Attendance CSV
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase">
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4">Join Time</th>
                        <th className="py-3 px-4">Exit Time</th>
                        <th className="py-3 px-4 text-center">Minutes</th>
                        <th className="py-3 px-4 text-center">Attendance %</th>
                        <th className="py-3 px-4 text-center">Early Exit</th>
                        <th className="py-3 px-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(classroomReport?.sessionAttendanceReport || []).map((r: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3 px-4">
                            <strong className="text-slate-900 block">{r.studentName}</strong>
                            <span className="text-[9px] text-slate-400 font-medium">{r.studentEmail}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{r.joinTime || 'N/A'}</td>
                          <td className="py-3 px-4 text-slate-600">{r.leftTime || 'N/A'}</td>
                          <td className="py-3 px-4 text-center font-semibold text-slate-700">{r.durationMinutes || 0}m</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-bold px-1.5 py-0.5 rounded ${
                              r.attendancePercentage >= 80 ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50'
                            }`}>{r.attendancePercentage || 0}%</span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {r.earlyExit ? (
                              <span className="bg-rose-100 text-rose-800 text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full">Yes</span>
                            ) : (
                              <span className="bg-slate-100 text-slate-500 text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full">No</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-extrabold text-[9px] uppercase ${
                              r.status === 'Present' ? 'text-emerald-600' : 'text-rose-500'
                            }`}>{r.status}</span>
                          </td>
                        </tr>
                      ))}
                      {(!classroomReport?.sessionAttendanceReport || classroomReport.sessionAttendanceReport.length === 0) && (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">No live attendance log entries recorded yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Participation subtab */}
            {classroomSubTab === 'participation' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-slate-800 uppercase">Academy Student Engagement Index</h4>
                  <button
                    onClick={() => {
                      const data = classroomReport?.participationReport || [];
                      let csv = "Student Name,Student Email,Sessions Attended,Average Attendance Percentage,Early Exits Count\n";
                      data.forEach((r: any) => {
                        csv += `"${r.studentName || ''}","${r.studentEmail || ''}",${r.totalSessionsJoined || 0},${r.avgAttendancePercentage || 0},${r.earlyExitsCount || 0}\n`;
                      });
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const link = document.createElement("a");
                      link.href = URL.createObjectURL(blob);
                      link.setAttribute("download", "classroom_participation_report.csv");
                      link.click();
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg transition-all cursor-pointer shadow-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Engagement CSV
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase">
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4 text-center">Classes Attended</th>
                        <th className="py-3 px-4 text-center">Avg Presence %</th>
                        <th className="py-3 px-4 text-center">Early Exit Alerts</th>
                        <th className="py-3 px-4 text-center">Engagement Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(classroomReport?.participationReport || []).map((r: any, idx: number) => {
                        const score = r.avgAttendancePercentage || 0;
                        let rating = 'Exceptional';
                        let ratingColor = 'text-emerald-600 bg-emerald-50';
                        if (score < 50) {
                          rating = 'Critical Concern';
                          ratingColor = 'text-rose-600 bg-rose-50';
                        } else if (score < 80) {
                          rating = 'Moderate';
                          ratingColor = 'text-amber-600 bg-amber-50';
                        }
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3 px-4">
                              <strong className="text-slate-900 block">{r.studentName}</strong>
                              <span className="text-[9px] text-slate-400 font-medium">{r.studentEmail}</span>
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-slate-700">{r.totalSessionsJoined} classes</td>
                            <td className="py-3 px-4 text-center font-bold text-indigo-600">{score}%</td>
                            <td className="py-3 px-4 text-center">
                              {r.earlyExitsCount > 0 ? (
                                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">{r.earlyExitsCount} exits</span>
                              ) : (
                                <span className="text-slate-400 font-medium">None</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${ratingColor}`}>
                                {rating}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {(!classroomReport?.participationReport || classroomReport.participationReport.length === 0) && (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">No participation analytics generated yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Completion rates subtab */}
            {classroomSubTab === 'completion' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-slate-800 uppercase">Syllabus Class Completion Ledger</h4>
                  <button
                    onClick={() => {
                      const data = classroomReport?.completionReport || [];
                      let csv = "Student Name,Student Email,Department,Workshop Title,Total Completed,Attended,Completion Rate\n";
                      data.forEach((r: any) => {
                        csv += `"${r.studentName || ''}","${r.studentEmail || ''}","${r.studentDepartment || ''}","${r.workshopTitle || ''}",${r.totalCompletedSessions || 0},${r.attendedSessionsCount || 0},${r.completionPercentage || 0}\n`;
                      });
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const link = document.createElement("a");
                      link.href = URL.createObjectURL(blob);
                      link.setAttribute("download", "classroom_completion_report.csv");
                      link.click();
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg transition-all cursor-pointer shadow-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Completion CSV
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase">
                        <th className="py-3 px-4">Student / Department</th>
                        <th className="py-3 px-4">Workshop Course</th>
                        <th className="py-3 px-4 text-center">Sessions Held</th>
                        <th className="py-3 px-4 text-center">Sessions Attended</th>
                        <th className="py-3 px-4 text-center">Completion Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(classroomReport?.completionReport || []).map((r: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3 px-4">
                            <strong className="text-slate-900 block">{r.studentName}</strong>
                            <span className="text-[9px] text-slate-400 font-medium uppercase">{r.studentDepartment || 'IT Department'}</span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{r.workshopTitle}</td>
                          <td className="py-3 px-4 text-center text-slate-500 font-semibold">{r.totalCompletedSessions} lectures</td>
                          <td className="py-3 px-4 text-center text-slate-600 font-semibold">{r.attendedSessionsCount} attended</td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <span className="font-extrabold text-slate-900">{r.completionPercentage}%</span>
                              <div className="w-12 bg-slate-200 h-1.5 rounded-full overflow-hidden shrink-0">
                                <div className="bg-indigo-600 h-full" style={{ width: `${r.completionPercentage}%` }}></div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(!classroomReport?.completionReport || classroomReport.completionReport.length === 0) && (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">No completion statistics processed yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
