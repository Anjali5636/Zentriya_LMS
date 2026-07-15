import React, { useState, useEffect } from 'react';
import { FileText, Plus, Search, BookOpen, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';
import { Course, Material } from '../types';

interface TrainerMaterialsProps {
  token: string;
}

export default function TrainerMaterials({ token }: TrainerMaterialsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [newMaterialData, setNewMaterialData] = useState({ 
    title: '', 
    fileType: 'pdf', 
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 
    description: '' 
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
      localStorage.setItem('trainer_focus_course_id', courseId);
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}/materials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newMaterialData)
      });
      if (res.ok) {
        setShowAddMaterial(false);
        setNewMaterialData({ title: '', fileType: 'pdf', fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', description: '' });
        const mr = await fetch(`/api/courses/${selectedCourse._id}/materials`, { headers });
        if (mr.ok) setMaterials(await mr.json());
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
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-materials-view">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Study Materials & References</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Post syllabus cheat sheets, reference document links, and architectural notes for trainees.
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
            {selectedCourse?.title || 'Course'} Handout Materials
          </h3>
          <button 
            onClick={() => setShowAddMaterial(true)} 
            disabled={!selectedCourse}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 disabled:pointer-events-none rounded-lg cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Publish PDF</span>
          </button>
        </div>

        <div className="space-y-3">
          {materials.map((m) => (
            <div key={m._id} className="p-4 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl flex justify-between items-center">
              <div>
                <strong className="text-xs text-slate-800 font-bold block">{m.title}</strong>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal">{m.description || 'Reference Guide for standard course workflows.'}</p>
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
            <div className="p-12 text-center text-slate-400 font-medium">No study handbooks posted yet. Click 'Publish PDF' above.</div>
          )}
        </div>
      </div>

      {/* Add Material Modal */}
      {showAddMaterial && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 font-display mb-2">Publish Reference Material</h3>
            <form onSubmit={handleAddMaterial} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-slate-700 mb-1">Document Title</label>
                <input type="text" required value={newMaterialData.title} onChange={(e) => setNewMaterialData({ ...newMaterialData, title: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. Git Cheatsheet & Collaboration Guidelines" />
              </div>
              <div>
                <label className="block text-slate-700 mb-1">Document Description</label>
                <textarea value={newMaterialData.description} onChange={(e) => setNewMaterialData({ ...newMaterialData, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-16 outline-none focus:ring-1 focus:ring-brand-500" placeholder="Brief outline of contents..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">File Sourcing Link</label>
                  <input type="text" required value={newMaterialData.fileUrl} onChange={(e) => setNewMaterialData({ ...newMaterialData, fileUrl: e.target.value })} className="w-full border rounded-xl p-2.5 font-mono outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Format Type</label>
                  <select value={newMaterialData.fileType} onChange={(e) => setNewMaterialData({ ...newMaterialData, fileType: e.target.value })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                    <option value="pdf">PDF Document</option>
                    <option value="zip">ZIP Repository</option>
                    <option value="doc">Markdown / Word</option>
                    <option value="url">Link Sourcing</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setShowAddMaterial(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Publish Handout</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
