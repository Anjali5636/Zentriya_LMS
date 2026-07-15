import React, { useState, useEffect } from 'react';
import { Video, Plus, Clock, Search, BookOpen } from 'lucide-react';
import { motion } from 'motion/react';
import { Course, Video as CourseVideo } from '../types';

interface TrainerVideosProps {
  token: string;
}

export default function TrainerVideos({ token }: TrainerVideosProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [videos, setVideos] = useState<CourseVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [newVideoData, setNewVideoData] = useState({ 
    title: '', 
    url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', 
    duration: '15:00', 
    order: '1' 
  });

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await fetch('/api/courses', { headers });
        if (res.ok) {
          const list = await res.json();
          setCourses(list);
          const savedId = localStorage.getItem('trainer_focus_course_id');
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
  }, [token]);

  useEffect(() => {
    if (!selectedCourse) return;
    const fetchVideos = async () => {
      try {
        const res = await fetch(`/api/courses/${selectedCourse._id}/videos`, { headers });
        if (res.ok) setVideos(await res.json());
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
      localStorage.setItem('trainer_focus_course_id', courseId);
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newVideoData)
      });
      if (res.ok) {
        setShowAddVideo(false);
        setNewVideoData({ title: '', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', duration: '15:00', order: String(videos.length + 2) });
        // Refresh videos
        const vr = await fetch(`/api/courses/${selectedCourse._id}/videos`, { headers });
        if (vr.ok) setVideos(await vr.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-videos-view">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Video Lectures Hub</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Upload screencasts, arrange chapter logs, and link interactive tutorials to active modules.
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

      {/* Main Grid */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 max-w-4xl">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
          <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wide">
            {selectedCourse?.title || 'Course'} Playlist Lectures
          </h3>
          <button 
            onClick={() => {
              setNewVideoData(prev => ({ ...prev, order: String(videos.length + 1) }));
              setShowAddVideo(true);
            }} 
            disabled={!selectedCourse}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 disabled:pointer-events-none rounded-lg cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Upload Video</span>
          </button>
        </div>

        <div className="space-y-3">
          {videos.map((vid) => (
            <div key={vid._id} className="p-4 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-mono">Lec {vid.order}</span>
                  <strong className="text-xs text-slate-800 font-bold block">{vid.title}</strong>
                </div>
                <span className="text-[10px] text-slate-400 font-mono mt-1 block">Embed: {vid.url}</span>
              </div>
              <span className="text-xs text-slate-500 font-semibold font-mono flex items-center gap-1 shrink-0"><Clock className="h-3.5 w-3.5 text-slate-400" />{vid.duration}</span>
            </div>
          ))}
          {videos.length === 0 && (
            <div className="p-12 text-center text-slate-400 font-medium">No video sessions published yet. Add video tutorials using standard links.</div>
          )}
        </div>
      </div>

      {/* Add Video Modal */}
      {showAddVideo && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 font-display mb-2">Publish Video Lecture</h3>
            <form onSubmit={handleAddVideo} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-slate-700 mb-1">Lecture Title</label>
                <input type="text" required value={newVideoData.title} onChange={(e) => setNewVideoData({ ...newVideoData, title: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. Express Route Handlers & Controllers" />
              </div>
              <div>
                <label className="block text-slate-700 mb-1">Video Sourcing URL (YouTube embed/direct link)</label>
                <input type="text" required value={newVideoData.url} onChange={(e) => setNewVideoData({ ...newVideoData, url: e.target.value })} className="w-full border rounded-xl p-2.5 font-mono outline-none focus:ring-1 focus:ring-brand-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Duration (MM:SS)</label>
                  <input type="text" required value={newVideoData.duration} onChange={(e) => setNewVideoData({ ...newVideoData, duration: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Sequence Order</label>
                  <input type="number" required value={newVideoData.order} onChange={(e) => setNewVideoData({ ...newVideoData, order: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setShowAddVideo(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Publish Lesson</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
