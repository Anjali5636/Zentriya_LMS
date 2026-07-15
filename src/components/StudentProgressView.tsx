import React, { useState, useEffect } from 'react';
import { 
  BarChart3, CheckCircle, Clock, BookOpen, AlertCircle, Award, 
  Calendar, CheckSquare, ClipboardList, Briefcase, Play, ChevronRight, 
  Download, FileText, RefreshCw, Star, TrendingUp, CalendarDays
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  PieChart as RePieChart, Pie 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

interface StudentProgressViewProps {
  token: string;
}

export default function StudentProgressView({ token }: StudentProgressViewProps) {
  const [coursesProgress, setCoursesProgress] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'tracking' | 'analytics'>('tracking');

  const headers = { Authorization: `Bearer ${token}` };

  const fetchProgress = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/progress/my', { headers });
      if (res.ok) {
        const data = await res.json();
        setCoursesProgress(data);
        if (data.length > 0 && !selectedCourseId) {
          setSelectedCourseId(data[0].courseId);
        }
      } else {
        setError('Failed to fetch progress metrics.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while communicating with the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, [token]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-full min-h-[400px] bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        <span className="text-xs text-slate-500 font-bold mt-4 animate-pulse">Gathering Your Academic Progress Data...</span>
      </div>
    );
  }

  if (error || coursesProgress.length === 0) {
    return (
      <div className="flex-1 p-8 bg-slate-50 font-sans">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-xl mx-auto text-center shadow-sm">
          <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-bounce" />
          <h2 className="text-base font-bold text-slate-900 font-display">No Course Enrolments Found</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You are currently not enrolled in any active course tracks. Join an educational stream to start compiling progress metrics.
          </p>
        </div>
      </div>
    );
  }

  const activeProgress = coursesProgress.find(p => p.courseId === selectedCourseId) || coursesProgress[0];

  // Radial configurations
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (activeProgress.overallProgress / 100) * circumference;

  // Formulate Chart 1: Progress rate comparison across all courses
  const progressChartData = coursesProgress.map(p => ({
    name: p.courseTitle.length > 15 ? p.courseTitle.substring(0, 12) + '...' : p.courseTitle,
    progress: p.overallProgress
  }));

  // Formulate Chart 2: Grade distribution
  const gradeDistributionData = [
    { name: 'Assignments Average', score: activeProgress.avgAssignmentScore || 0, fill: '#6366f1' },
    { name: 'Quizzes Average', score: activeProgress.avgQuizScore || 0, fill: '#f59e0b' },
    { name: 'Attendance Rate', score: activeProgress.attendancePercentage || 0, fill: '#10b981' }
  ];

  // Multi-format Student Export utilities
  const exportStudentTranscriptCSV = () => {
    const headersRow = [
      'Course Name', 'Overall Syllabus Progress %', 'Completed Lectures', 'Completed Assignments', 
      'Average Assignment Score %', 'Average Quiz Score %', 'Attendance Rate %', 'Certificate Status', 'Certificate ID'
    ];
    
    const rows = coursesProgress.map((p) => [
      p.courseTitle,
      `${p.overallProgress}%`,
      p.completedVideosCount,
      p.completedAssignmentsCount,
      `${p.avgAssignmentScore || 0}%`,
      `${p.avgQuizScore || 0}%`,
      `${p.attendancePercentage}%`,
      p.hasCertificate ? 'Issued' : 'Pending',
      p.certificateId || 'N/A'
    ]);

    const csvContent = [headersRow, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `My_Academic_Transcript_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportStudentTranscriptPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const rowsHtml = coursesProgress.map((p, idx) => `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;"><strong>${p.courseTitle}</strong></td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: bold; color: #4f46e5;">${p.overallProgress}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${p.completedVideosCount} completed</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${p.completedAssignmentsCount} submitted</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: bold;">${p.avgAssignmentScore || 0}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: bold;">${p.avgQuizScore || 0}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: bold;">${p.attendancePercentage}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <span style="padding: 2px 6px; border-radius: 9999px; font-weight: bold; font-size: 9px; 
            background-color: ${p.hasCertificate ? '#fef3c7' : '#f1f5f9'}; 
            color: ${p.hasCertificate ? '#d97706' : '#64748b'};">
            ${p.hasCertificate ? 'Issued' : 'Pending'}
          </span>
        </td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Zentriya LMS - Academic Transcript Overview</title>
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
              <h1>Academic Transcript & Performance Overview</h1>
              <p>Personal Learning Performance Report</p>
            </div>
            <div style="text-align: right;">
              <p style="font-weight: bold; color: #0f172a;">Zentriya Learning System</p>
              <p>Generated: ${new Date().toLocaleDateString()}</p>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Course track</th>
                <th>Syllabus Completion</th>
                <th>Lectures</th>
                <th>Assignments</th>
                <th>Avg Task Grade</th>
                <th>Avg Quiz Grade</th>
                <th>Attendance</th>
                <th>Certificate</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <div class="footer">
            Official Transcript - Generated by student credentials in Zentriya LMS Portal.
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

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-progress-view">
      
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>My Academic Progress & Reports</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-semibold border border-indigo-100">
              Personal Analytics
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor syllabus progression, grade averages, outstanding task deadlines, and certificate issuance records.
          </p>
        </div>

        {/* Toggle between tracking list and analytics dashboards */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-xl select-none">
            <button
              onClick={() => setActiveView('tracking')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'tracking' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Syllabus Tracking
            </button>
            <button
              onClick={() => setActiveView('analytics')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              id="btn-student-analytics"
            >
              My Analytics
            </button>
          </div>

          <button
            onClick={fetchProgress}
            className="p-2 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl shadow-sm transition-all cursor-pointer"
            title="Refresh reports in real-time"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {activeView === 'tracking' ? (
        // VIEW 1: TRADITIONAL SYLLABUS TRACKING LEDGER
        <div className="space-y-6">
          
          {/* Syllabus Switcher (only show when multiple course enrollments exist) */}
          {coursesProgress.length > 1 && (
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between select-none">
              <span className="text-xs text-slate-400 font-bold uppercase">Assigned Course Track:</span>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="text-xs text-slate-800 font-bold border rounded-lg p-2 bg-slate-50 outline-none cursor-pointer focus:ring-1 focus:ring-brand-500"
              >
                {coursesProgress.map((p) => (
                  <option key={p.courseId} value={p.courseId}>{p.courseTitle}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Radial Completion Index */}
            <div className="lg:col-span-1 space-y-6">
              
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center">
                <h3 className="text-xs font-bold text-slate-500 font-display uppercase tracking-wider mb-6">
                  Course Completion Index
                </h3>
                
                <div className="relative h-32 w-32 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      className="stroke-slate-100"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      className="stroke-brand-600 transition-all duration-1000 ease-out"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-2xl font-extrabold text-slate-900 font-display">
                      {activeProgress.overallProgress}%
                    </span>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                      Complete
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 font-semibold mt-6 max-w-xs leading-normal">
                  Weighted syllabus calculations include lectures (30%), assignments (30%), quizzes (20%), and attendance (20%).
                </p>
              </div>

              {/* Attendance and Internship summary counts */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance</span>
                  <strong className="text-xl font-extrabold text-slate-900 mt-1 block font-mono">{activeProgress.attendancePercentage}%</strong>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${activeProgress.attendancePercentage}%` }} />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Placement progress</span>
                  <strong className="text-xl font-extrabold text-slate-900 mt-1 block font-mono">{activeProgress.internshipProgress}%</strong>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${activeProgress.internshipProgress}%` }} />
                  </div>
                </div>
              </div>

              {/* Certificate Award Milestone */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4 flex items-center justify-between">
                  <span>Certificate Milestone</span>
                  <Award className="h-4.5 w-4.5 text-amber-500" />
                </h3>
                {activeProgress.hasCertificate ? (
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-lg shrink-0">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <strong className="text-xs font-bold text-slate-900 block">Milestone Credential Issued!</strong>
                      <span className="text-[10px] font-mono text-amber-700 block mt-0.5">{activeProgress.certificateId}</span>
                      <span className="text-[10px] text-slate-500 block mt-1">Audit Grade: <span className="font-bold text-slate-800">{activeProgress.certificateGrade}</span></span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-400">
                    <Award className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                    <span className="text-xs font-medium block text-slate-500">Certificate Pending</span>
                    <span className="text-[10px] text-slate-400 block mt-1 leading-normal">
                      Complete course syllabus activities, tasks, and assessments to unlock.
                    </span>
                  </div>
                )}
              </div>

            </div>

            {/* Right Columns: Video lectures and assignment submissions */}
            <div className="lg:col-span-2 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Videos tracking card */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider flex items-center gap-1.5">
                      <Play className="h-4 w-4 text-brand-600 fill-brand-600" />
                      <span>Lecture Videos</span>
                    </h4>
                    <span className="text-[10px] bg-slate-50 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
                      {activeProgress.completedVideosCount} / {activeProgress.completedVideosCount + activeProgress.pendingVideosCount} Done
                    </span>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                      <span>WATCH COMPLETED</span>
                      <span>{Math.round((activeProgress.completedVideosCount / (activeProgress.completedVideosCount + activeProgress.pendingVideosCount || 1)) * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-brand-600 h-full rounded-full transition-all duration-700" 
                        style={{ width: `${(activeProgress.completedVideosCount / (activeProgress.completedVideosCount + activeProgress.pendingVideosCount || 1)) * 100}%` }} 
                      />
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {activeProgress.completedVideos.map((v: any, idx: number) => (
                      <div key={v._id || idx} className="p-2 bg-emerald-50/55 border border-emerald-100/60 rounded-lg flex items-center justify-between text-xs font-medium">
                        <span className="text-slate-800 truncate pr-2">✓ {v.title}</span>
                        <span className="text-[9px] text-emerald-600 font-mono shrink-0">Watched</span>
                      </div>
                    ))}
                    {activeProgress.pendingVideos.map((v: any, idx: number) => (
                      <div key={v._id || idx} className="p-2 bg-slate-55 border border-slate-100 rounded-lg flex items-center justify-between text-xs font-medium">
                        <span className="text-slate-500 truncate pr-2">⏱ {v.title}</span>
                        <span className="text-[9px] text-slate-400 font-mono shrink-0">Remaining</span>
                      </div>
                    ))}
                    {activeProgress.completedVideos.length === 0 && activeProgress.pendingVideos.length === 0 && (
                      <div className="py-8 text-center text-slate-400 text-xs font-semibold">No lectures in this course syllabus.</div>
                    )}
                  </div>
                </div>

                {/* Assignments tracking card */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardList className="h-4 w-4 text-indigo-600" />
                      <span>Assignments</span>
                    </h4>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono font-bold">
                      {activeProgress.completedAssignmentsCount} / {activeProgress.completedAssignmentsCount + activeProgress.pendingAssignmentsCount} Submitted
                    </span>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                      <span>SUBMISSION RATE</span>
                      <span>{Math.round((activeProgress.completedAssignmentsCount / (activeProgress.completedAssignmentsCount + activeProgress.pendingAssignmentsCount || 1)) * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-indigo-600 h-full rounded-full transition-all duration-700" 
                        style={{ width: `${(activeProgress.completedAssignmentsCount / (activeProgress.completedAssignmentsCount + activeProgress.pendingAssignmentsCount || 1)) * 100}%` }} 
                      />
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {activeProgress.completedAssignments.map((a: any, idx: number) => (
                      <div key={a._id || idx} className="p-2 bg-emerald-50/55 border border-emerald-100/60 rounded-lg flex items-center justify-between text-xs font-medium">
                        <span className="text-slate-800 truncate pr-2">✓ {a.title}</span>
                        <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-mono font-bold shrink-0">Sent</span>
                      </div>
                    ))}
                    {activeProgress.pendingAssignments.map((a: any, idx: number) => (
                      <div key={a._id || idx} className="p-2 bg-rose-50/30 border border-rose-100/50 rounded-lg flex items-center justify-between text-xs font-medium">
                        <span className="text-rose-950 truncate pr-2">⏱ {a.title}</span>
                        <span className="text-[9px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-mono font-bold shrink-0">Pending</span>
                      </div>
                    ))}
                    {activeProgress.completedAssignments.length === 0 && activeProgress.pendingAssignments.length === 0 && (
                      <div className="py-8 text-center text-slate-400 text-xs font-semibold">No assignments in this course.</div>
                    )}
                  </div>
                </div>

              </div>

              {/* Quiz Exam performance ledger */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4 flex items-center gap-1.5">
                  <CheckSquare className="h-4.5 w-4.5 text-brand-600" />
                  <span>Assessment & Quiz Results</span>
                </h3>
                {activeProgress.quizScores && activeProgress.quizScores.length > 0 ? (
                  <div className="overflow-x-auto text-xs font-medium">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-slate-400 font-bold border-b border-slate-100">
                          <th className="pb-2">Quiz Module</th>
                          <th className="pb-2 text-center">Score Ratio</th>
                          <th className="pb-2 text-right">Grade Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {activeProgress.quizScores.map((score: any) => (
                          <tr key={score.testId} className="text-slate-700">
                            <td className="py-2.5 text-slate-900 font-bold">{score.title}</td>
                            <td className="py-2.5 text-center font-mono font-bold">{score.score} / {score.totalQuestions}</td>
                            <td className="py-2.5 text-right font-mono font-extrabold text-brand-600">{score.percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400">
                    <CheckSquare className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                    <span className="text-xs font-medium text-slate-500 block">No Quiz Logs Found</span>
                    <span className="text-[10px] text-slate-400 block mt-1">Attempt exams inside the Tests panel to generate results.</span>
                  </div>
                )}
              </div>

              {/* Course timeline */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
                  Overall Activity Timeline
                </h3>
                {activeProgress.activities && activeProgress.activities.length > 0 ? (
                  <div className="relative border-l border-slate-100 pl-4 ml-2.5 space-y-4">
                    {activeProgress.activities.map((act: any, idx: number) => (
                      <div key={act.date || idx} className="relative">
                        <div className="absolute -left-[21px] mt-1 h-3.5 w-3.5 rounded-full bg-white border-2 border-brand-500 flex items-center justify-center">
                          <div className="h-1 w-1 bg-brand-500 rounded-full" />
                        </div>
                        <div>
                          <span className="text-[10px] font-semibold text-slate-400 block font-mono">{new Date(act.date).toLocaleDateString()}</span>
                          <p className="text-xs font-bold text-slate-800 leading-normal mt-0.5">{act.title}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs font-medium">
                    No academic action logs found yet. Watch lectures and submit tasks to complete logs.
                  </div>
                )}
              </div>

            </div>

          </div>

        </div>
      ) : (
        // VIEW 2: ENTERPRISE ANALYTICS & COGNITIVE DASHBOARD
        <div className="space-y-6">
          
          {/* Export Transcript control banner */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="h-4.5 w-4.5 text-brand-600" />
                <span>Executive Transcript Controls</span>
              </h3>
              <p className="text-[11px] text-slate-400 font-medium mt-1">Download certified performance ledger containing weighted syllabus progress index.</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                onClick={exportStudentTranscriptPDF}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow cursor-pointer transition-colors"
                id="btn-student-pdf"
              >
                <FileText className="h-4 w-4" /> Export certified PDF
              </button>
              <button
                onClick={exportStudentTranscriptCSV}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow cursor-pointer transition-colors"
                id="btn-student-csv"
              >
                <Download className="h-4 w-4" /> Export Spreadsheet CSV
              </button>
            </div>
          </div>

          {/* Academic KPIs overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="student-kpi-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Average Quiz Score</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{activeProgress.avgQuizScore || 0}%</span>
                <CheckSquare className="h-4 w-4 text-amber-500" />
              </div>
              <span className="text-[9px] text-emerald-600 font-bold mt-1">Exceeds passing mark</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="student-kpi-2">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Average Task Grade</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{activeProgress.avgAssignmentScore || 0}%</span>
                <ClipboardList className="h-4 w-4 text-indigo-500" />
              </div>
              <span className="text-[9px] text-slate-500 font-bold mt-1">Assigned assignments</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="student-kpi-3">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Lectures Watched</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">
                  {Math.round((activeProgress.completedVideosCount / (activeProgress.completedVideosCount + activeProgress.pendingVideosCount || 1)) * 100)}%
                </span>
                <Play className="h-4 w-4 text-brand-600" />
              </div>
              <span className="text-[9px] text-brand-600 font-bold mt-1">{activeProgress.completedVideosCount} completed videos</span>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between" id="student-kpi-4">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Total Course Tracks</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-slate-900">{coursesProgress.length} Enrolled</span>
                <BookOpen className="h-4 w-4 text-emerald-500" />
              </div>
              <span className="text-[9px] text-emerald-600 font-bold mt-1">Active syllabus links</span>
            </div>

          </div>

          {/* Recharts Visualizations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Chart 1: Syllabus completion progress comparison across enrolled tracks */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100" id="student-chart-1">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <BookOpen className="h-4.5 w-4.5 text-indigo-600" />
                <span>My Syllabus Progress Comparison</span>
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progressChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} unit="%" />
                    <Tooltip />
                    <Bar dataKey="progress" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={16}>
                      {progressChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#818cf8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Student grade average rate side by side comparison */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100" id="student-chart-2">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b pb-2">
                <TrendingUp className="h-4.5 w-4.5 text-brand-600" />
                <span>Selected Course Performance Spread</span>
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gradeDistributionData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} unit="%" />
                    <Tooltip />
                    <Bar dataKey="score" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20}>
                      {gradeDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Interactive Upcoming Task Deadlines Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm" id="student-deadlines">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4 flex items-center gap-1.5">
              <CalendarDays className="h-4.5 w-4.5 text-rose-600" />
              <span>Outstanding Task Deadlines Audit</span>
            </h3>
            <div className="space-y-3 max-h-[220px] overflow-y-auto">
              {(activeProgress.upcomingDeadlines || []).map((dl: any, idx: number) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between border border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className={`p-1.5 rounded-lg font-bold uppercase text-[9px] shrink-0 ${
                      dl.type === 'assignment' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                    }`}>
                      {dl.type}
                    </span>
                    <div>
                      <strong className="text-xs font-bold text-slate-800 block">{dl.title}</strong>
                      <span className="text-[10px] text-slate-400 font-medium block mt-0.5">Due Date: {dl.dueDate}</span>
                    </div>
                  </div>
                  
                  <div className="text-right shrink-0">
                    <span className={`font-mono font-bold text-xs block ${dl.daysLeft <= 3 ? 'text-rose-600' : 'text-slate-600'}`}>
                      {dl.daysLeft === 0 ? 'Due Today!' : `${dl.daysLeft} days remaining`}
                    </span>
                  </div>
                </div>
              ))}
              {(!activeProgress.upcomingDeadlines || activeProgress.upcomingDeadlines.length === 0) && (
                <div className="p-4 bg-emerald-50/50 border border-emerald-100/60 rounded-xl flex items-center gap-2.5">
                  <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span className="text-xs text-emerald-800 font-bold">Excellent! You have completed all course syllabus assignments and quiz exams.</span>
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
