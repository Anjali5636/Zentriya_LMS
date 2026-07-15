import React, { useState, useEffect } from 'react';
import { FileText, Search, BookOpen, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';
import { Course, Material } from '../types';

interface StudentMaterialsProps {
  token: string;
}

export default function StudentMaterials({ token }: StudentMaterialsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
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
  }, [token]);

  useEffect(() => {
    if (!selectedCourse) return;
    const fetchMaterials = async () => {
      try {
        const res = await fetch(`/api/courses/${selectedCourse._id}/materials`, { headers });
        if (res.ok) setMaterials(await res.json());
      } catch (err) {
        console.error(err);
      }
    };
    fetchMaterials();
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
          <BookOpen className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-base font-bold text-slate-900 font-display">No Enrolled Courses for Study Materials</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You must be enrolled in a course to view and download study materials, reference docs, and curriculum guides. Join a cohort in "Explore Courses" to start downloading!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-materials-view">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Course Study Materials</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Download certified PDF modules, cheatsheet guides, and reference document logs.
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
        <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wide border-b border-slate-100 pb-3 mb-4">
          Syllabus Reference Documents
        </h3>

        <div className="space-y-3">
          {materials.map((m) => (
            <div key={m._id} className="p-4 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl flex justify-between items-center">
              <div>
                <strong className="text-xs text-slate-800 font-bold block">{m.title}</strong>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal">{m.description || 'Reference handbook to support active classroom projects.'}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-extrabold uppercase bg-brand-50 border border-brand-200 text-brand-700 px-2 py-0.5 rounded font-mono">
                  {m.fileType}
                </span>
                <a href={m.fileUrl} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-600 p-1">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          ))}
          {materials.length === 0 && (
            <div className="p-12 text-center text-slate-400 font-medium">No companion reference documents published yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
