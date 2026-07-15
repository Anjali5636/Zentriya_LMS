import React, { useState, useEffect } from 'react';
import { 
  CalendarClock, Calendar, CheckSquare, BookOpen, UserCheck, Search, Filter, 
  Save, RotateCcw, CheckCircle, XCircle, Clock, AlertCircle, 
  Users, Trash2, Edit2, Download, Info, CheckSquare as CheckSquareIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Attendance } from '../types';

interface TrainerAttendanceProps {
  token: string;
}

export default function TrainerAttendance({ token }: TrainerAttendanceProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  // Active workspace states
  const [activeTab, setActiveTab] = useState<'mark' | 'history'>('mark');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [markedStates, setMarkedStates] = useState<{ [studentId: string]: { status: 'present' | 'absent' | 'late'; remarks: string } }>({});
  
  // Search & Filter states
  const [studentSearch, setStudentSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all');

  // UI state
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Confirmation states
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      // 1. Fetch current user to know their ID
      const userRes = await fetch('/api/auth/me', { headers });
      let trainerId = '';
      if (userRes.ok) {
        const u = await userRes.json();
        setCurrentUser(u);
        trainerId = u.id || u._id || '';
      }

      // 2. Fetch courses and filter
      const [cRes, uRes, attRes] = await Promise.all([
        fetch('/api/courses', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/attendance', { headers })
      ]);

      let trainerCourses: Course[] = [];
      if (cRes.ok) {
        const allCourses: Course[] = await cRes.json();
        // Only show courses assigned to this trainer
        trainerCourses = allCourses.filter(c => c.trainerId === trainerId || (c.trainerIds && c.trainerIds.includes(trainerId)));
        setCourses(trainerCourses);
        
        const savedId = localStorage.getItem('trainer_focus_course_id');
        const matched = trainerCourses.find((c: any) => c._id === savedId);
        if (matched) {
          setSelectedCourse(matched);
        } else if (trainerCourses.length > 0) {
          setSelectedCourse(trainerCourses[0]);
        }
      }

      if (uRes.ok) {
        const allUsers = await uRes.json();
        setAllStudents(allUsers.filter((u: any) => u.role === 'student'));
      }

      if (attRes.ok) {
        setAttendanceRecords(await attRes.json());
      }
    } catch (err) {
      console.error('Error fetching trainer attendance data:', err);
      setErrorMsg('Failed to load attendance roster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, [token]);

  // Handle course changes
  const handleCourseChange = (courseId: string) => {
    const matched = courses.find(c => c._id === courseId);
    if (matched) {
      setSelectedCourse(matched);
      localStorage.setItem('trainer_focus_course_id', courseId);
      setStudentSearch('');
    }
  };

  // Get enrolled students for the currently selected course
  const enrolledStudentIds = selectedCourse?.enrolledStudents || [];
  const enrolledStudents = allStudents.filter(s => enrolledStudentIds.includes(s._id || s.id));

  // Auto-populate marking workspace state when course or date changes
  useEffect(() => {
    if (!selectedCourse) return;
    
    const newStates: { [studentId: string]: { status: 'present' | 'absent' | 'late'; remarks: string } } = {};
    
    enrolledStudents.forEach(student => {
      const studentId = student._id || student.id;
      // Search if a record already exists in database records
      const existing = attendanceRecords.find(
        r => r.studentId === studentId && r.courseId === selectedCourse._id && r.date === attendanceDate
      );
      
      if (existing) {
        newStates[studentId] = {
          status: existing.status,
          remarks: existing.remarks || ''
        };
      } else {
        // Leave unpopulated or pre-select 'present' with blank remarks
        newStates[studentId] = {
          status: 'present',
          remarks: ''
        };
      }
    });

    setMarkedStates(newStates);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [selectedCourse, attendanceDate, attendanceRecords, allStudents]);

  // Toggle status for a student
  const handleSetStatus = (studentId: string, status: 'present' | 'absent' | 'late') => {
    setMarkedStates(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  // Update remarks for a student
  const handleSetRemarks = (studentId: string, remarks: string) => {
    setMarkedStates(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks
      }
    }));
  };

  // Bulk Mark All as Present
  const handleBulkMarkAllPresent = () => {
    const updated = { ...markedStates };
    enrolledStudents.forEach(s => {
      const studentId = s._id || s.id;
      updated[studentId] = {
        ...updated[studentId],
        status: 'present'
      };
    });
    setMarkedStates(updated);
    setSuccessMsg('Marked all students as present. Click "Save Attendance Sheet" to persist.');
  };

  // Reset attendance for selected date
  const handleResetAttendance = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/attendance/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          courseId: selectedCourse._id,
          date: attendanceDate
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Refresh local history
        const attRes = await fetch('/api/attendance', { headers });
        if (attRes.ok) setAttendanceRecords(await attRes.json());
        
        setSuccessMsg(data.message || 'Attendance wiped successfully.');
        setConfirmReset(false);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Failed to reset attendance.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error resetting attendance.');
    } finally {
      setSaving(false);
    }
  };

  // Submit/Save Attendance
  const handleSaveAttendanceSheet = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      // Map state into records array
      const records = Object.keys(markedStates).map(studentId => ({
        studentId,
        status: markedStates[studentId].status,
        remarks: markedStates[studentId].remarks
      }));

      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          courseId: selectedCourse._id,
          date: attendanceDate,
          records
        })
      });

      if (res.ok) {
        // Refresh records
        const attRes = await fetch('/api/attendance', { headers });
        if (attRes.ok) setAttendanceRecords(await attRes.json());
        setSuccessMsg(`Successfully saved attendance roster for ${attendanceDate}.`);
        setConfirmSave(false);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Failed to save attendance sheet.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error saving attendance sheet.');
    } finally {
      setSaving(false);
    }
  };

  // Filter student lists for searching
  const filteredStudents = enrolledStudents.filter(s => 
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.email.toLowerCase().includes(studentSearch.toLowerCase())
  );

  // Statistics calculation for selected course on selected date
  const selectedDateLogs = attendanceRecords.filter(r => selectedCourse && r.courseId === selectedCourse._id && r.date === attendanceDate);
  const totalEnrolled = enrolledStudents.length;
  const markedCount = selectedDateLogs.length;
  const yetToMarkCount = Math.max(0, totalEnrolled - markedCount);
  
  const presentTodayCount = selectedDateLogs.filter(r => r.status === 'present').length;
  const lateTodayCount = selectedDateLogs.filter(r => r.status === 'late').length;
  const absentTodayCount = selectedDateLogs.filter(r => r.status === 'absent').length;
  
  const presentTodayRate = markedCount > 0 ? Math.round(((presentTodayCount + lateTodayCount) / markedCount) * 100) : 0;

  // Course History filter logs
  const courseHistoryLogs = attendanceRecords
    .filter(r => selectedCourse && r.courseId === selectedCourse._id)
    .filter(r => {
      // search
      const studentMatch = r.studentName?.toLowerCase().includes(historySearch.toLowerCase()) || 
                           r.studentEmail?.toLowerCase().includes(historySearch.toLowerCase()) ||
                           r.date.includes(historySearch);
      // status
      const statusMatch = historyStatusFilter === 'all' || r.status === historyStatusFilter;
      return studentMatch && statusMatch;
    })
    .sort((a, b) => b.date.localeCompare(a.date)); // Sort descending by date

  // Export Course History to CSV helper
  const handleExportCSV = () => {
    if (!selectedCourse) return;
    const history = attendanceRecords.filter(r => r.courseId === selectedCourse._id);
    if (history.length === 0) {
      alert('No attendance data available to export.');
      return;
    }

    const headersLine = ['Student Name', 'Student Email', 'Date', 'Status', 'Remarks', 'Marked By Trainer'];
    const csvRows = [
      headersLine.join(','),
      ...history.map(r => [
        `"${r.studentName || 'Unknown Student'}"`,
        `"${r.studentEmail || ''}"`,
        `"${r.date}"`,
        `"${r.status.toUpperCase()}"`,
        `"${r.remarks || ''}"`,
        `"${r.trainerName || 'Trainer'}"`
      ].join(','))
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${selectedCourse.title.replace(/\s+/g, '_')}_Attendance_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-attendance-dashboard">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-brand-600" />
            <span>Classroom Attendance Board</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Open daily attendance rosters, mark presence with custom notes, reset daily logs, and track classroom stand-ins.
          </p>
        </div>

        {/* Course Select Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
            <BookOpen className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Select Course:</span>
            <select
              value={selectedCourse?._id || ''}
              onChange={(e) => handleCourseChange(e.target.value)}
              className="text-xs text-slate-800 font-bold bg-transparent outline-none cursor-pointer"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-xl mx-auto text-center shadow-sm">
          <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h2 className="text-base font-bold text-slate-900 font-display">No courses assigned to this trainer.</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You are not currently set as the primary or secondary instructor for any courses. Contact administrators to register course trainer assignments.
          </p>
        </div>
      ) : (
        <>
          {/* Notifications Alerts */}
          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-150 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-150 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Statistics Widgets Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            {/* Rate Widget */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance Rate</span>
              <div className="mt-2">
                <span className="text-3xl font-extrabold text-slate-950 font-display">{presentTodayRate}%</span>
              </div>
              <span className="text-[9px] text-slate-500 font-semibold mt-2">Rate of present + late students</span>
            </div>

            {/* Total Enrolled Student Count Widget */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Enrolled Students</span>
              <div className="mt-2">
                <span className="text-3xl font-extrabold text-slate-950 font-display">{totalEnrolled}</span>
              </div>
              <span className="text-[9px] text-slate-500 font-medium mt-2 flex items-center gap-1">
                <Users className="h-3 w-3 text-slate-400" />
                <span>Classroom total roster size</span>
              </span>
            </div>

            {/* Present Count Widget */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Present Today</span>
              <div className="mt-2">
                <span className="text-3xl font-extrabold text-emerald-600 font-display">{presentTodayCount}</span>
              </div>
              <span className="text-[9px] text-emerald-600 font-semibold mt-2">Active students marked here</span>
            </div>

            {/* Late Count Widget */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Late Today</span>
              <div className="mt-2">
                <span className="text-3xl font-extrabold text-amber-500 font-display">{lateTodayCount}</span>
              </div>
              <span className="text-[9px] text-amber-500 font-semibold mt-2">Late arrival exceptions today</span>
            </div>

            {/* Absent Count Widget */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Absent Today</span>
              <div className="mt-2">
                <span className="text-3xl font-extrabold text-rose-500 font-display">{absentTodayCount}</span>
              </div>
              <span className="text-[9px] text-rose-500 font-semibold mt-2">Unexcused absence records today</span>
            </div>
          </div>

          {/* Sub-Tabs Nav */}
          <div className="flex border-b border-slate-200 gap-4 mb-6 text-xs font-bold">
            <button
              onClick={() => setActiveTab('mark')}
              className={`pb-3 border-b-2 px-1 transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'mark' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserCheck className="h-4 w-4" />
              <span>Mark Attendance Sheet</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 border-b-2 px-1 transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'history' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Calendar className="h-4 w-4" />
              <span>Attendance History logs</span>
            </button>
          </div>

          {/* MARK ATTENDANCE TAB */}
          {activeTab === 'mark' && (
            <div className="space-y-6">
              {/* Date Selection Control & Bulk actions */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-full sm:w-auto">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Log Date:</span>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="text-xs text-slate-800 font-semibold bg-transparent border-none outline-none cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 w-full sm:w-auto justify-end">
                  <button
                    onClick={handleBulkMarkAllPresent}
                    disabled={enrolledStudents.length === 0}
                    className="flex items-center gap-1.5 px-3 py-2 bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 text-xs font-bold rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <CheckSquareIcon className="h-4 w-4" />
                    <span>Bulk Mark All Present</span>
                  </button>

                  <button
                    onClick={() => setConfirmReset(true)}
                    disabled={selectedDateLogs.length === 0}
                    className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Reset Date Attendance</span>
                  </button>

                  <button
                    onClick={() => setConfirmSave(true)}
                    disabled={saving || enrolledStudents.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-md shadow-brand-500/10"
                  >
                    <Save className="h-4 w-4" />
                    <span>{saving ? 'Saving...' : 'Save Attendance Sheet'}</span>
                  </button>
                </div>
              </div>

              {/* Attendance Sheet Grid / Table */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
                  <div className="relative rounded-xl max-w-xs w-full">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Search className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search active student roster..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50/50"
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 text-blue-500" />
                    <span>{yetToMarkCount > 0 ? `${yetToMarkCount} Students require attendance checks` : 'All students logged today!'}</span>
                  </div>
                </div>

                <div className="overflow-x-auto text-[11px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                        <th className="px-6 py-4">Student</th>
                        <th className="px-6 py-4">Email</th>
                        <th className="px-6 py-4 text-center">Status Check</th>
                        <th className="px-6 py-4">Instructor Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((s) => {
                        const studentId = s._id || s.id;
                        const state = markedStates[studentId] || { status: 'present', remarks: '' };
                        return (
                          <tr key={studentId} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-3">
                              <div className="h-7 w-7 rounded-full bg-brand-50 text-brand-700 font-display flex items-center justify-center text-xs font-extrabold uppercase border border-brand-100">
                                {s.name.charAt(0)}
                              </div>
                              <span>{s.name}</span>
                            </td>
                            <td className="px-6 py-4 text-slate-500 font-mono">{s.email}</td>
                            <td className="px-6 py-4">
                              <div className="flex justify-center items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(studentId, 'present')}
                                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition-all text-[10px] uppercase ${
                                    state.status === 'present'
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-sm'
                                      : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                                  }`}
                                >
                                  <CheckCircle className={`h-3.5 w-3.5 ${state.status === 'present' ? 'text-emerald-600' : 'text-slate-300'}`} />
                                  <span>Present</span>
                                </button>
                                
                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(studentId, 'late')}
                                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition-all text-[10px] uppercase ${
                                    state.status === 'late'
                                      ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-sm'
                                      : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                                  }`}
                                >
                                  <Clock className={`h-3.5 w-3.5 ${state.status === 'late' ? 'text-amber-500' : 'text-slate-300'}`} />
                                  <span>Late</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(studentId, 'absent')}
                                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition-all text-[10px] uppercase ${
                                    state.status === 'absent'
                                      ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-sm'
                                      : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                                  }`}
                                >
                                  <XCircle className={`h-3.5 w-3.5 ${state.status === 'absent' ? 'text-rose-600' : 'text-slate-300'}`} />
                                  <span>Absent</span>
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <input
                                type="text"
                                placeholder="Add notes (e.g. sick leave, excused)..."
                                value={state.remarks}
                                onChange={(e) => handleSetRemarks(studentId, e.target.value)}
                                className="w-full max-w-[240px] text-[11px] border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50 outline-none focus:border-brand-500"
                              />
                            </td>
                          </tr>
                        );
                      })}
                      {filteredStudents.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-semibold">
                            <div className="flex flex-col items-center gap-2">
                              <Users className="h-6 w-6 text-slate-300" />
                              <span>No students enrolled in this course.</span>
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

          {/* ATTENDANCE HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              {/* Search, Status Filters, Export CSV */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                  <div className="relative rounded-xl flex-1 max-w-sm">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Search className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search history by name, email or YYYY-MM-DD..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2 rounded-xl focus:outline-none bg-slate-50/50"
                    />
                  </div>

                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                    <Filter className="h-4 w-4 text-slate-400" />
                    <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Filter Status:</span>
                    <select
                      value={historyStatusFilter}
                      onChange={(e) => setHistoryStatusFilter(e.target.value)}
                      className="text-xs text-slate-700 font-bold bg-transparent outline-none cursor-pointer"
                    >
                      <option value="all">All Statuses</option>
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                    </select>
                  </div>
                </div>

                <div className="shrink-0 flex justify-end">
                  <button
                    onClick={handleExportCSV}
                    disabled={courseHistoryLogs.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2 bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 text-xs font-bold rounded-xl cursor-pointer transition-all"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export CSV Report</span>
                  </button>
                </div>
              </div>

              {/* History Table */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto text-[11px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                        <th className="px-6 py-4">Student</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Remarks</th>
                        <th className="px-6 py-4">Marked By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                      {courseHistoryLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2.5">
                            <div className="h-6 w-6 rounded-full bg-slate-100 text-slate-600 font-display flex items-center justify-center text-[10px] font-extrabold uppercase">
                              {(log.studentName || 'S').charAt(0)}
                            </div>
                            <div>
                              <span>{log.studentName || 'Unknown Student'}</span>
                              <span className="block text-[9px] text-slate-400 font-medium font-mono">{log.studentEmail}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-500">{log.date}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                              log.status === 'present' 
                                ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                                : log.status === 'late'
                                ? 'bg-amber-50 border-amber-100 text-amber-700'
                                : 'bg-rose-50 border-rose-100 text-rose-700'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-500 max-w-[200px] truncate" title={log.remarks}>
                            {log.remarks || <span className="text-slate-300 italic">No notes</span>}
                          </td>
                          <td className="px-6 py-4 text-slate-500 text-[10px]">{log.trainerName || 'Trainer'}</td>
                        </tr>
                      ))}
                      {courseHistoryLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-semibold">
                            <div className="flex flex-col items-center gap-2">
                              <Calendar className="h-6 w-6 text-slate-300" />
                              <span>No historical attendance records found matching filters.</span>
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
        </>
      )}

      {/* Confirmation Dialogs */}
      <AnimatePresence>
        {/* Reset Confirmation */}
        {confirmReset && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="reset-attendance-dialog"
            >
              <div className="flex items-center gap-3 text-rose-600">
                <div className="p-2 bg-rose-50 rounded-full">
                  <RotateCcw className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Reset Attendance?</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Are you sure you want to reset attendance for <strong className="text-slate-800">{attendanceDate}</strong>? This will delete all entries logged for this date.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button 
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleResetAttendance}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/15 cursor-pointer"
                >
                  Yes, Reset
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Save Confirmation */}
        {confirmSave && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="save-attendance-dialog"
            >
              <div className="flex items-center gap-3 text-brand-600">
                <div className="p-2 bg-brand-50 rounded-full">
                  <Save className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Submit Attendance?</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Are you ready to submit the active presence sheet logs for <strong className="text-slate-800">{attendanceDate}</strong>? Registered students will receive dashboard and progress notifications.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button 
                  onClick={() => setConfirmSave(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveAttendanceSheet}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/15 cursor-pointer"
                >
                  Yes, Submit Sheet
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
