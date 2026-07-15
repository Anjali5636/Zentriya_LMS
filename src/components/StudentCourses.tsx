import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Sparkles, Check, GraduationCap, Clock, Compass, BookCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course } from '../types';

interface StudentCoursesProps {
  token: string;
}

export default function StudentCourses({ token }: StudentCoursesProps) {
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [systemSettings, setSystemSettings] = useState<any>(null);

  const headers = { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };

  const fetchCoursesAndProgress = async () => {
    try {
      const [coursesRes, meRes, progressRes, settingsRes] = await Promise.all([
        fetch('/api/courses', { headers }),
        fetch('/api/auth/me', { headers }),
        fetch('/api/progress/my', { headers }),
        fetch('/api/settings').catch(() => null)
      ]);
      
      if (settingsRes && settingsRes.ok) {
        setSystemSettings(await settingsRes.json());
      }
      
      if (coursesRes.ok && meRes.ok) {
        const allCourses = await coursesRes.json();
        const me = await meRes.json();
        const progressList = progressRes.ok ? await progressRes.json() : [];
        setCurrentUser(me);

        // Map course with overallProgress
        const mapped = allCourses.map((c: any) => {
          const matchedProgress = progressList.find((p: any) => p.courseId === c._id);
          return {
            ...c,
            overallProgress: matchedProgress ? matchedProgress.overallProgress : 0
          };
        });

        setCourses(mapped);
        
        const savedId = localStorage.getItem('student_focus_course_id');
        if (savedId && mapped.some((c: any) => c._id === savedId)) {
          setSelectedCourseId(savedId);
        } else if (mapped.length > 0) {
          setSelectedCourseId(mapped[0]._id);
          localStorage.setItem('student_focus_course_id', mapped[0]._id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoursesAndProgress();
  }, [token]);

  const handleSelectCourse = (id: string) => {
    setSelectedCourseId(id);
    localStorage.setItem('student_focus_course_id', id);
  };

  const handleEnroll = async (courseId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await fetch('/api/enrollments/enroll', {
        method: 'POST',
        headers,
        body: JSON.stringify({ courseId })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage('You have successfully enrolled in this course.');
        
        // Optimistic UI update: transition instantly
        if (currentUser) {
          setCourses(prev => prev.map(c => {
            if (c._id === courseId) {
              return {
                ...c,
                enrolledStudents: Array.from(new Set([...(c.enrolledStudents || []), currentUser.id])),
                overallProgress: 0
              };
            }
            return c;
          }));
        }
        
        // Sync fully with database
        setTimeout(() => {
          fetchCoursesAndProgress();
        }, 800);
      } else {
        setErrorMessage(data.message || 'Could not complete enrollment.');
      }
    } catch (e) {
      console.error(e);
      setErrorMessage('An unexpected error occurred during enrollment.');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const enrolledCourses = courses.filter((c) => currentUser ? (c.enrolledStudents || []).includes(currentUser.id) : false);
  const availableCourses = courses.filter((c) => currentUser ? !(c.enrolledStudents || []).includes(currentUser.id) : true);

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-courses-view">
      {/* Banner / Welcome Header */}
      <div 
        className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-sm mb-8 relative overflow-hidden bg-cover bg-center"
        style={systemSettings?.homepageBannerImage ? { backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.95)), url(${systemSettings.homepageBannerImage})` } : undefined}
      >
        <div className="absolute right-0 top-0 h-full w-1/3 bg-radial from-brand-50/40 to-transparent pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <span className="text-[10px] bg-brand-50/90 backdrop-blur-xs text-brand-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider border border-brand-100 flex items-center gap-1.5 w-fit mb-3">
            <Sparkles className="h-3.5 w-3.5 text-brand-600 fill-brand-600" /> My Assigned Courses Hub
          </span>
          <h1 className="text-xl md:text-2xl font-bold font-display text-slate-900 tracking-tight leading-tight">
            Welcome to Zentriya Corporate Learning
          </h1>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Access training programs curated and assigned directly by your team administrator. Explore video lectures, training material, assignments, and knowledge checks allocated to your role.
          </p>
        </div>
      </div>

      {/* Message Notifications */}
      <AnimatePresence>
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }} 
            className="mb-6 bg-emerald-50 border border-emerald-100 text-emerald-800 px-4 py-3 rounded-xl shadow-sm flex items-center gap-2.5 text-xs font-semibold"
          >
            <div className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0">✓</div>
            <span>{successMessage}</span>
          </motion.div>
        )}
        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }} 
            className="mb-6 bg-rose-50 border border-rose-100 text-rose-800 px-4 py-3 rounded-xl shadow-sm flex items-center gap-2.5 text-xs font-semibold"
          >
            <div className="h-5 w-5 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-xs shrink-0">!</div>
            <span>{errorMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 1: Enrolled Courses */}
      <div className="mb-8">
        <h2 className="text-xs font-bold text-slate-400 font-display uppercase tracking-wider mb-4 flex items-center gap-2">
          <BookCheck className="h-4 w-4 text-brand-600" />
          <span>My Assigned Courses ({enrolledCourses.length})</span>
        </h2>
        
        {enrolledCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map((c) => {
              const isActiveFocus = selectedCourseId === c._id;
              
              return (
                <div 
                  key={c._id} 
                  onClick={() => handleSelectCourse(c._id)}
                  className={`bg-white rounded-2xl border transition-all overflow-hidden flex flex-col justify-between cursor-pointer group ${
                    isActiveFocus ? 'ring-2 ring-brand-500 border-transparent shadow-md' : 'border-slate-100 shadow-sm hover:border-slate-200'
                  }`}
                >
                  <div>
                    <div className="relative">
                      <img src={c.thumbnail || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500'} alt={c.title} className="h-32 w-full object-cover group-hover:scale-[1.02] transition-transform duration-300" />
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm shadow-sm px-2.5 py-1 rounded-full text-[10px] font-extrabold text-brand-700 border border-brand-100 flex items-center gap-1">
                        <Check className="h-3 w-3 stroke-[3px]" /> Assigned
                      </div>
                    </div>
                    
                    <div className="p-5">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase">{c.category}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{c.duration || '6 Weeks'}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 font-display mt-2 leading-snug group-hover:text-brand-600 transition-colors">{c.title}</h3>
                      <p className="text-[11px] text-slate-500 font-medium mt-1 leading-normal line-clamp-2">{c.description}</p>
                      
                      {/* Live overall progress percentage */}
                      <div className="mt-4 pt-4 border-t border-slate-50">
                        <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                          <span>COURSE PROGRESS</span>
                          <span className="font-mono text-brand-600">{c.overallProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-brand-600 h-full rounded-full transition-all duration-500" 
                            style={{ width: `${c.overallProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-xs font-semibold">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectCourse(c._id);
                      }}
                      className="px-3.5 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 text-[10px] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>Continue Learning</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                    {isActiveFocus ? (
                      <span className="text-[10px] font-extrabold text-emerald-700 flex items-center gap-1 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-lg">
                        <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[3px]" /> Active Focus
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-semibold group-hover:text-slate-500">Set active focus</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 font-medium bg-white rounded-2xl border border-dashed border-slate-200 p-6 shadow-sm">
            <GraduationCap className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-700">No training courses assigned yet</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto font-medium">
              There are currently no training courses allocated to your account. Please contact your training administrator to request assigned courses.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
