import React, { useState, useEffect } from 'react';
import { 
  Star, Search, Mail, BookOpen, Clock, Play, ClipboardList, 
  CheckSquare, Award, Briefcase, ChevronDown, ChevronUp, RefreshCw, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TrainerPerformanceProps {
  token: string;
}

export default function TrainerPerformance({ token }: TrainerPerformanceProps) {
  const [reports, setReports] = useState<any[]>([]);
  const [courses, setCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('All');
  const [selectedTier, setSelectedTier] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Internship update states
  const [updatingInternshipId, setUpdatingInternshipId] = useState<string | null>(null);
  const [internshipStatus, setInternshipStatus] = useState<string>('');
  const [internshipProgressValue, setInternshipProgressValue] = useState<number>(0);

  const headers = { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/progress/students', { headers });
      if (res.ok) {
        const data = await res.json();
        setReports(data);
        
        // Extract unique courses
        const uniqueCourses: string[] = Array.from(new Set(data.map((r: any) => r.courseTitle)));
        setCourses(uniqueCourses);
      } else {
        setError('Failed to fetch student progress reports.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while communicating with the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Handle updating internship application
  const handleUpdateInternship = async (appId: string, studentId: string) => {
    try {
      setUpdatingInternshipId(appId);
      const res = await fetch(`/api/internships/applications/${appId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          status: internshipStatus,
          progress: internshipProgressValue
        })
      });
      if (res.ok) {
        // Refresh data to show changes
        const updatedRes = await fetch('/api/progress/students', { headers });
        if (updatedRes.ok) {
          const freshData = await updatedRes.json();
          setReports(freshData);
        }
      } else {
        alert('Failed to update internship progress.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while updating the internship record.');
    } finally {
      setUpdatingInternshipId(null);
    }
  };

  // Setup initial values when expanding row
  const toggleRow = (record: any) => {
    const isExpanded = expandedStudentId === `${record.studentId}-${record.courseId}`;
    if (!isExpanded) {
      setExpandedStudentId(`${record.studentId}-${record.courseId}`);
      if (record.internshipApp) {
        setInternshipStatus(record.internshipApp.status);
        setInternshipProgressValue(record.internshipApp.progress);
      }
    } else {
      setExpandedStudentId(null);
    }
  };

  // Filter logic
  const filteredReports = reports.filter((r) => {
    const matchesSearch = r.studentName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          r.studentEmail.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCourse = selectedCourse === 'All' || r.courseTitle === selectedCourse;
    
    let matchesTier = true;
    if (selectedTier === 'top') {
      matchesTier = r.overallProgress >= 80;
    } else if (selectedTier === 'remedial') {
      matchesTier = r.overallProgress < 50;
    }

    return matchesSearch && matchesCourse && matchesTier;
  });

  // Derived metrics
  const totalStudentsCount = reports.length;
  const topPerformersCount = reports.filter((r) => r.overallProgress >= 80).length;
  const needImprovementCount = reports.filter((r) => r.overallProgress < 50).length;
  const avgCompletionRate = reports.length > 0 
    ? Math.round(reports.reduce((acc, r) => acc + r.overallProgress, 0) / reports.length) 
    : 0;

  if (loading && reports.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-performance-view">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Student Performance Tracker</span>
            <span className="text-xs bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded-full font-semibold border border-brand-100">
              Trainer Stream View
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor learning milestone rates, quiz grades, and interactive internship progression profiles.
          </p>
        </div>
        <button
          onClick={fetchData}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-sm"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Reports
        </button>
      </div>

      {/* Analytics Summary Panels */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Enrolled Students</span>
          <strong className="text-xl font-extrabold text-slate-900 mt-1 block font-mono">{totalStudentsCount}</strong>
          <span className="text-[9px] text-slate-400 block mt-0.5 font-medium">Across all your syllabi</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Top Performers</span>
          <strong className="text-xl font-extrabold text-emerald-600 mt-1 block font-mono">{topPerformersCount}</strong>
          <span className="text-[9px] text-emerald-600/80 block mt-0.5 font-medium font-bold">Overall index &gt;= 80%</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Needs Improvement</span>
          <strong className="text-xl font-extrabold text-rose-500 mt-1 block font-mono">{needImprovementCount}</strong>
          <span className="text-[9px] text-rose-500/80 block mt-0.5 font-medium font-bold">Overall index &lt; 50%</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Avg Course Completion</span>
          <strong className="text-xl font-extrabold text-indigo-600 mt-1 block font-mono">{avgCompletionRate}%</strong>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${avgCompletionRate}%` }} />
          </div>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search student names or emails..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl w-full text-xs font-medium outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 select-none text-xs">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Course:</span>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="text-xs text-slate-700 font-semibold border border-slate-200 rounded-lg p-1.5 bg-white outline-none cursor-pointer"
            >
              <option value="All">All Courses</option>
              {courses.map(title => (
                <option key={title} value={title}>{title}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 select-none text-xs">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Tier:</span>
            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="text-xs text-slate-700 font-semibold border border-slate-200 rounded-lg p-1.5 bg-white outline-none cursor-pointer"
            >
              <option value="All">All Performance Tiers</option>
              <option value="top">Top Performers (85%+)</option>
              <option value="remedial">Needs Support (&lt;50%)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Primary Table with Expansion Support */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <th className="px-6 py-4">Student Profile</th>
                <th className="px-6 py-4">Course Track</th>
                <th className="px-6 py-4">Attendance</th>
                <th className="px-6 py-4">Completion %</th>
                <th className="px-6 py-4">Certificate</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredReports.map((record) => {
                const uniqueKey = `${record.studentId}-${record.courseId}`;
                const isExpanded = expandedStudentId === uniqueKey;
                
                // Determine color indicators for performance
                let completionColor = 'bg-brand-600';
                if (record.overallProgress >= 80) completionColor = 'bg-emerald-500';
                else if (record.overallProgress < 50) completionColor = 'bg-rose-500';

                return (
                  <React.Fragment key={uniqueKey}>
                    <tr 
                      className={`hover:bg-slate-50/40 cursor-pointer transition-colors ${isExpanded ? 'bg-indigo-50/15' : ''}`}
                      onClick={() => toggleRow(record)}
                    >
                      <td className="px-6 py-4 flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-brand-50 text-brand-700 font-extrabold flex items-center justify-center uppercase border border-brand-100 font-display">
                          {record.studentName.charAt(0)}
                        </div>
                        <div>
                          <strong className="text-slate-900 font-bold block text-sm">{record.studentName}</strong>
                          <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {record.studentEmail}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-bold">
                          {record.courseTitle}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-800">
                        {record.attendancePercentage}%
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden shrink-0">
                            <div className={`${completionColor} h-full rounded-full transition-all duration-500`} style={{ width: `${record.overallProgress}%` }} />
                          </div>
                          <span className="font-mono font-extrabold text-slate-900">{record.overallProgress}%</span>
                          {record.overallProgress >= 80 && (
                            <span className="text-[8px] uppercase tracking-wider bg-emerald-50 text-emerald-700 px-1 rounded font-extrabold border border-emerald-100 shrink-0">TOP</span>
                          )}
                          {record.overallProgress < 50 && (
                            <span className="text-[8px] uppercase tracking-wider bg-rose-50 text-rose-700 px-1 rounded font-extrabold border border-rose-100 shrink-0">NEED SUPPORT</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {record.hasCertificate ? (
                          <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full border border-amber-100">
                            <Award className="h-3.5 w-3.5" /> Issued
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium">Pending Completion</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-1 rounded-lg hover:bg-slate-200/50 text-slate-500">
                          {isExpanded ? <ChevronUp className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
                        </button>
                      </td>
                    </tr>

                    {/* Expandable detail module */}
                    <AnimatePresence>
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="bg-slate-50/50 p-6 border-t border-b border-slate-100">
                            <motion.div 
                              initial={{ opacity: 0, y: -8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -8 }}
                              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                            >
                              
                              {/* Sub column 1: Syllabus completion tracks */}
                              <div className="lg:col-span-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4">
                                <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                  <BookOpen className="h-4 w-4 text-brand-600" />
                                  <span>Lecture & Syllabus Status</span>
                                </h4>
                                
                                {/* Videos completed */}
                                <div>
                                  <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                                    <span>LECTURE VIDEO VIEWS</span>
                                    <span>{record.completedVideosCount} / {record.completedVideosCount + record.pendingVideosCount} Completed</span>
                                  </div>
                                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-brand-600 h-full rounded-full" style={{ width: `${(record.completedVideosCount / (record.completedVideosCount + record.pendingVideosCount || 1)) * 100}%` }} />
                                  </div>
                                  <div className="mt-2 flex flex-col gap-1 max-h-[80px] overflow-y-auto">
                                    {record.completedVideos.slice(0, 3).map((v: any) => (
                                      <div key={v._id} className="text-[10px] text-slate-500 font-semibold truncate">✓ {v.title}</div>
                                    ))}
                                    {record.pendingVideos.length > 0 && (
                                      <div className="text-[10px] text-slate-400 italic">⏱ {record.pendingVideos.length} more lectures pending.</div>
                                    )}
                                  </div>
                                </div>

                                {/* Assignments completed */}
                                <div>
                                  <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                                    <span>SUBMITTED ASSIGNMENTS</span>
                                    <span>{record.completedAssignmentsCount} / {record.completedAssignmentsCount + record.pendingAssignmentsCount} Submitted</span>
                                  </div>
                                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${(record.completedAssignmentsCount / (record.completedAssignmentsCount + record.pendingAssignmentsCount || 1)) * 100}%` }} />
                                  </div>
                                  <div className="mt-2 flex flex-col gap-1 max-h-[80px] overflow-y-auto">
                                    {record.completedAssignments.slice(0, 3).map((a: any) => (
                                      <div key={a._id} className="text-[10px] text-slate-500 font-semibold truncate">✓ {a.title}</div>
                                    ))}
                                    {record.pendingAssignments.length > 0 && (
                                      <div className="text-[10px] text-rose-600 font-bold truncate">⏱ Pending: {record.pendingAssignments[0].title}</div>
                                    )}
                                  </div>
                                </div>

                              </div>

                              {/* Sub column 2: Quiz Marks ledger */}
                              <div className="lg:col-span-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col">
                                <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3 shrink-0">
                                  <CheckSquare className="h-4 w-4 text-indigo-600" />
                                  <span>Assessment Scores</span>
                                </h4>
                                <div className="flex-1 overflow-y-auto max-h-[160px] space-y-2 pr-1">
                                  {record.quizScores && record.quizScores.length > 0 ? (
                                    record.quizScores.map((score: any) => (
                                      <div key={score.testId} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                        <span className="font-bold text-slate-800 truncate pr-2">{score.title}</span>
                                        <div className="shrink-0 flex items-center gap-2 font-mono">
                                          <span className="text-slate-500 font-medium">{score.score}/{score.totalQuestions}</span>
                                          <span className="text-brand-600 font-bold font-extrabold">{score.percentage}%</span>
                                        </div>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="py-6 text-center text-slate-400 italic">No quiz module attempts submitted.</div>
                                  )}
                                </div>
                              </div>

                              {/* Sub column 3: Internship Status & interactive Update Action */}
                              <div className="lg:col-span-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between">
                                <div>
                                  <h4 className="font-bold text-slate-900 font-display flex items-center gap-1.5 border-b pb-2 mb-3">
                                    <Briefcase className="h-4 w-4 text-emerald-600" />
                                    <span>Internship Status & Progress</span>
                                  </h4>
                                  
                                  {record.internshipApp ? (
                                    <div className="space-y-3.5 mt-2">
                                      <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                                        <span>Current Internship Milestone Rate:</span>
                                        <span className="font-mono font-bold text-slate-800">{internshipProgressValue}%</span>
                                      </div>
                                      
                                      {/* Status dropdown */}
                                      <div className="flex items-center gap-2">
                                        <label className="text-[10px] text-slate-400 font-bold uppercase shrink-0">STATUS:</label>
                                        <select
                                          value={internshipStatus}
                                          onChange={(e) => setInternshipStatus(e.target.value)}
                                          className="flex-1 text-xs text-slate-700 font-semibold border border-slate-200 rounded-lg p-1 outline-none bg-slate-50"
                                        >
                                          <option value="Applied">Applied</option>
                                          <option value="Approved">Approved</option>
                                          <option value="Ongoing">Ongoing</option>
                                          <option value="Completed">Completed</option>
                                        </select>
                                      </div>

                                      {/* Slider control */}
                                      <div className="space-y-1">
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block">MILESTONE PROGRESS:</span>
                                        <input
                                          type="range"
                                          min="0"
                                          max="100"
                                          step="5"
                                          value={internshipProgressValue}
                                          onChange={(e) => setInternshipProgressValue(Number(e.target.value))}
                                          className="w-full h-1.5 bg-slate-150 rounded-lg appearance-none cursor-pointer accent-brand-600"
                                        />
                                      </div>

                                      {/* Save Button */}
                                      <button
                                        onClick={() => handleUpdateInternship(record.internshipApp._id, record.studentId)}
                                        disabled={updatingInternshipId === record.internshipApp._id}
                                        className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                                      >
                                        {updatingInternshipId === record.internshipApp._id ? (
                                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white" />
                                        ) : 'Update Internship Progress'}
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="py-6 text-center text-slate-400 italic">
                                      No active internship profile logged for this student.
                                    </div>
                                  )}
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
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                    No matching student progress logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
