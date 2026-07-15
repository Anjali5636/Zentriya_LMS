import React, { useState, useEffect } from 'react';
import { 
  CalendarClock, Calendar, BookOpen, CheckCircle, XCircle, Clock, 
  Percent, ChevronRight, Award, ClipboardList, Filter
} from 'lucide-react';
import { motion } from 'motion/react';
import { Course, Attendance } from '../types';

interface StudentAttendanceProps {
  token: string;
}

export default function StudentAttendance({ token }: StudentAttendanceProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('all'); // format: 'YYYY-MM' or 'all'

  const headers = { Authorization: `Bearer ${token}` };

  const fetchInitialData = async () => {
    try {
      const [cRes, attRes] = await Promise.all([
        fetch('/api/enrollments/my-courses', { headers }),
        fetch('/api/attendance', { headers })
      ]);

      if (cRes.ok) {
        const list = await cRes.json();
        setCourses(list);
        const savedId = localStorage.getItem('student_focus_course_id');
        const matched = list.find((c: any) => c._id === savedId);
        if (matched) {
          setSelectedCourse(matched);
        } else if (list.length > 0) {
          setSelectedCourse(list[0]);
        }
      }

      if (attRes.ok) {
        setAttendanceRecords(await attRes.json());
      }
    } catch (err) {
      console.error('Error fetching student attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, [token]);

  const handleCourseChange = (courseId: string) => {
    const matched = courses.find(c => c._id === courseId);
    if (matched) {
      setSelectedCourse(matched);
      localStorage.setItem('student_focus_course_id', courseId);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="flex-1 p-8 bg-slate-50 font-sans">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-xl mx-auto text-center shadow-sm">
          <Calendar className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-base font-bold text-slate-900 font-display">No Enrolled Courses for Attendance</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You must be enrolled in a course to view your presence roster logs or attendance calendars. Navigate to "Explore Courses" to register and begin learning!
          </p>
        </div>
      </div>
    );
  }

  // Filter logs by selected course and month
  const courseLogs = attendanceRecords.filter((rec) => selectedCourse && rec.courseId === selectedCourse._id);
  
  // Get unique months from course specific logs for the filter dropdown
  const uniqueMonths = Array.from(new Set(
    courseLogs.map(r => r.date.substring(0, 7))
  )).sort().reverse();

  const filteredLogs = courseLogs.filter((rec) => {
    if (selectedMonth === 'all') return true;
    return rec.date.startsWith(selectedMonth);
  });

  // Calculate statistics based on the current course (or the filtered set if preferred, but general recommendation is showing for selected course)
  const totalSessions = courseLogs.length;
  const presentCount = courseLogs.filter(r => r.status === 'present').length;
  const absentCount = courseLogs.filter(r => r.status === 'absent').length;
  const lateCount = courseLogs.filter(r => r.status === 'late').length;

  const totalPresentOrLate = presentCount + lateCount;
  const attendanceRate = totalSessions > 0 ? Math.round((totalPresentOrLate / totalSessions) * 100) : 100;

  // Find today's attendance status
  const todayStr = new Date().toISOString().split('T')[0];
  const todayLog = courseLogs.find(r => r.date === todayStr);

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-attendance-view">
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-brand-600" />
            <span>Attendance Monitor</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Review your session checkpoints, track live percentages, and view status breakdowns.
          </p>
        </div>

        {/* Course Switcher */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
            <BookOpen className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Course:</span>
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

      {/* Stats Dashboard Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {/* Overall Percentage Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Percent className="h-16 w-16 text-brand-600" />
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance Rate</span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-extrabold text-slate-950 font-display">{attendanceRate}%</span>
          </div>
          <div className="mt-2.5 w-full bg-slate-100 rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full transition-all duration-500 ${
                attendanceRate >= 85 ? 'bg-emerald-500' : attendanceRate >= 75 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${attendanceRate}%` }}
            ></div>
          </div>
          <span className="text-[9px] text-slate-400 mt-2 font-semibold">
            {attendanceRate >= 85 ? 'Excellent presence!' : attendanceRate >= 75 ? 'Meets threshold requirements.' : 'Below critical threshold.'}
          </span>
        </div>

        {/* Total Sessions Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Classes</span>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-slate-950 font-display">{totalSessions}</span>
          </div>
          <span className="text-[9px] text-slate-500 mt-2 font-medium flex items-center gap-1">
            <ClipboardList className="h-3 w-3 text-slate-400" />
            <span>Logged school days</span>
          </span>
        </div>

        {/* Present Days Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Present</span>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-3xl font-extrabold text-emerald-600 font-display">{presentCount}</span>
            <span className="text-xs font-semibold text-slate-400">days</span>
          </div>
          <span className="text-[9px] text-emerald-600 mt-2 font-medium flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            <span>Marked fully present</span>
          </span>
        </div>

        {/* Late Days Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Late Arrivals</span>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-3xl font-extrabold text-amber-500 font-display">{lateCount}</span>
            <span className="text-xs font-semibold text-slate-400">days</span>
          </div>
          <span className="text-[9px] text-amber-500 mt-2 font-medium flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Counts as present rate</span>
          </span>
        </div>

        {/* Absent Days Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Absences</span>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-3xl font-extrabold text-rose-500 font-display">{absentCount}</span>
            <span className="text-xs font-semibold text-slate-400">days</span>
          </div>
          <span className="text-[9px] text-rose-500 mt-2 font-medium flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            <span>Missed class records</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Today's Status & Summary */}
        <div className="space-y-6 lg:col-span-1">
          {/* Today's Status Card */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-3">
              Today's Attendance
            </h3>
            {todayLog ? (
              <div className="p-4 rounded-xl border flex flex-col items-center text-center gap-3 bg-slate-50 border-slate-150">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status for {todayStr}</span>
                {todayLog.status === 'present' && (
                  <>
                    <div className="p-3 bg-emerald-50 rounded-full border border-emerald-100 text-emerald-600">
                      <CheckCircle className="h-8 w-8" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900 block uppercase">Present</span>
                      <span className="text-[11px] text-slate-500 font-medium">You have been marked present. Good job!</span>
                    </div>
                  </>
                )}
                {todayLog.status === 'late' && (
                  <>
                    <div className="p-3 bg-amber-50 rounded-full border border-amber-100 text-amber-500">
                      <Clock className="h-8 w-8" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900 block uppercase">Late</span>
                      <span className="text-[11px] text-slate-500 font-medium">You were marked late. Try to arrive on time!</span>
                    </div>
                  </>
                )}
                {todayLog.status === 'absent' && (
                  <>
                    <div className="p-3 bg-rose-50 rounded-full border border-rose-100 text-rose-600">
                      <XCircle className="h-8 w-8" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900 block uppercase">Absent</span>
                      <span className="text-[11px] text-slate-500 font-medium">You were marked absent today. Contact instructor if incorrect.</span>
                    </div>
                  </>
                )}

                {todayLog.remarks && (
                  <div className="w-full mt-2 pt-2 border-t border-slate-200/50 text-[10px] text-slate-500 font-medium italic">
                    Remarks: "{todayLog.remarks}"
                  </div>
                )}
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-dashed border-slate-200 flex flex-col items-center text-center gap-2">
                <Calendar className="h-8 w-8 text-slate-300" />
                <span className="text-[11px] text-slate-700 font-bold">Roster Not Opened</span>
                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                  Your instructor has not yet logged or submitted attendance for today's session ({todayStr}).
                </p>
              </div>
            )}
          </div>

          {/* Academic Milestone card */}
          <div className="bg-brand-900 p-5 rounded-2xl text-white relative overflow-hidden shadow-md">
            <div className="absolute bottom-0 right-0 translate-y-3 translate-x-3 opacity-10">
              <Award className="h-32 w-32" />
            </div>
            <span className="bg-brand-700 text-brand-100 text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-brand-600 tracking-wider">
              Graduation Goal
            </span>
            <h4 className="text-sm font-bold font-display mt-3">85% Minimum Required</h4>
            <p className="text-[10px] text-brand-200 mt-1 font-medium leading-relaxed">
              Zentriya LMS requires a minimum of 85% attendance rate for professional internship eligibility and verified course certificates.
            </p>
            <div className="mt-4 pt-3 border-t border-brand-800 flex justify-between items-center text-[10px] font-bold text-brand-100">
              <span>Your Current Standing</span>
              <span className={`px-2 py-0.5 rounded-lg ${attendanceRate >= 85 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'}`}>
                {attendanceRate >= 85 ? 'Qualified' : 'Unqualified'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Historical Logs Table & Month Filter */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            {/* Header with Month Filter */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
                Attendance Log Checklist
              </h3>
              
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-150 rounded-lg px-2 py-1">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="text-[10px] text-slate-700 font-bold bg-transparent outline-none cursor-pointer"
                >
                  <option value="all">All Months</option>
                  {uniqueMonths.map((m) => {
                    const [year, month] = (m as string).split('-');
                    const dateObj = new Date(parseInt(year), parseInt(month) - 1, 1);
                    const monthName = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
                    return (
                      <option key={m} value={m}>{monthName}</option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Logs Table */}
            <div className="overflow-x-auto text-[11px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-150">
                    <th className="px-4 py-3">Calendar Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Instructor Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {filteredLogs.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-slate-500">{rec.date}</td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                          rec.status === 'present' 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                            : rec.status === 'late'
                            ? 'bg-amber-50 border-amber-100 text-amber-700'
                            : 'bg-rose-50 border-rose-100 text-rose-700'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 max-w-[200px] truncate" title={rec.remarks}>
                        {rec.remarks || <span className="text-slate-300 italic">No notes left</span>}
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-12 text-center text-slate-400 font-semibold">
                        <div className="flex flex-col items-center gap-1.5 py-4">
                          <Calendar className="h-7 w-7 text-slate-300" />
                          <span>No presence records found in this month range.</span>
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
    </div>
  );
}
