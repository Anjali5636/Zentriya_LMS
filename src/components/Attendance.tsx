import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, Search, CheckCircle, XCircle, Calendar, BookOpen, 
  Clock, AlertCircle, Save, Info, Filter, Download, Edit2, 
  Trash2, Users, FileText, RefreshCw, UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Attendance as AttendanceType, Course } from '../types';

interface AttendanceProps {
  token: string;
}

export default function Attendance({ token }: AttendanceProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceType[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterTrainer, setFilterTrainer] = useState('all');
  const [filterStudent, setFilterStudent] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('');

  // Editing state
  const [editingRecord, setEditingRecord] = useState<AttendanceType | null>(null);
  const [editStatus, setEditStatus] = useState<'present' | 'absent' | 'late'>('present');
  const [editRemarks, setEditRemarks] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Deleting state
  const [deletingRecord, setDeletingRecord] = useState<AttendanceType | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Notifications
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const [coursesRes, usersRes, attRes] = await Promise.all([
        fetch('/api/courses', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/attendance', { headers })
      ]);

      if (coursesRes.ok) {
        setCourses(await coursesRes.json());
      }
      
      if (usersRes.ok) {
        const usersList = await usersRes.json();
        setStudents(usersList.filter((u: any) => u.role === 'student'));
        setTrainers(usersList.filter((u: any) => u.role === 'trainer' || u.role === 'admin'));
      }

      if (attRes.ok) {
        setAttendanceRecords(await attRes.json());
      }
    } catch (err) {
      console.error('Error fetching attendance sub-data:', err);
      setErrorMsg('Failed to load roster records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Filter logic
  const filteredRecords = attendanceRecords.filter((rec) => {
    // Search query match (student name, email, date)
    const matchesSearch = 
      (rec.studentName?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (rec.studentEmail?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      rec.date.includes(searchQuery);

    // Filter Course
    const matchesCourse = filterCourse === 'all' || rec.courseId === filterCourse;

    // Filter Trainer
    const matchesTrainer = filterTrainer === 'all' || rec.trainerId === filterTrainer || rec.markedBy === filterTrainer;

    // Filter Student
    const matchesStudent = filterStudent === 'all' || rec.studentId === filterStudent;

    // Filter Status
    const matchesStatus = filterStatus === 'all' || rec.status === filterStatus;

    // Filter Date
    const matchesDate = !filterDate || rec.date === filterDate;

    return matchesSearch && matchesCourse && matchesTrainer && matchesStudent && matchesStatus && matchesDate;
  });

  // Stats calculation on the filtered records list (or entire DB depending on preference - usually filtered records or overall course selection)
  const totalStudentsCount = students.length;
  const presentCount = filteredRecords.filter(r => r.status === 'present').length;
  const absentCount = filteredRecords.filter(r => r.status === 'absent').length;
  const lateCount = filteredRecords.filter(r => r.status === 'late').length;
  
  const totalRosterChecks = filteredRecords.length;
  const presentOrLate = presentCount + lateCount;
  const attendancePercentage = totalRosterChecks > 0 ? Math.round((presentOrLate / totalRosterChecks) * 100) : 100;

  // Edit action
  const handleOpenEdit = (rec: AttendanceType) => {
    setEditingRecord(rec);
    setEditStatus(rec.status);
    setEditRemarks(rec.remarks || '');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSaveEdit = async () => {
    if (!editingRecord) return;
    setSavingEdit(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/attendance/${editingRecord._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status: editStatus,
          remarks: editRemarks
        })
      });

      if (res.ok) {
        // Refresh local history
        const attRes = await fetch('/api/attendance', { headers });
        if (attRes.ok) setAttendanceRecords(await attRes.json());
        setSuccessMsg('Attendance record updated successfully.');
        setEditingRecord(null);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Failed to update record.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error updating record.');
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete action (Admin only)
  const handleDeleteRecord = async () => {
    if (!deletingRecord) return;
    setDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/attendance/${deletingRecord._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        // Refresh local history
        const attRes = await fetch('/api/attendance', { headers });
        if (attRes.ok) setAttendanceRecords(await attRes.json());
        setSuccessMsg('Attendance record deleted successfully.');
        setDeletingRecord(null);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Failed to delete record.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error deleting record.');
    } finally {
      setDeleting(false);
    }
  };

  // CSV Export helper
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) {
      alert('No records available to export.');
      return;
    }

    const headersLine = ['Student Name', 'Student Email', 'Course Title', 'Date', 'Status', 'Remarks', 'Marked By Trainer'];
    const csvRows = [
      headersLine.join(','),
      ...filteredRecords.map(r => [
        `"${r.studentName || 'Unknown Student'}"`,
        `"${r.studentEmail || ''}"`,
        `"${r.courseTitle || 'Unknown Course'}"`,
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
    link.setAttribute('download', `Enterprise_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="admin-attendance-dashboard">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-brand-600" />
            <span>Attendance Administration</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Review enterprise wide student attendance rosters, search with custom parameters, edit logs, and export spreadsheet audit compliance reports.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={filteredRecords.length === 0}
          className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-50 text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-brand-500/10 transition-colors"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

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

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {/* Overall Percentage Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance Rate</span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-extrabold text-slate-950 font-display">{attendancePercentage}%</span>
          </div>
          <div className="mt-2.5 w-full bg-slate-100 rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full transition-all duration-500 ${
                attendancePercentage >= 85 ? 'bg-emerald-500' : attendancePercentage >= 75 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${attendancePercentage}%` }}
            ></div>
          </div>
          <span className="text-[9px] text-slate-400 mt-2 font-semibold">Overall filtered standings</span>
        </div>

        {/* Total Students Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Students</span>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-slate-950 font-display">{totalStudentsCount}</span>
          </div>
          <span className="text-[9px] text-slate-500 mt-2 font-medium flex items-center gap-1">
            <Users className="h-3 w-3 text-slate-400" />
            <span>Enrolled in academic system</span>
          </span>
        </div>

        {/* Present Days Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Present Logs</span>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-emerald-600 font-display">{presentCount}</span>
          </div>
          <span className="text-[9px] text-emerald-600 mt-2 font-medium flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            <span>Fully marked present</span>
          </span>
        </div>

        {/* Late Days Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Late Logs</span>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-amber-500 font-display">{lateCount}</span>
          </div>
          <span className="text-[9px] text-amber-500 mt-2 font-medium flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Late arrival exceptions</span>
          </span>
        </div>

        {/* Absent Days Card */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Absent Logs</span>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-rose-500 font-display">{absentCount}</span>
          </div>
          <span className="text-[9px] text-rose-500 mt-2 font-medium flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            <span>Unexcused absences</span>
          </span>
        </div>
      </div>

      {/* FILTERS PANEL */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4 mb-6">
        <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
          <Filter className="h-4 w-4 text-slate-400" />
          <span>Roster Query Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {/* Search bar */}
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Name, email, date..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border rounded-xl pl-8.5 pr-3 py-2 bg-slate-50 border-slate-200 outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {/* Course filter */}
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Course</label>
            <select
              value={filterCourse}
              onChange={(e) => setFilterCourse(e.target.value)}
              className="border rounded-xl p-2 bg-slate-50 border-slate-200 outline-none text-slate-700 font-medium"
            >
              <option value="all">All Courses</option>
              {courses.map(c => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>

          {/* Trainer filter */}
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Trainer</label>
            <select
              value={filterTrainer}
              onChange={(e) => setFilterTrainer(e.target.value)}
              className="border rounded-xl p-2 bg-slate-50 border-slate-200 outline-none text-slate-700 font-medium"
            >
              <option value="all">All Trainers</option>
              {trainers.map(t => (
                <option key={t._id} value={t._id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Student filter */}
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Student</label>
            <select
              value={filterStudent}
              onChange={(e) => setFilterStudent(e.target.value)}
              className="border rounded-xl p-2 bg-slate-50 border-slate-200 outline-none text-slate-700 font-medium"
            >
              <option value="all">All Students</option>
              {students.map(s => (
                <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Attendance Status filter */}
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border rounded-xl p-2 bg-slate-50 border-slate-200 outline-none text-slate-700 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
            </select>
          </div>

          {/* Date filter */}
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Specific Date</label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="border rounded-xl p-2 bg-slate-50 border-slate-200 outline-none text-slate-700 font-medium"
            />
          </div>
        </div>
      </div>

      {/* ATTENDANCE RECORDS GRID/TABLE */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto text-[11px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200/60">
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Course</th>
                  <th className="px-6 py-4">Check Date</th>
                  <th className="px-6 py-4">Presence Status</th>
                  <th className="px-6 py-4">Remarks</th>
                  <th className="px-6 py-4">Marked By</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {filteredRecords.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900 flex items-center gap-2.5">
                      <div className="h-6 w-6 rounded-full bg-slate-100 text-slate-600 font-display flex items-center justify-center text-[10px] font-extrabold uppercase">
                        {(rec.studentName || 'S').charAt(0)}
                      </div>
                      <div>
                        <span>{rec.studentName || 'Unknown Student'}</span>
                        <span className="block text-[9px] text-slate-400 font-medium font-mono">{rec.studentEmail}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-slate-800 font-semibold">{rec.courseTitle || 'Unknown Course'}</td>
                    <td className="px-6 py-3.5 font-mono text-slate-500">{rec.date}</td>
                    <td className="px-6 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                        rec.status === 'present' 
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                          : rec.status === 'late'
                          ? 'bg-amber-50 border-amber-100 text-amber-700'
                          : 'bg-rose-50 border-rose-100 text-rose-700'
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 max-w-[150px] truncate" title={rec.remarks}>
                      {rec.remarks || <span className="text-slate-300 italic">No notes</span>}
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 text-[10px]">{rec.trainerName || 'Trainer'}</td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(rec)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
                          title="Edit Record"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingRecord(rec)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Delete Record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-semibold">
                      <div className="flex flex-col items-center gap-1.5 py-6">
                        <AlertCircle className="h-6 w-6 text-slate-300" />
                        <span>No attendance entries matching current search or filters.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EDIT ATTENDANCE DIALOG MODAL */}
      <AnimatePresence>
        {editingRecord && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="edit-attendance-dialog"
            >
              <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wide border-b pb-2">
                Edit Attendance Record
              </h3>
              
              <div className="text-xs space-y-3.5 font-medium">
                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Student</span>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Date</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <strong className="text-slate-800">{editingRecord.studentName}</strong>
                    <span className="font-mono text-slate-500">{editingRecord.date}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase mt-1">Course: {editingRecord.courseTitle}</span>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1.5">Presence Status</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditStatus('present')}
                      className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl border text-[10px] font-bold uppercase transition-all cursor-pointer ${
                        editStatus === 'present'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Present</span>
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => setEditStatus('late')}
                      className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl border text-[10px] font-bold uppercase transition-all cursor-pointer ${
                        editStatus === 'late'
                          ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>Late</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditStatus('absent')}
                      className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl border text-[10px] font-bold uppercase transition-all cursor-pointer ${
                        editStatus === 'absent'
                          ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Absent</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">Administrative Remarks / Notes</label>
                  <input
                    type="text"
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    placeholder="E.g. Medical certificate verified, excused absence..."
                    className="w-full border rounded-xl p-2.5 outline-none focus:border-brand-500 text-xs bg-slate-50/50"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t mt-4">
                <button 
                  onClick={() => setEditingRecord(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveEdit}
                  disabled={savingEdit}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* DELETE CONFIRMATION DIALOG MODAL (Admin only) */}
        {deletingRecord && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="delete-record-dialog"
            >
              <div className="flex items-center gap-3 text-rose-600">
                <div className="p-2 bg-rose-50 rounded-full">
                  <Trash2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Delete Attendance Record?</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Are you sure you want to permanently delete the attendance record of <strong className="text-slate-800">{deletingRecord.studentName}</strong> for <strong className="text-slate-800">{deletingRecord.date}</strong> in <strong className="text-slate-800">{deletingRecord.courseTitle}</strong>?
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button 
                  onClick={() => setDeletingRecord(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteRecord}
                  disabled={deleting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/15 cursor-pointer"
                >
                  {deleting ? 'Deleting...' : 'Yes, Delete Record'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
