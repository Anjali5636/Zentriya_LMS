import React, { useState, useEffect } from 'react';
import { 
  Users, BookOpen, Briefcase, CheckSquare, Sparkles, TrendingUp, ArrowUpRight, 
  UserCheck, ShieldAlert, Award, CalendarDays, Video, Clock, User, Globe
} from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

interface DashboardProps {
  token: string;
  user?: any;
}

export default function Dashboard({ token, user }: DashboardProps) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [analyticsRes, usersRes, attendanceRes, sessionsRes] = await Promise.all([
          fetch('/api/analytics', { headers }),
          fetch('/api/users', { headers }),
          fetch('/api/attendance', { headers }),
          fetch('/api/workshops/my-active-sessions', { headers }).catch(() => null)
        ]);

        if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
        if (usersRes.ok) setUsers(await usersRes.json());
        if (attendanceRes.ok) setAttendance(await attendanceRes.json());
        if (sessionsRes && sessionsRes.ok) setActiveSessions(await sessionsRes.json());
      } catch (err) {
        console.error('Error fetching admin dashboard sub-data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  // Calculate stats
  const totalStudents = users.filter(u => u.role === 'student').length;
  const totalTrainers = users.filter(u => u.role === 'trainer').length;
  const totalCourses = analytics?.stats?.totalCourses || 0;
  const totalInternships = analytics?.stats?.totalInternships || 0;

  // Attendance metrics
  const todayStr = new Date().toISOString().split('T')[0];
  const totalAttRecords = attendance.length;
  const presentRecordsCount = attendance.filter(a => a.status === 'present').length;
  const lateRecordsCount = attendance.filter(a => a.status === 'late').length;
  const attendanceRate = totalAttRecords > 0 ? Math.round(((presentRecordsCount + lateRecordsCount) / totalAttRecords) * 100) : 100;

  const presentToday = attendance.filter(a => a.date === todayStr && a.status === 'present').length;
  const absentToday = attendance.filter(a => a.date === todayStr && a.status === 'absent').length;
  const lateToday = attendance.filter(a => a.date === todayStr && a.status === 'late').length;

  // Recent activities (mock logs & real recent enrollments mixed for richness)
  const recentEnrolments = analytics?.recentEnrolments || [];
  
  // Custom mock charts data
  const enrollmentTrendData = [
    { name: 'Jan', students: 5 },
    { name: 'Feb', students: 8 },
    { name: 'Mar', students: 12 },
    { name: 'Apr', students: 18 },
    { name: 'May', students: 25 },
    { name: 'Jun', students: totalStudents }
  ];

  const attendanceChartData = [
    { name: 'Mon', rate: 95 },
    { name: 'Tue', rate: 92 },
    { name: 'Wed', rate: 96 },
    { name: 'Thu', rate: 90 },
    { name: 'Fri', rate: attendanceRate }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans">
      <div className="mb-6">
        <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
          <span>Welcome Back, {user?.name || 'Administrator'}!</span>
          <span className="text-xs bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-brand-100">
            Analytics Live
          </span>
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Real-time metrics, active enrolments, trainer bandwidth, and placement pipeline logs.
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Total Students */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase tracking-wider">Total Students</span>
            <strong className="text-2xl font-display font-extrabold text-slate-900 mt-1 block">
              {totalStudents}
            </strong>
            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5 mt-1">
              <TrendingUp className="h-3 w-3" /> +15% from last month
            </span>
          </div>
          <div className="bg-brand-50 p-3 rounded-xl text-brand-600 border border-brand-100 shrink-0">
            <Users className="h-5 w-5" />
          </div>
        </div>

        {/* Total Trainers */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase tracking-wider">Total Trainers</span>
            <strong className="text-2xl font-display font-extrabold text-slate-900 mt-1 block">
              {totalTrainers}
            </strong>
            <span className="text-[10px] text-indigo-600 font-bold block mt-1">
              Live Mentors
            </span>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600 border border-indigo-100 shrink-0">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        {/* Total Courses */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase tracking-wider">Total Courses</span>
            <strong className="text-2xl font-display font-extrabold text-slate-900 mt-1 block">
              {totalCourses}
            </strong>
            <span className="text-[10px] text-emerald-600 font-bold block mt-1">
              Published & verified
            </span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600 border border-emerald-100 shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        {/* Total Internships */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase tracking-wider">Total Internships</span>
            <strong className="text-2xl font-display font-extrabold text-slate-900 mt-1 block">
              {totalInternships}
            </strong>
            <span className="text-[10px] text-blue-600 font-bold block mt-1">
              Active openings
            </span>
          </div>
          <div className="bg-blue-50 p-3 rounded-xl text-blue-600 border border-blue-100 shrink-0">
            <Briefcase className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Academy Live Virtual Classrooms Overview */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-6">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
              Academy Live & Upcoming Virtual Classrooms
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold uppercase bg-slate-50 px-2 py-0.5 rounded">
            Academy Overview
          </span>
        </div>

        {activeSessions.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">
            No live or scheduled virtual classroom sessions currently active in the system.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeSessions.map((s) => {
              const isLive = s.status === 'Live';
              const isUpcoming = !s.status || s.status === 'Upcoming';
              const isCompleted = s.status === 'Completed';
              return (
                <div key={s._id} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex flex-col justify-between hover:shadow-md transition-all">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <span className="bg-indigo-50 text-indigo-700 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md">
                        Day {s.day}
                      </span>
                      {isLive ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full animate-pulse">
                          Live Now
                        </span>
                      ) : (
                        <span className="bg-slate-200 text-slate-600 text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                          {s.status || 'Upcoming'}
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900 text-xs line-clamp-1">{s.title}</h4>
                      <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{s.description || 'Virtual live classroom lecture.'}</p>
                    </div>

                    <div className="text-[10px] text-slate-600 space-y-1 bg-white p-2.5 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{s.startTime || '10:00 AM'} - {s.endTime || '12:00 PM'} ({s.duration || '2 hrs'})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>Instructor: <strong>{s.instructorName || 'Academy Trainer'}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>Platform: <strong>{s.meetingPlatform || 'Google Meet'}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2 justify-end">
                    {s.meetingLink && (
                      <a
                        href={s.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="py-1 py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] rounded-lg flex items-center gap-1 cursor-pointer"
                        title="Audit Meeting link"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>Audit Class</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Attendance Summary Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
              Attendance Summary
            </h3>
            <div className="flex items-center gap-4">
              <div className="relative flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 transform -rotate-90">
                  <circle cx="40" cy="40" r="32" stroke="#f1f5f9" strokeWidth="6" fill="transparent" />
                  <circle 
                    cx="40" 
                    cy="40" 
                    r="32" 
                    stroke="var(--color-brand-600, #4f46e5)" 
                    strokeWidth="6" 
                    fill="transparent" 
                    strokeDasharray={`${2 * Math.PI * 32}`}
                    strokeDashoffset={`${2 * Math.PI * 32 * (1 - attendanceRate / 100)}`}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-sm font-bold text-slate-800 font-mono">
                  {attendanceRate}%
                </span>
              </div>
              <div className="text-xs space-y-1 font-medium flex-1">
                <div className="flex justify-between items-center text-slate-700">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-brand-600"></span>
                    <span>Overall Attendance</span>
                  </span>
                  <strong className="text-slate-900">{attendanceRate}%</strong>
                </div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>Total Records</span>
                  <strong className="text-slate-800">{totalAttRecords}</strong>
                </div>
              </div>
            </div>

            {/* Today's Stats Breakdown */}
            <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
              <div className="p-1.5 bg-emerald-50/50 rounded-xl border border-emerald-100/60">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Present Today</span>
                <span className="text-sm font-extrabold text-emerald-600 font-display">{presentToday}</span>
              </div>
              <div className="p-1.5 bg-amber-50/50 rounded-xl border border-amber-100/60">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Late Today</span>
                <span className="text-sm font-extrabold text-amber-500 font-display">{lateToday}</span>
              </div>
              <div className="p-1.5 bg-rose-50/50 rounded-xl border border-rose-100/60">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Absent Today</span>
                <span className="text-sm font-extrabold text-rose-500 font-display">{absentToday}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 p-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] text-slate-400 leading-normal font-semibold">
            Attendance Rate tracks Present and Late arrivals against required 85% threshold.
          </div>
        </div>

        {/* Recharts Area Chart for Enrolment Trends */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex justify-between items-center">
            <span>Enrolment Trend Analytics</span>
            <span className="text-[10px] text-slate-400 font-sans lowercase font-medium">cumulative registered students</span>
          </h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={enrollmentTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="students" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorStudents)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts & Quick Actions & Recent Activities Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions Panel */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
            LMS Quick Administrative Actions
          </h3>
          <div className="space-y-2.5">
            <div className="p-3 bg-brand-50/50 hover:bg-brand-50 border border-brand-100/40 rounded-xl transition-all cursor-pointer flex justify-between items-center group">
              <div>
                <strong className="text-xs font-bold text-brand-900 block">Manage Students</strong>
                <span className="text-[10px] text-brand-600 font-medium">Add, edit, or view detailed enrollment statistics</span>
              </div>
              <ArrowUpRight className="h-4 w-4 text-brand-500 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>

            <div className="p-3 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100/40 rounded-xl transition-all cursor-pointer flex justify-between items-center group">
              <div>
                <strong className="text-xs font-bold text-indigo-900 block">Manage Courses</strong>
                <span className="text-[10px] text-indigo-600 font-medium">Update modules, curriculum plans, and instructors</span>
              </div>
              <ArrowUpRight className="h-4 w-4 text-indigo-500 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>

            <div className="p-3 bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100/40 rounded-xl transition-all cursor-pointer flex justify-between items-center group">
              <div>
                <strong className="text-xs font-bold text-emerald-900 block">Issue Credentials</strong>
                <span className="text-[10px] text-emerald-600 font-medium">Generate digital certifications with cryptographic hash</span>
              </div>
              <ArrowUpRight className="h-4 w-4 text-emerald-500 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
        </div>

        {/* Recharts Attendance Bar Chart */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4">
            Daily Attendance Status
          </h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="rate" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={16}>
                  {attendanceChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 4 ? '#4f46e5' : '#818cf8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
            Recent Activity Feed
          </h3>
          <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
            {recentEnrolments.map((act: any) => (
              <div key={act.id} className="py-2.5 flex justify-between items-start text-xs">
                <div className="pr-2">
                  <span className="font-bold text-slate-800 block leading-tight">{act.name}</span>
                  <span className="text-[10px] text-slate-400 font-medium block mt-0.5">Enrolled Student Account</span>
                </div>
                <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono shrink-0">
                  {new Date(act.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
            {recentEnrolments.length === 0 && (
              <div className="py-6 text-center text-slate-400 font-medium">No system registrations found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
