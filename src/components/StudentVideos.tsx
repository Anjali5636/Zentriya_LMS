import React, { useState, useEffect } from 'react';
import { Video, Clock, Search, BookOpen, Play, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { Course, Video as CourseVideo } from '../types';

interface StudentVideosProps {
  token: string;
}

export default function StudentVideos({ token }: StudentVideosProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [videos, setVideos] = useState<CourseVideo[]>([]);
  const [activeVideo, setActiveVideo] = useState<CourseVideo | null>(null);
  const [completedVideoIds, setCompletedVideoIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await fetch('/api/enrollments/my-courses', { headers });
        if (res.ok) {
          const list = await res.json();
          setCourses(list);
          const savedId = localStorage.getItem('student_focus_course_id');
          const matched = list.find((c: any) => c._id === savedId);
          if (matched) {
            setSelectedCourse(matched);
          } else if (list.length > 0) {
            setSelectedCourse(list[0]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
    fetchCompletedVideos();
  }, [token]);

  const fetchCompletedVideos = async () => {
    try {
      const res = await fetch('/api/videos/my-progress', { headers });
      if (res.ok) {
        const data = await res.json();
        setCompletedVideoIds(data.map((vp: any) => vp.videoId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkCompleted = async (videoId: string) => {
    try {
      const res = await fetch(`/api/videos/${videoId}/complete`, {
        method: 'POST',
        headers
      });
      if (res.ok) {
        setCompletedVideoIds(prev => [...prev, videoId]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!selectedCourse) return;
    const fetchVideos = async () => {
      try {
        const res = await fetch(`/api/courses/${selectedCourse._id}/videos`, { headers });
        if (res.ok) {
          const vlist = await res.json();
          setVideos(vlist);
          if (vlist.length > 0) {
            setActiveVideo(vlist[0]);
          } else {
            setActiveVideo(null);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchVideos();
  }, [selectedCourse]);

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
          <Play className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-base font-bold text-slate-900 font-display">No Enrolled Courses for Videos</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You must be enrolled in a course to view its lecture recordings and video tutorials. Navigate to "Explore Courses" to join a cohort now!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-videos-view">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Video Tutorial Player</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Watch uploaded screen recordings, follow guide walkthroughs, and bookmark complex segments.
          </p>
        </div>

        {/* Course Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-bold uppercase">Active Syllabus:</span>
          <select
            value={selectedCourse?._id || ''}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="text-xs text-slate-800 font-semibold border rounded-xl p-2 bg-white outline-none cursor-pointer focus:ring-1 focus:ring-brand-500"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl">
        {/* Main video player */}
        <div className="lg:col-span-2 space-y-4">
          <div className="aspect-video bg-slate-950 rounded-2xl overflow-hidden shadow-md border border-slate-900 relative">
            {activeVideo ? (
              <iframe 
                src={activeVideo.url.replace("watch?v=", "embed/")} 
                title={activeVideo.title}
                className="w-full h-full border-0" 
                allowFullScreen
              />
            ) : (
              <div className="absolute inset-0 flex flex-col justify-center items-center text-slate-500 p-6">
                <Play className="h-10 w-10 text-slate-700 animate-pulse mb-3" />
                <span className="text-xs font-semibold">No active video lecture selected or uploaded.</span>
              </div>
            )}
          </div>
          {activeVideo && (
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <div>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2.5 py-0.5 rounded font-mono uppercase">Lecture Session {activeVideo.order}</span>
                <h2 className="text-base font-bold text-slate-900 font-display mt-2">{activeVideo.title}</h2>
                <p className="text-xs text-slate-500 mt-1 leading-normal">
                  Syllabus milestone walkthrough session. Make sure to download companion materials and handouts.
                </p>
              </div>
              <div className="shrink-0 select-none">
                {completedVideoIds.includes(activeVideo._id) ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100">
                    <CheckCircle className="h-4 w-4" /> Completed
                  </span>
                ) : (
                  <button
                    onClick={() => handleMarkCompleted(activeVideo._id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    Mark Complete
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Playlist column */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 h-fit">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
            Module Lecture Playlist
          </h3>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {videos.map((vid) => (
              <button
                key={vid._id}
                onClick={() => setActiveVideo(vid)}
                className={`w-full text-left p-3 rounded-xl border flex gap-3 items-center text-xs transition-all cursor-pointer ${
                  activeVideo?._id === vid._id 
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-950 shadow-sm font-bold' 
                    : 'border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-600 font-medium'
                }`}
              >
                <div className="p-2 rounded-lg bg-white shadow-sm border border-slate-100 text-brand-600 shrink-0">
                  {completedVideoIds.includes(vid._id) ? (
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Play className="h-4 w-4 fill-brand-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <strong className="block leading-tight truncate">{vid.title}</strong>
                  <span className="text-[10px] text-slate-400 font-mono block mt-1 flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{vid.duration} mins</span>
                </div>
              </button>
            ))}
            {videos.length === 0 && (
              <div className="py-12 text-center text-slate-400 font-medium">No video sessions published for this course yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
