import React, { useState, useEffect } from 'react';
import { BookOpen, FileText, CheckSquare, Sparkles, Clock, Calendar, Award, CheckCircle, XCircle, AlertCircle, Video, User, Globe, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

interface StudentOverviewProps {
  token: string;
  user?: any;
}

export default function StudentOverview({ token, user }: StudentOverviewProps) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [systemSettings, setSystemSettings] = useState<any>(null);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  const handleJoinSession = async (id: string, meetingLink: string) => {
    try {
      await fetch(`/api/workshops/sessions/${id}/join`, {
        method: 'POST',
        headers
      });
    } catch (err) {
      console.error('Error logging session attendance:', err);
    }
    window.open(meetingLink, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [anRes, coRes, attRes, settingsRes, sessionsRes] = await Promise.all([
          fetch('/api/analytics', { headers }),
          fetch('/api/enrollments/my-courses', { headers }),
          fetch('/api/attendance', { headers }),
          fetch('/api/settings').catch(() => null),
          fetch('/api/workshops/my-active-sessions', { headers }).catch(() => null)
        ]);
        if (anRes.ok) setAnalytics(await anRes.json());
        if (coRes.ok) setCourses(await coRes.json());
        if (attRes.ok) setAttendance(await attRes.json());
        if (settingsRes && settingsRes.ok) setSystemSettings(await settingsRes.json());
        if (sessionsRes && sessionsRes.ok) setActiveSessions(await sessionsRes.json());
      } catch (err) {
        console.error('Error fetching student overview dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const myEnrolledCoursesCount = courses.length || 0;
  const pendingAssignmentsCount = analytics?.stats?.pendingAssignments || 0;
  const upcomingTestsCount = analytics?.stats?.pendingQuizzes || 0;

  // LIVE ATTENDANCE CALCULATIONS
  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecord = attendance.find(a => a.date === todayStr);
  const todayStatus = todayRecord ? todayRecord.status : 'not marked yet';

  const totalLogs = attendance.length;
  const presentCount = attendance.filter(a => a.status === 'present').length;
  const lateCount = attendance.filter(a => a.status === 'late').length;
  const attendanceRate = totalLogs > 0 ? Math.round(((presentCount + lateCount) / totalLogs) * 100) : 100;

  const weekProgressData = [
    { name: 'Mon', hours: 1.5 },
    { name: 'Tue', hours: 3.2 },
    { name: 'Wed', hours: 0.8 },
    { name: 'Thu', hours: 4.5 },
    { name: 'Fri', hours: 2.1 },
    { name: 'Sat', hours: 5.0 },
    { name: 'Sun', hours: 1.2 }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-overview-view">
      {/* Banner / Welcome Header */}
      <div 
        className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-sm mb-6 relative overflow-hidden bg-cover bg-center"
        style={systemSettings?.homepageBannerImage ? { backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.95)), url(${systemSettings.homepageBannerImage})` } : undefined}
      >
        <div className="absolute right-0 top-0 h-full w-1/3 bg-radial from-brand-50/40 to-transparent pointer-events-none" />
        <div className="relative z-10">
          <span className="text-[10px] bg-brand-50/90 backdrop-blur-xs text-brand-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider border border-brand-100 flex items-center gap-1.5 w-fit mb-3">
            <Sparkles className="h-3.5 w-3.5 text-brand-600 fill-brand-600 animate-pulse" /> Student Workspace
          </span>
          <h1 className="text-xl md:text-2xl font-bold font-display text-slate-900 tracking-tight leading-tight">
            Welcome Back, {user?.name || 'Student'}!
          </h1>
          <p className="text-xs text-slate-500 mt-1.5 font-medium max-w-xl">
            Access enrolled syllabus courses, complete pending assignments, and monitor your attendance rate.
          </p>
        </div>
      </div>

      {/* Grid Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Enrolled Courses</span>
            <strong className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {myEnrolledCoursesCount}
            </strong>
            <span className="text-[10px] text-emerald-600 font-bold block mt-1">
              Currently Studying
            </span>
          </div>
          <div className="bg-brand-50 p-3 rounded-xl text-brand-600 border border-brand-100 shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Pending Assignments</span>
            <strong className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {pendingAssignmentsCount}
            </strong>
            <span className="text-[10px] text-indigo-600 font-bold block mt-1">
              Due This Week
            </span>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600 border border-indigo-100 shrink-0">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Upcoming Tests</span>
            <strong className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {upcomingTestsCount}
            </strong>
            <span className="text-[10px] text-rose-600 font-bold block mt-1">
              Awaiting Attempt
            </span>
          </div>
          <div className="bg-rose-50 p-3 rounded-xl text-rose-600 border border-rose-100 shrink-0">
            <CheckSquare className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Attendance Summary</span>
            <strong className="text-2xl font-display font-bold text-emerald-600 mt-1 block">
              {attendanceRate}%
            </strong>
            <span className="text-[10px] text-slate-500 font-bold block mt-1">
              Roster Presence Rate
            </span>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl text-slate-600 border border-slate-100 shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Live & Upcoming Virtual Classrooms Dashboard Widget */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-6">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
              Your Live & Scheduled Virtual Classrooms
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold uppercase bg-slate-50 px-2 py-0.5 rounded">
            Real-Time Sessions
          </span>
        </div>

        {activeSessions.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">
            No live or scheduled virtual classroom sessions found for your active courses.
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
                      {s.meetingId && (
                        <div className="text-[9px] font-mono text-slate-400 mt-1">
                          ID: {s.meetingId} {s.passcode && `| Passcode: ${s.passcode}`}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                    <button
                      disabled={!isLive || !s.meetingLink}
                      onClick={() => handleJoinSession(s._id, s.meetingLink)}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-center font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        isLive 
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>Join Classroom</span>
                    </button>
                    {s.recordingLink && (
                      <a
                        href={s.recordingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                        title="Watch Class Recording"
                      >
                        <Play className="h-3.5 w-3.5 text-brand-400" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Grid: Charts & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly study trend chart */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex justify-between items-center">
            <span>Weekly Study Progress Overview</span>
            <span className="text-[10px] text-slate-400 font-sans lowercase font-medium">active hours tracker</span>
          </h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekProgressData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorStudyHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="hours" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorStudyHours)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Attendance Status & Recent Alerts */}
        <div className="space-y-6">
          {/* Today's Attendance Status Card */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 flex justify-between items-center">
              <span>Today's Roster Status</span>
              <span className="text-[10px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full uppercase">
                {todayStr}
              </span>
            </h3>

            <div className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-full bg-slate-50 border shrink-0">
                {todayStatus === 'present' ? (
                  <CheckCircle className="h-6 w-6 text-emerald-600 animate-pulse" />
                ) : todayStatus === 'late' ? (
                  <Clock className="h-6 w-6 text-amber-500 animate-pulse" />
                ) : todayStatus === 'absent' ? (
                  <XCircle className="h-6 w-6 text-rose-500 animate-pulse" />
                ) : (
                  <AlertCircle className="h-6 w-6 text-slate-400" />
                )}
              </div>

              <div className="text-xs font-medium space-y-0.5">
                <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Your Presence Status</span>
                <span className={`text-sm font-extrabold uppercase ${
                  todayStatus === 'present' ? 'text-emerald-600' :
                  todayStatus === 'late' ? 'text-amber-500' :
                  todayStatus === 'absent' ? 'text-rose-500' : 'text-slate-500'
                }`}>
                  {todayStatus === 'not marked yet' ? 'Not Checked Yet' : todayStatus}
                </span>
                <span className="block text-[9px] text-slate-400">
                  {todayStatus === 'not marked yet' 
                    ? 'Wait for the class instructor to take presence today.' 
                    : `Your stand-in status was logged by the session trainer.`}
                </span>
              </div>
            </div>
          </div>

          {/* Recent Notifications */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
              Recent Alerts & Handouts
            </h3>
            <div className="space-y-3.5 max-h-[160px] overflow-y-auto pr-1">
              <div className="flex gap-3 text-xs">
                <div className="h-2 w-2 rounded-full bg-brand-500 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-slate-800 font-bold">New Lecture Uploaded</p>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Clock className="h-3 w-3" />Just now</span>
                </div>
              </div>
              <div className="flex gap-3 text-xs">
                <div className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-slate-800 font-bold">Assignment Graded successfully</p>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Clock className="h-3 w-3" />4 hours ago</span>
                </div>
              </div>
              <div className="flex gap-3 text-xs">
                <div className="h-2 w-2 rounded-full bg-slate-300 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-slate-800 font-bold">Certificates verification node completed</p>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Clock className="h-3 w-3" />Yesterday</span>
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
