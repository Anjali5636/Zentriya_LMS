import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Sparkles, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { Course } from '../types';

interface TrainerCoursesProps {
  token: string;
}

export default function TrainerCourses({ token }: TrainerCoursesProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newCourseData, setNewCourseData] = useState({ 
    title: '', 
    description: '', 
    category: 'Web Development', 
    duration: '12 Weeks', 
    difficulty: 'Intermediate', 
    thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500', 
    status: 'published' 
  });

  const headers = { Authorization: `Bearer ${token}` };

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/courses', { headers });
      if (res.ok) {
        const allCourses = await res.json();
        setCourses(allCourses);
        // Persist local selection
        const savedFocus = localStorage.getItem('trainer_focus_course_id');
        if (savedFocus && allCourses.some((c: any) => c._id === savedFocus)) {
          setSelectedCourseId(savedFocus);
        } else if (allCourses.length > 0) {
          setSelectedCourseId(allCourses[0]._id);
          localStorage.setItem('trainer_focus_course_id', allCourses[0]._id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [token]);

  const handleSelectCourse = (id: string) => {
    setSelectedCourseId(id);
    localStorage.setItem('trainer_focus_course_id', id);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newCourseData)
      });
      if (res.ok) {
        setShowAddCourse(false);
        setNewCourseData({ 
          title: '', 
          description: '', 
          category: 'Web Development', 
          duration: '12 Weeks', 
          difficulty: 'Intermediate', 
          thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500', 
          status: 'published' 
        });
        fetchCourses();
      }
    } catch (e) {
      console.error(e);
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
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-courses-view">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>My Courses Desk</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Publish syllabus tracks, specify learning benchmarks, and toggle active focal classrooms.
          </p>
        </div>
        
        <button onClick={() => setShowAddCourse(true)} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-brand-600 text-white rounded-xl shadow-md cursor-pointer hover:bg-brand-700 transition-colors">
          <Plus className="h-4 w-4" />
          <span>Create New Course</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((c) => {
          const isActiveFocus = selectedCourseId === c._id;
          return (
            <div 
              key={c._id} 
              onClick={() => handleSelectCourse(c._id)}
              className={`bg-white rounded-2xl border transition-all overflow-hidden flex flex-col justify-between cursor-pointer ${
                isActiveFocus ? 'ring-2 ring-brand-500 border-transparent shadow-md' : 'border-slate-100 shadow-sm'
              }`}
            >
              <div>
                <img src={c.thumbnail || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500'} alt={c.title} className="h-36 w-full object-cover" />
                <div className="p-5">
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase">{c.category}</span>
                  <h3 className="text-sm font-bold text-slate-900 font-display mt-2 leading-snug">{c.title}</h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-1 leading-normal line-clamp-2">{c.description}</p>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-600">Enrolled: {c.enrolledStudents?.length || 0} students</span>
                {isActiveFocus ? (
                  <span className="text-[10px] font-extrabold text-brand-600 flex items-center gap-1 bg-brand-50 px-2 py-1 rounded">
                    <Check className="h-3.5 w-3.5" /> Focal Classroom
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">Click to focus</span>
                )}
              </div>
            </div>
          );
        })}
        {courses.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 font-medium bg-white rounded-2xl border border-dashed p-6">
            No courses under your supervision. Create a new syllabus course track using the button above.
          </div>
        )}
      </div>

      {/* Course Modal */}
      {showAddCourse && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 font-display mb-2">Create New Course Track</h3>
            <p className="text-xs text-slate-500 font-medium mb-4">Launch a new syllabus node to enroll students, publish lessons, and evaluate competencies.</p>
            <form onSubmit={handleCreateCourse} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-slate-700 mb-1">Course Title</label>
                <input type="text" required value={newCourseData.title} onChange={(e) => setNewCourseData({ ...newCourseData, title: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. Master MERN Stack with Cloud Run" />
              </div>
              <div>
                <label className="block text-slate-700 mb-1">Description</label>
                <textarea required value={newCourseData.description} onChange={(e) => setNewCourseData({ ...newCourseData, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 outline-none focus:ring-1 focus:ring-brand-500" placeholder="Brief outline of syllabus milestones..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Category</label>
                  <select value={newCourseData.category} onChange={(e) => setNewCourseData({ ...newCourseData, category: e.target.value })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                    <option value="Web Development">Web Development</option>
                    <option value="Cloud Computing">Cloud Computing</option>
                    <option value="Mobile Development">Mobile Development</option>
                    <option value="DevOps & CI/CD">DevOps & CI/CD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Duration</label>
                  <input type="text" value={newCourseData.duration} onChange={(e) => setNewCourseData({ ...newCourseData, duration: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Difficulty</label>
                  <select value={newCourseData.difficulty} onChange={(e) => setNewCourseData({ ...newCourseData, difficulty: e.target.value })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Thumbnail Cover URL</label>
                  <input type="text" value={newCourseData.thumbnail} onChange={(e) => setNewCourseData({ ...newCourseData, thumbnail: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setShowAddCourse(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Launch Course</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
