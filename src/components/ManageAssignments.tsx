import React, { useState, useEffect } from 'react';
import { ClipboardList, BookOpen, User, Calendar, Trash2, Download, Search, CheckCircle, AlertTriangle, Filter, FileText, FileDown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Assignment, Submission } from '../types';

interface ManageAssignmentsProps {
  token: string;
}

export default function ManageAssignments({ token }: ManageAssignmentsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('all');
  const [selectedTrainerId, setSelectedTrainerId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const headers = { Authorization: `Bearer ${token}` };

  const loadData = async () => {
    try {
      setLoading(true);
      // Fetch courses, users, and admin assignments
      const [coursesRes, usersRes, assignmentsRes] = await Promise.all([
        fetch('/api/courses', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/assignments/admin', { headers })
      ]);

      if (coursesRes.ok && usersRes.ok && assignmentsRes.ok) {
        const coursesData = await coursesRes.json();
        const usersData = await usersRes.json();
        const assignmentsData = await assignmentsRes.json();

        setCourses(coursesData);
        setUsers(usersData);
        setAssignments(assignmentsData);

        // Auto-select first assignment if none selected or keep current selection
        if (assignmentsData.length > 0) {
          if (selectedAssignment) {
            const matched = assignmentsData.find((a: any) => a._id === selectedAssignment._id);
            setSelectedAssignment(matched || assignmentsData[0]);
          } else {
            setSelectedAssignment(assignmentsData[0]);
          }
        } else {
          setSelectedAssignment(null);
        }
      }
    } catch (err) {
      console.error('Failed to fetch assignments logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Fetch submissions for active assignment
  useEffect(() => {
    if (!selectedAssignment) {
      setSubmissions([]);
      return;
    }
    const fetchSubmissions = async () => {
      try {
        const res = await fetch(`/api/assignments/${selectedAssignment._id}/submissions`, { headers });
        if (res.ok) {
          setSubmissions(await res.json());
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchSubmissions();
  }, [selectedAssignment]);

  const handleDeleteAssignment = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to delete this assignment and all of its student submissions? This action is irreversible.')) {
      return;
    }
    try {
      const res = await fetch(`/api/assignments/${id}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        setAssignments((prev) => prev.filter((a) => a._id !== id));
        if (selectedAssignment?._id === id) {
          setSelectedAssignment(null);
        }
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete assignment');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Helper for filtering assignments
  const filteredAssignments = assignments.filter((asg) => {
    const matchesSearch = asg.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          asg.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCourse = selectedCourseId === 'all' || asg.courseId === selectedCourseId;
    
    // Find course to get trainer ID
    const courseObj = courses.find((c) => c._id === asg.courseId);
    const matchesTrainer = selectedTrainerId === 'all' || (courseObj && courseObj.trainerId === selectedTrainerId);
    
    const matchesStatus = selectedStatus === 'all' || 
                          (selectedStatus === 'published' && asg.status !== 'draft') || 
                          (selectedStatus === 'draft' && asg.status === 'draft');

    return matchesSearch && matchesCourse && matchesTrainer && matchesStatus;
  });

  // Calculate statistics across all assignments
  const trainers = users.filter((u) => u.role === 'trainer');
  const allSubmissionsCount = assignments.reduce((acc, a) => acc + (a.stats?.total || 0), 0);
  const pendingCount = assignments.reduce((acc, a) => acc + (a.stats?.pending || 0), 0);
  const gradedCount = assignments.reduce((acc, a) => acc + (a.stats?.graded || 0), 0);

  // Generate Reports & Download CSV
  const handleDownloadReport = () => {
    if (filteredAssignments.length === 0) {
      alert('No data available to download.');
      return;
    }
    const headersCsv = ['Assignment Title', 'Course Title', 'Trainer Name', 'Due Date', 'Max Marks', 'Pass Marks', 'Status', 'Total Submissions', 'Pending Grading'];
    const rows = filteredAssignments.map((asg) => {
      const courseTitle = asg.courseTitle || 'Unknown';
      const trainerName = asg.trainerName || 'Unknown';
      const status = asg.status === 'draft' ? 'Draft' : 'Published';
      return [
        `"${asg.title.replace(/"/g, '""')}"`,
        `"${courseTitle.replace(/"/g, '""')}"`,
        `"${trainerName.replace(/"/g, '""')}"`,
        asg.dueDate,
        asg.maxPoints,
        asg.passMarks || 50,
        status,
        asg.stats?.total || 0,
        asg.stats?.pending || 0
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headersCsv.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", ` Zentriya_LMS_Assignments_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading && assignments.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="admin-assignments-view">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Assignment Operations Desk</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor curriculum challenges, filter student submissions, analyze scoring logs, and audit appropriate coursework.
          </p>
        </div>

        <button
          onClick={handleDownloadReport}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
        >
          <FileDown className="h-4 w-4" />
          <span>Export Assignments PDF/CSV</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">System Homework</span>
          <div className="flex justify-between items-baseline mt-1">
            <span className="text-xl font-bold text-slate-950 font-mono">{assignments.length}</span>
            <span className="text-xs text-indigo-600 font-bold">In curriculum</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Solutions Uploaded</span>
          <div className="flex justify-between items-baseline mt-1">
            <span className="text-xl font-bold text-slate-950 font-mono">{allSubmissionsCount}</span>
            <span className="text-xs text-emerald-600 font-bold">Submissions</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Awaiting Evaluation</span>
          <div className="flex justify-between items-baseline mt-1">
            <span className="text-xl font-bold text-amber-600 font-mono">{pendingCount}</span>
            <span className="text-xs bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-bold uppercase text-[9px]">
              Requires grading
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Graded Solution Sheets</span>
          <div className="flex justify-between items-baseline mt-1">
            <span className="text-xl font-bold text-slate-950 font-mono">{gradedCount}</span>
            <span className="text-xs text-slate-400 font-bold">Checked</span>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mb-6 flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search assignments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-medium border rounded-xl pl-9 pr-4 py-2 bg-slate-50 border-slate-200 outline-none focus:bg-white focus:ring-1 focus:ring-brand-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-bold">Course:</span>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="text-xs font-semibold border rounded-xl p-2 bg-slate-50 outline-none cursor-pointer"
          >
            <option key="all" value="all">All Courses</option>
            {courses.map((c, idx) => (
              <option key={c._id || `course-${idx}`} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-bold">Trainer:</span>
          <select
            value={selectedTrainerId}
            onChange={(e) => setSelectedTrainerId(e.target.value)}
            className="text-xs font-semibold border rounded-xl p-2 bg-slate-50 outline-none cursor-pointer"
          >
            <option key="all" value="all">All Trainers</option>
            {trainers.map((t, idx) => (
              <option key={t._id || `trainer-${idx}`} value={t._id}>{t.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-bold">Status:</span>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs font-semibold border rounded-xl p-2 bg-slate-50 outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: All Assignments List */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-1 flex flex-col min-h-[400px]">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide border-b border-slate-100 pb-3 mb-4">
            Curriculum Challenges ({filteredAssignments.length})
          </h3>
          <div className="space-y-3 overflow-y-auto flex-1 max-h-[500px] pr-1">
            {filteredAssignments.map((asg) => (
              <div
                key={asg._id}
                onClick={() => setSelectedAssignment(asg)}
                className={`w-full text-left p-3.5 rounded-xl border text-xs font-medium transition-all cursor-pointer relative group ${
                  selectedAssignment?._id === asg._id 
                    ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950 shadow-sm' 
                    : 'border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <strong className="block text-sm font-bold truncate max-w-[80%]">{asg.title}</strong>
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase shrink-0 ${
                    asg.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {asg.status || 'published'}
                  </span>
                </div>
                
                <span className="text-slate-400 font-bold block mt-1">Course: {asg.courseTitle}</span>
                <span className="text-slate-400 font-semibold block">Instructor: {asg.trainerName}</span>
                
                <div className="flex items-center justify-between border-t border-slate-200/50 pt-2.5 mt-2.5 text-[10px] text-slate-400 font-mono">
                  <span>Due: {asg.dueDate}</span>
                  <div className="flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border">
                    <span className="font-bold text-slate-700">{asg.stats?.total || 0}</span>
                    <span>subs</span>
                  </div>
                </div>

                {/* Delete overlay button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteAssignment(asg._id);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm border border-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {filteredAssignments.length === 0 && (
              <div className="p-8 text-center text-slate-400 font-medium">No active challenges found. Adjust search/filters.</div>
            )}
          </div>
        </div>

        {/* Right Column: Submissions Detail Table */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2 flex flex-col min-h-[400px]">
          {selectedAssignment ? (
            <div className="flex flex-col h-full">
              <div className="border-b border-slate-100 pb-4 mb-4">
                <span className="text-[10px] font-bold bg-brand-50 text-brand-700 px-2 py-0.5 rounded uppercase font-sans">Assignment Audit Log</span>
                <h2 className="text-base font-extrabold text-slate-950 font-display mt-1.5">{selectedAssignment.title}</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Posted for <span className="font-semibold text-slate-800">{selectedAssignment.courseTitle}</span> by <span className="font-semibold text-slate-800">{selectedAssignment.trainerName}</span>. Due by <span className="font-semibold text-rose-600">{selectedAssignment.dueDate}</span>. Passing Marks: <span className="font-semibold text-indigo-600">{selectedAssignment.passMarks || 50}</span>/{selectedAssignment.maxPoints || 100}.
                </p>
                <div className="mt-3 text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-100 p-3 rounded-xl font-medium">
                  {selectedAssignment.description}
                </div>
              </div>

              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide mb-3">
                Student Upload Sheets ({submissions.length})
              </h3>
              
              <div className="flex-1 overflow-y-auto max-h-[360px] divide-y divide-slate-100 pr-1">
                {submissions.map((sub) => {
                  const isLate = selectedAssignment.dueDate && sub.submittedAt.split('T')[0] > selectedAssignment.dueDate;
                  return (
                    <div key={sub._id} className="py-4 flex flex-col md:flex-row justify-between gap-4 items-start md:items-center text-xs">
                      <div className="space-y-1.5 flex-1 pr-4">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-extrabold text-slate-950">{sub.studentName}</strong>
                          <span className="text-[10px] text-slate-400 font-mono font-medium">{sub.studentEmail}</span>
                          {isLate && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[8px] font-bold uppercase font-mono animate-pulse">LATE</span>
                          )}
                        </div>
                        
                        <p className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100 leading-relaxed font-mono">
                          {sub.submissionText || 'No text content provided.'}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400 font-mono mt-1">
                          <span>Uploaded: {new Date(sub.submittedAt).toLocaleString()}</span>
                          {sub.fileUrl && (
                            <a
                              href={`/api/submissions/${sub._id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brand-600 font-bold underline flex items-center gap-1 hover:text-brand-700 cursor-pointer"
                            >
                              Attached File ({sub.submittedFile?.name || 'View File'})
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right flex flex-col items-end gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase inline-block ${
                          sub.status === 'Graded' || sub.status === 'graded' 
                            ? sub.result === 'Fail' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {sub.status === 'Graded' || sub.status === 'graded' 
                            ? `Graded: ${sub.grade} points (${sub.result})` 
                            : 'Pending Evaluation'}
                        </span>
                        
                        {sub.feedback && (
                          <p className="text-[10px] text-slate-500 font-medium italic mt-0.5 max-w-[150px] text-right truncate" title={sub.feedback}>
                            Feedback: "{sub.feedback}"
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {submissions.length === 0 && (
                  <div className="py-12 text-center text-slate-400 font-medium">No student uploaded homework sheets for this assignment yet.</div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 font-medium my-auto flex flex-col items-center gap-2">
              <ClipboardList className="h-10 w-10 text-slate-300" />
              <span>Select an assignment challenge from the left syllabus index to audit and view details.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
