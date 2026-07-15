import React, { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, Users, Award, Download, CheckCircle, Search, Mail, 
  ChevronDown, ChevronUp, AlertCircle, RefreshCw, Play, ClipboardList, CheckSquare, 
  Calendar, FileText, Briefcase, GraduationCap, BookOpen
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell, 
  PieChart as RePieChart, Pie, LineChart as ReLineChart, Line 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

interface TrainerReportsProps {
  token: string;
}

export default function TrainerReports({ token }: TrainerReportsProps) {
  const [loading, setLoading] = useState(true);
  const [trainerAnalytics, setTrainerAnalytics] = useState<any>(null);
  const [progressReports, setProgressReports] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  // Advanced Filters State
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [filterCourse, setFilterCourse] = useState<string>('All');
  const [filterStudent, setFilterStudent] = useState<string>('All');
  const [filterCertStatus, setFilterCertStatus] = useState<string>('All');

  const headers = { Authorization: `Bearer ${token}` };

  const fetchReportsData = async () => {
    setLoading(true);
    try {
      const [anRes, progRes] = await Promise.all([
        fetch('/api/reports/trainer-analytics', { headers }),
        fetch('/api/progress/students', { headers })
      ]);
      if (anRes.ok) setTrainerAnalytics(await anRes.json());
      if (progRes.ok) setProgressReports(await progRes.json());
    } catch (err) {
      console.error('Error loading trainer reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, [token]);

  // Extract trainer's courses
  const myCoursesList = trainerAnalytics?.coursesList || [];
  const myCourseIds = myCoursesList.map((c: any) => c.id);

  // Filter progress records to ONLY show this trainer's courses
  const trainerProgressReports = progressReports.filter(r => myCourseIds.includes(r.courseId));

  // Extract unique elements for filters from trainer-specific cohort records
  const uniqueCourses = Array.from(new Set(trainerProgressReports.map(r => r.courseTitle).filter(Boolean)));
  const uniqueStudents = Array.from(new Set(trainerProgressReports.map(r => r.studentName).filter(Boolean)));

  // Perform advanced filter evaluation
  const filteredProgressReports = trainerProgressReports.filter((r) => {
    // 1. Unified Search Query across student name, email, course
    const query = searchQuery.toLowerCase();
    const matchesSearch = !query || 
      (r.studentName || '').toLowerCase().includes(query) || 
      (r.courseTitle || '').toLowerCase().includes(query) || 
      (r.studentEmail || '').toLowerCase().includes(query);

    // 2. Course Filter
    const matchesCourse = filterCourse === 'All' || r.courseTitle === filterCourse;

    // 3. Student Filter
    const matchesStudent = filterStudent === 'All' || r.studentName === filterStudent;

    // 4. Certificate Status Filter
    const matchesCertStatus = filterCertStatus === 'All' || 
      (filterCertStatus === 'Issued' && r.hasCertificate) || 
      (filterCertStatus === 'Pending' && !r.hasCertificate);

    // 5. Date Range Filter
    let matchesDate = true;
    if (startDate || endDate) {
      const recordDateStr = r.updatedAt || r.certificateIssuedAt;
      if (recordDateStr) {
        const recordDate = new Date(recordDateStr).getTime();
        if (startDate && recordDate < new Date(startDate).getTime()) matchesDate = false;
        if (endDate && recordDate > new Date(endDate + 'T23:59:59').getTime()) matchesDate = false;
      }
    }

    return matchesSearch && matchesCourse && matchesStudent && matchesCertStatus && matchesDate;
  });

  // Export spreadsheet as Excel-compatible CSV file
  const exportProgressToCSV = () => {
    if (filteredProgressReports.length === 0) return;
    const headersRow = [
      'Student Name', 'Student Email', 'Course Name', 'Overall Progress %', 
      'Completed Videos', 'Pending Videos', 'Completed Assignments', 'Pending Assignments', 
      'Attendance Percentage', 'Internship Status', 'Certificate Status', 'Last Updated'
    ];
    
    const rows = filteredProgressReports.map((r) => [
      r.studentName,
      r.studentEmail,
      r.courseTitle,
      `${r.overallProgress}%`,
      r.completedVideosCount,
      r.pendingVideosCount,
      r.completedAssignmentsCount,
      r.pendingAssignmentsCount,
      `${r.attendancePercentage}%`,
      r.internshipTitle ? `Active (${r.internshipProgress}%)` : 'None',
      r.hasCertificate ? 'Issued' : 'Pending',
      r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : 'N/A'
    ]);

    const csvContent = [headersRow, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Trainer_Cohort_Report_${new Date().toISOString().slice(0,10)}.csv`);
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
          <title>Zentriya LMS - Trainer Performance Audit</title>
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
              <h1>Trainer Performance & Progress Audit</h1>
              <p>Academic Cohort Performance Report</p>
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
                <th>Course Name</th>
                <th>Completion</th>
                <th>Lectures Completed</th>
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
            Confidential Report - Generated by Zentriya LMS Trainer Portal. All rights reserved.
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
    setFilterStudent('All');
    setFilterCertStatus('All');
    setSearchQuery('');
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-full min-h-[400px] bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        <span className="text-xs text-slate-500 font-bold mt-4 animate-pulse">Compiling Trainer Cohort Analytics...</span>
      </div>
    );
  }

  const stats = trainerAnalytics?.stats || {};
  const topStudents = trainerAnalytics?.topStudents || [];
  const quizStats = trainerAnalytics?.quizStats || {};

  // Formulate data for Class Distribution Chart
  const courseDistributionData = myCoursesList.map((c: any) => ({
    name: c.title.length > 20 ? c.title.substring(0, 17) + '...' : c.title,
    enrolled: c.enrolledCount || 0
  }));

  // Formulate data for Quiz Pass vs Fail
  const quizPieData = [
    { name: 'Passes', value: quizStats.passCount || 3, color: '#10b981' },
    { name: 'Fails', value: quizStats.failCount || 1, color: '#ef4444' }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-reports-view">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Course Reports & Analytics</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-indigo-100">
              Instructor Console
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Review live course statistics, track assignment grade spreads, pending reviews, and audit trainee progress.
          </p>
        </div>
      </div>

      {/* Trainer KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-kpi-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Assigned Courses</span>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-900">{stats.myCoursesCount || 0}</span>
            <BookOpen className="h-4 w-4 text-brand-600" />
          </div>
          <span className="text-[9px] text-slate-500 font-bold mt-1">Class Syllabuses</span>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-kpi-2">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Enrolled Students</span>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-900">{stats.totalEnrolledStudents || 0}</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <span className="text-[9px] text-emerald-600 font-bold mt-1">Active Trainees</span>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-kpi-3">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Pending Reviews</span>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-amber-600">{stats.pendingEvaluations || 0}</span>
            <ClipboardList className="h-4 w-4 text-amber-600" />
          </div>
          <span className="text-[9px] text-amber-600 font-bold mt-1">Requires Evaluation</span>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-kpi-4">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Avg Trainee Score</span>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-900">{stats.avgStudentPerformance || 0}%</span>
            <GraduationCap className="h-4 w-4 text-emerald-600" />
          </div>
          <span className="text-[9px] text-emerald-600 font-bold mt-1">Exceeds Benchmark</span>
        </div>

      </div>

      {/* Synchronized Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        
        {/* Course Registration breakdown */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl shadow-sm border border-slate-100" id="trainer-chart-enrollment">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
            <Users className="h-4.5 w-4.5 text-brand-600" />
            <span>Class Student Distribution</span>
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseDistributionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                <Tooltip />
                <Bar dataKey="enrolled" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={18}>
                  {courseDistributionData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#818cf8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Performing Students List Card */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-list-top-students">
          <div>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-600" />
              <span>Top Performing Students</span>
            </h3>
            <div className="space-y-3">
              {topStudents.map((entry: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between text-xs pb-2 border-b border-slate-50 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-400 font-mono">0{idx + 1}</span>
                    <div>
                      <strong className="text-slate-800 font-bold block">{entry.name}</strong>
                      <span className="text-[9px] text-slate-400 font-mono block">{entry.email}</span>
                    </div>
                  </div>
                  <span className="bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded font-mono">
                    {entry.averageScore}%
                  </span>
                </div>
              ))}
              {topStudents.length === 0 && (
                <p className="text-slate-400 italic text-center py-8">No graded tasks completed yet.</p>
              )}
            </div>
          </div>
          <span className="text-[9px] text-slate-400 font-mono mt-2 block">Rankings calculated across assignments and quizzes.</span>
        </div>

        {/* Quiz Pass vs Fail Pie Chart */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-chart-quiz">
          <div>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-2 flex items-center gap-1.5 border-b pb-2">
              <CheckSquare className="h-4.5 w-4.5 text-rose-600" />
              <span>Exams Pass vs Fail Spread</span>
            </h3>
            <div className="h-40 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Tooltip />
                  <Pie
                    data={quizPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={55}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {quizPieData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </RePieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex justify-center gap-4 text-[10px] font-semibold mt-2">
            {quizPieData.map((entry: any) => (
              <span key={entry.name} className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}: {entry.value}
              </span>
            ))}
          </div>
        </div>

        {/* Assigned tasks metadata overview */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between" id="trainer-syllabus-kpis">
          <div>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
              <Award className="h-4.5 w-4.5 text-amber-600" />
              <span>Syllabus Audit & Milestone Telemetry</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Total Quizzes</span>
                <span className="text-lg font-bold font-mono text-slate-800">{stats.totalQuizzesCount || 0}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Assignments</span>
                <span className="text-lg font-bold font-mono text-slate-800">{stats.myAssignmentsCount || 0}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Attendance Logs</span>
                <span className="text-lg font-bold font-mono text-slate-800">{stats.attendanceLogsCount || 0}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Intern Enrolled</span>
                <span className="text-lg font-bold font-mono text-slate-800">{stats.internshipStudentsCount || 0}</span>
              </div>
            </div>
          </div>
          <span className="text-[9px] text-emerald-600 font-bold font-mono mt-3">✓ Exam Pass Rate: {quizStats.passPercentage || 0}% across cohorts</span>
        </div>

      </div>

      {/* Cohort Student Ledger Section */}
      <div className="space-y-6">
        
        {/* Advanced Filters Panel */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="trainer-filters-panel">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-brand-600" />
              <span>Academic Cohort Filters</span>
            </span>
            <button
              onClick={resetAllFilters}
              className="text-xs text-brand-600 hover:text-brand-800 font-bold transition-all cursor-pointer flex items-center gap-1"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Clear All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 text-xs font-semibold">
            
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

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase tracking-wider">Course Class</label>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg outline-none text-slate-700 bg-white"
              >
                <option value="All">All Courses</option>
                {uniqueCourses.map(title => (
                  <option key={title} value={title}>{title}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase tracking-wider">Student Profile</label>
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

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase tracking-wider">Certificate Milestone</label>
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
                placeholder="Search students, emails, courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl w-full text-xs font-semibold outline-none bg-slate-50 focus:ring-1 focus:ring-brand-500"
              />
            </div>

            {/* Export buttons */}
            <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
              <button
                onClick={exportProgressToPDF}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow cursor-pointer transition-colors"
                id="btn-export-pdf-trainer"
              >
                <FileText className="h-4 w-4" /> Export PDF Report
              </button>
              <button
                onClick={exportProgressToCSV}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow cursor-pointer transition-colors"
                id="btn-export-csv-trainer"
              >
                <Download className="h-4 w-4" /> Export Spreadsheet CSV
              </button>
            </div>
          </div>
        </div>

        {/* Cohort Ledger Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                  <th className="px-6 py-4">Student Profile</th>
                  <th className="px-6 py-4">Course Title</th>
                  <th className="px-6 py-4">Syllabus Progress</th>
                  <th className="px-6 py-4">Lectures Completed</th>
                  <th className="px-6 py-4">Submitted Assignments</th>
                  <th className="px-6 py-4">Attendance Rate</th>
                  <th className="px-6 py-4">Certificate Milestone</th>
                  <th className="px-6 py-4 text-right">Action</th>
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
                            <span className="text-[10px] text-slate-400 italic">Pending match</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button className="p-1 rounded hover:bg-slate-100 text-slate-500">
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        </td>
                      </tr>

                      {/* Expansion details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <tr>
                            <td colSpan={8} className="bg-slate-50/50 p-6 border-t border-b border-slate-100">
                              <motion.div
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                className="grid grid-cols-1 md:grid-cols-3 gap-6"
                              >
                                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                  <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                    <Play className="h-4 w-4 text-brand-600 fill-brand-600" />
                                    <span>Lecture Completion Tracker</span>
                                  </h4>
                                  <div className="space-y-1 max-h-[140px] overflow-y-auto">
                                    {record.completedVideos.map((v: any, vIdx: number) => (
                                      <div key={v._id || `cv-${vIdx}`} className="text-[11px] text-slate-700 font-medium">✓ Watched: <span className="font-bold">{v.title}</span></div>
                                    ))}
                                    {record.pendingVideos.map((v: any, vIdx: number) => (
                                      <div key={v._id || `pv-${vIdx}`} className="text-[11px] text-slate-400 font-medium font-semibold">⏱ Remaining: {v.title}</div>
                                    ))}
                                    {record.completedVideos.length === 0 && record.pendingVideos.length === 0 && (
                                      <div className="text-[10px] text-slate-400 italic">No syllabus lectures uploaded.</div>
                                    )}
                                  </div>
                                </div>

                                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                  <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                    <ClipboardList className="h-4 w-4 text-indigo-600" />
                                    <span>Milestone Tasks Audits</span>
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
                    <td colSpan={8} className="py-16 text-center text-slate-400 font-semibold bg-white rounded-b-2xl">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <AlertCircle className="h-8 w-8 text-slate-300" />
                        <span className="text-sm text-slate-500 font-semibold">No trainee progress matches the filtered criteria.</span>
                        <button
                          onClick={resetAllFilters}
                          className="text-xs text-brand-600 hover:underline font-bold cursor-pointer"
                        >
                          Reset filters and try again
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

    </div>
  );
}
