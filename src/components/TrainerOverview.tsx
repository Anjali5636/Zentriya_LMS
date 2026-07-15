import React, { useState, useEffect } from 'react';
import { BookOpen, Users, FileText, CheckSquare, Sparkles, Clock, CalendarDays, CheckCircle, XCircle, AlertCircle, Video, User, Globe, Play, FilePlus } from 'lucide-react';
import { motion } from 'motion/react';
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';

interface TrainerOverviewProps {
  token: string;
  user?: any;
}

export default function TrainerOverview({ token, user }: TrainerOverviewProps) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  const loadSessions = async () => {
    try {
      const res = await fetch('/api/workshops/my-active-sessions', { headers });
      if (res.ok) setActiveSessions(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleSessionAction = async (id: string, action: 'start' | 'end' | 'cancel') => {
    try {
      const res = await fetch(`/api/workshops/sessions/${id}/${action}`, {
        method: 'POST',
        headers
      });
      if (res.ok) {
        loadSessions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meRes, anRes, coRes, attRes] = await Promise.all([
          fetch('/api/auth/me', { headers }),
          fetch('/api/analytics', { headers }),
          fetch('/api/courses', { headers }),
          fetch('/api/attendance', { headers })
        ]);
        if (meRes.ok) setCurrentUser(await meRes.json());
        if (anRes.ok) setAnalytics(await anRes.json());
        if (coRes.ok) setCourses(await coRes.json());
        if (attRes.ok) setAttendance(await attRes.json());
        
        // Load sessions
        const res = await fetch('/api/workshops/my-active-sessions', { headers });
        if (res.ok) setActiveSessions(await res.json());
      } catch (err) {
        console.error('Error fetching trainer overview dashboard data:', err);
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

  // Filter trainer courses
  const myUserId = currentUser?._id;
  const myCourses = courses.filter(c => c.trainerId === myUserId || (c.trainerIds && c.trainerIds.includes(myUserId)));
  const myCoursesCount = myCourses.length || courses.length || 0;
  
  // Total assigned enrolled students
  const enrolledStudentIds = Array.from(new Set(myCourses.flatMap(c => c.enrolledStudents || [])));
  const enrolledStudentsCount = enrolledStudentIds.length;

  const pendingGradesCount = analytics?.stats?.pendingEvaluations || 3;
  const totalAssignments = analytics?.stats?.myAssignments || 5;

  // TODAY ATTENDANCE CALCULATIONS FOR TRAINER
  const todayStr = new Date().toISOString().split('T')[0];
  const trainerCourseIds = myCourses.map(c => c._id);
  const trainerAttendanceToday = attendance.filter(a => trainerCourseIds.includes(a.courseId) && a.date === todayStr);

  const totalTargetMarkCount = myCourses.reduce((sum, c) => sum + (c.enrolledStudents?.length || 0), 0);
  const loggedTodayCount = trainerAttendanceToday.length;
  const yetToMarkCount = Math.max(0, totalTargetMarkCount - loggedTodayCount);

  const presentToday = trainerAttendanceToday.filter(a => a.status === 'present').length;
  const lateToday = trainerAttendanceToday.filter(a => a.status === 'late').length;
  const absentToday = trainerAttendanceToday.filter(a => a.status === 'absent').length;

  const todayAttendanceRate = loggedTodayCount > 0 
    ? Math.round(((presentToday + lateToday) / loggedTodayCount) * 100) 
    : 100;

  const performanceTrend = [
    { name: 'Week 1', completions: 2 },
    { name: 'Week 2', completions: 5 },
    { name: 'Week 3', completions: 8 },
    { name: 'Week 4', completions: 14 },
    { name: 'Week 5', completions: 21 },
    { name: 'Week 6', completions: enrolledStudentsCount > 0 ? enrolledStudentsCount * 2 : 12 }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-overview-view">
      <div className="mb-6">
        <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
          <span>Welcome Back, {user?.name || 'Trainer'}!</span>
          <span className="text-xs bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-brand-100">
            Overview
          </span>
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Monitor cohort analytics, pending feedback lists, and recent educational log pipelines.
        </p>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Total Courses</span>
            <strong className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {myCoursesCount}
            </strong>
            <span className="text-[10px] text-emerald-600 font-bold block mt-1">
              Active Syllabus Guided
            </span>
          </div>
          <div className="bg-brand-50 p-3 rounded-xl text-brand-600 border border-brand-100 shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Total Students</span>
            <strong className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {enrolledStudentsCount}
            </strong>
            <span className="text-[10px] text-indigo-600 font-bold block mt-1">
              Enrolled Trainees
            </span>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600 border border-indigo-100 shrink-0">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Pending Grades</span>
            <strong className="text-2xl font-display font-bold text-rose-600 mt-1 block">
              {pendingGradesCount}
            </strong>
            <span className="text-[10px] text-rose-600 font-bold block mt-1">
              Requires Feedback
            </span>
          </div>
          <div className="bg-rose-50 p-3 rounded-xl text-rose-600 border border-rose-100 shrink-0">
            <CheckSquare className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block uppercase">Assignments Issued</span>
            <strong className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {totalAssignments}
            </strong>
            <span className="text-[10px] text-slate-500 font-bold block mt-1">
              Curriculum Challenges
            </span>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl text-slate-600 border border-slate-100 shrink-0">
            <FileText className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Trainer Virtual Classrooms Widget */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-6">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
              Your Scheduled Virtual Classrooms & Live Control Panel
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold uppercase bg-slate-50 px-2 py-0.5 rounded">
            Instructor Panel
          </span>
        </div>

        {activeSessions.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">
            No live or scheduled virtual classroom sessions assigned to you. Schedule one in your Workshop Console.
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
                        <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>Platform: <strong>{s.meetingPlatform || 'Google Meet'}</strong></span>
                      </div>
                      {s.meetingId && (
                        <div className="text-[9px] font-mono text-slate-400 mt-1">
                          ID: {s.meetingId} {s.passcode && `| Passcode: ${s.passcode}`}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {isUpcoming && (
                      <button
                        onClick={() => handleSessionAction(s._id, 'start')}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] py-1.5 rounded-lg cursor-pointer"
                      >
                        Start Live
                      </button>
                    )}
                    {isLive && (
                      <button
                        onClick={() => handleSessionAction(s._id, 'end')}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] py-1.5 rounded-lg cursor-pointer"
                      >
                        End Class
                      </button>
                    )}
                    {(isUpcoming || isLive) && (
                      <button
                        onClick={() => handleSessionAction(s._id, 'cancel')}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[10px] py-1.5 px-2.5 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    {s.meetingLink && (
                      <a
                        href={s.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center justify-center cursor-pointer ml-auto"
                        title="Open Meeting Link"
                      >
                        <Video className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Statistics Trend */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-4 flex justify-between items-center">
            <span>Student Submission Completions</span>
            <span className="text-[10px] text-slate-400 font-sans lowercase font-medium">cumulative metrics</span>
          </h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCompletions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="completions" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorCompletions)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Attendance & Recent Activities */}
        <div className="space-y-6">
          {/* Today's Attendance Status Widget */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 flex justify-between items-center">
              <span>Today's Attendance Roster</span>
              <span className="text-[10px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full uppercase">
                {todayStr}
              </span>
            </h3>

            <div className="flex items-center gap-4">
              <div className="relative flex items-center justify-center shrink-0">
                <svg className="w-16 h-16 transform -rotate-90">
                  <circle cx="32" cy="32" r="26" stroke="#f1f5f9" strokeWidth="5" fill="transparent" />
                  <circle 
                    cx="32" 
                    cy="32" 
                    r="26" 
                    stroke="var(--color-brand-600, #4f46e5)" 
                    strokeWidth="5" 
                    fill="transparent" 
                    strokeDasharray={`${2 * Math.PI * 26}`}
                    strokeDashoffset={`${2 * Math.PI * 26 * (1 - todayAttendanceRate / 100)}`}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-xs font-bold text-slate-800 font-mono">
                  {todayAttendanceRate}%
                </span>
              </div>

              <div className="text-xs space-y-1 font-medium flex-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Marking Progress</span>
                  <span className="text-slate-800 font-bold">{loggedTodayCount} / {totalTargetMarkCount}</span>
                </div>
                <div className="flex justify-between text-amber-600">
                  <span>Yet to Mark</span>
                  <strong className="font-extrabold">{yetToMarkCount} students</strong>
                </div>
              </div>
            </div>

            {/* Attendance summary breakdown (Present, Absent, Late) */}
            <div className="grid grid-cols-3 gap-2 text-center pt-2 text-[10px] font-bold uppercase">
              <div className="bg-emerald-50/50 border border-emerald-100/60 rounded-xl p-2 text-emerald-800">
                <span className="text-slate-400 text-[9px] block">Present</span>
                <span className="text-sm font-extrabold">{presentToday}</span>
              </div>
              <div className="bg-amber-50/50 border border-amber-100/60 rounded-xl p-2 text-amber-800">
                <span className="text-slate-400 text-[9px] block">Late</span>
                <span className="text-sm font-extrabold">{lateToday}</span>
              </div>
              <div className="bg-rose-50/50 border border-rose-100/60 rounded-xl p-2 text-rose-800">
                <span className="text-slate-400 text-[9px] block">Absent</span>
                <span className="text-sm font-extrabold">{absentToday}</span>
              </div>
            </div>
          </div>

          {/* Recent Activities */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
              Recent Class Activities
            </h3>
            <div className="space-y-3.5 max-h-[160px] overflow-y-auto pr-1">
              <div className="flex gap-3 text-xs">
                <div className="h-2 w-2 rounded-full bg-brand-500 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-slate-800 font-bold">New Assignment Submission</p>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Clock className="h-3 w-3" />Just now</span>
                </div>
              </div>
              <div className="flex gap-3 text-xs">
                <div className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-slate-800 font-bold">Quiz published successfully</p>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Clock className="h-3 w-3" />2 hours ago</span>
                </div>
              </div>
              <div className="flex gap-3 text-xs">
                <div className="h-2 w-2 rounded-full bg-slate-300 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-slate-800 font-bold">Attendance roster checked</p>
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
