import React, { useState, useEffect } from 'react';
import { ClipboardList, Plus, Edit2, Trash2, BookOpen, Clock, FileText, CheckCircle2, AlertTriangle, ExternalLink, Paperclip, Download, RefreshCw, Eye, EyeOff, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Assignment, Submission } from '../types';

interface TrainerAssignmentsProps {
  token: string;
}

export default function TrainerAssignments({ token }: TrainerAssignmentsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<any | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Modals / forms states
  const [showAddAssignment, setShowAddAssignment] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<any | null>(null);
  const [newAssignmentData, setNewAssignmentData] = useState({ 
    title: '', 
    description: '', 
    dueDate: '', 
    maxPoints: '100',
    passMarks: '50',
    status: 'published' as 'published' | 'draft',
    attachments: [] as { name: string; url: string; fileType: string }[],
    externalLinks: [] as string[]
  });

  const [showGradeModal, setShowGradeModal] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState<any | null>(null);
  const [gradeInput, setGradeInput] = useState('90');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [gradeStatus, setGradeStatus] = useState<'Graded' | 'Under Review'>('Graded');

  // Attachment / Link state inside Add form
  const [dragActive, setDragActive] = useState(false);
  const [linkInput, setLinkInput] = useState('');

  // Delete confirmation states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = useState<any | null>(null);

  const headers = { Authorization: `Bearer ${token}` };

  const loadCourses = async () => {
    try {
      setLoading(true);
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

  useEffect(() => {
    loadCourses();
  }, [token]);

  const loadAssignments = async () => {
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}/assignments`, { headers });
      if (res.ok) {
        const list = await res.json();
        setAssignments(list);
        if (list.length > 0) {
          // preserve selection if it still exists
          const stillExists = list.find((a: any) => selectedAssignment && a._id === selectedAssignment._id);
          setSelectedAssignment(stillExists || list[0]);
        } else {
          setSelectedAssignment(null);
          setSubmissions([]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [selectedCourse]);

  const loadSubmissions = async () => {
    if (!selectedAssignment) {
      setSubmissions([]);
      return;
    }
    try {
      const res = await fetch(`/api/assignments/${selectedAssignment._id}/submissions`, { headers });
      if (res.ok) {
        setSubmissions(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, [selectedAssignment]);

  const handleCourseChange = (courseId: string) => {
    const matched = courses.find(c => c._id === courseId);
    if (matched) {
      setSelectedCourse(matched);
      localStorage.setItem('trainer_focus_course_id', courseId);
    }
  };

  // Drag & drop file simulate upload handler
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const simulateFileUpload = (fileName: string) => {
    const ext = fileName.split('.').pop() || 'zip';
    const fakeAttachment = {
      name: fileName,
      url: `/api/simulated-download/${fileName}`,
      fileType: ext
    };
    setNewAssignmentData(prev => ({
      ...prev,
      attachments: [...prev.attachments, fakeAttachment]
    }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      simulateFileUpload(file.name);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      simulateFileUpload(e.target.files[0].name);
    }
  };

  const handleAddLink = () => {
    if (!linkInput) return;
    setNewAssignmentData(prev => ({
      ...prev,
      externalLinks: [...prev.externalLinks, linkInput]
    }));
    setLinkInput('');
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newAssignmentData)
      });
      if (res.ok) {
        setShowAddAssignment(false);
        // Reset form
        setNewAssignmentData({
          title: '',
          description: '',
          dueDate: '',
          maxPoints: '100',
          passMarks: '50',
          status: 'published',
          attachments: [],
          externalLinks: []
        });
        loadAssignments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAssignment) return;
    try {
      const res = await fetch(`/api/assignments/${editingAssignment._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newAssignmentData)
      });
      if (res.ok) {
        setEditingAssignment(null);
        loadAssignments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    console.log(`[FRONTEND] handleDeleteAssignment called with assignment ID: ${id}`);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      console.log(`[FRONTEND] Before API call. Sending DELETE request to /api/assignments/${id}`);
      const res = await fetch(`/api/assignments/${id}`, {
        method: 'DELETE',
        headers
      });
      console.log(`[FRONTEND] After API response. Status: ${res.status}`);
      if (res.ok) {
        console.log(`[FRONTEND] Deletion succeeded on backend. Updating state...`);
        // Remove the assignment from the UI immediately
        setAssignments((prev) => {
          const filtered = prev.filter((a) => a._id !== id);
          console.log(`[FRONTEND] Filtered assignments count: ${filtered.length} (was ${prev.length})`);
          return filtered;
        });
        if (selectedAssignment?._id === id) {
          console.log(`[FRONTEND] Unselecting deleted assignment.`);
          setSelectedAssignment(null);
          setSubmissions([]);
        }
        setSuccessMsg("Assignment deleted successfully.");
        console.log(`[FRONTEND] Triggering re-load of assignments to sync.`);
        loadAssignments();
      } else {
        const data = await res.json();
        console.error(`[FRONTEND] Backend returned failure status: ${res.status}. Message: ${data.message}`);
        setErrorMsg(data.message || "Failed to delete assignment.");
      }
    } catch (err) {
      console.error("[FRONTEND] Error occurred during delete assignment:", err);
      setErrorMsg("Failed to delete assignment.");
    } finally {
      setAssignmentToDelete(null);
    }
  };

  const handleTogglePublish = async (asg: any) => {
    const nextStatus = asg.status === 'draft' ? 'published' : 'draft';
    try {
      const res = await fetch(`/api/assignments/${asg._id}/publish`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        loadAssignments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubmission) return;
    try {
      const res = await fetch(`/api/submissions/${activeSubmission._id}/grade`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ 
          grade: gradeInput, 
          feedback: feedbackInput,
          status: gradeStatus 
        })
      });
      if (res.ok) {
        setShowGradeModal(false);
        setActiveSubmission(null);
        setGradeInput('90');
        setFeedbackInput('');
        loadSubmissions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && courses.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-assignments-view">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Instructor Assignment Hub</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Formulate challenge requirements, upload source code files, configure rubrics, and grade solution worksheets.
          </p>
        </div>

        {/* Course Switcher */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border shadow-sm">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase">Syllabus Node:</span>
          <select
            value={selectedCourse?._id || ''}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="text-xs text-slate-800 font-bold outline-none cursor-pointer bg-transparent border-0 p-0"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Success / Error alerts */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 mb-6">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 mb-6">
          <AlertTriangle className="h-4 w-4 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: List of assignments */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-1 flex flex-col min-h-[400px]">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide">Course Challenges</h3>
            <button 
              onClick={() => {
                setEditingAssignment(null);
                setNewAssignmentData({
                  title: '',
                  description: '',
                  dueDate: '',
                  maxPoints: '100',
                  passMarks: '50',
                  status: 'published',
                  attachments: [],
                  externalLinks: []
                });
                setShowAddAssignment(true);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors uppercase tracking-wider"
            >
              <Plus className="h-3 w-3" />
              <span>Create</span>
            </button>
          </div>
          
          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[500px]">
            {assignments.map((asg) => (
              <div
                key={asg._id}
                onClick={() => setSelectedAssignment(asg)}
                className={`w-full text-left p-3.5 rounded-xl border text-xs font-medium transition-all cursor-pointer relative group ${
                  selectedAssignment?._id === asg._id 
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-950 shadow-sm' 
                    : 'border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <strong className="block text-sm font-bold truncate max-w-[80%]">{asg.title}</strong>
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase shrink-0 ${
                    asg.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {asg.status || 'published'}
                  </span>
                </div>
                
                <span className="text-slate-400 font-semibold block mt-1">Due Date: {asg.dueDate}</span>
                
                <div className="flex justify-between items-center border-t border-slate-200/50 pt-2.5 mt-2.5 text-[10px] text-slate-400 font-mono">
                  <span>Pass: {asg.passMarks || 50}/{asg.maxPoints || 100}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-700">{asg.stats?.total || 0}</span>
                    <span>subs</span>
                  </div>
                </div>

                {/* Edit & Delete hover controls */}
                <div className="absolute right-2 top-2.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePublish(asg);
                    }}
                    title={asg.status === 'draft' ? "Publish Assignment" : "Unpublish to Draft"}
                    className="p-1.5 bg-white border hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm cursor-pointer"
                  >
                    {asg.status === 'draft' ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingAssignment(asg);
                      setNewAssignmentData({
                        title: asg.title,
                        description: asg.description,
                        dueDate: asg.dueDate,
                        maxPoints: String(asg.maxPoints || 100),
                        passMarks: String(asg.passMarks || 50),
                        status: asg.status || 'published',
                        attachments: asg.attachments || [],
                        externalLinks: asg.externalLinks || []
                      });
                      setShowAddAssignment(true);
                    }}
                    className="p-1.5 bg-white border hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm cursor-pointer"
                  >
                    <Edit2 className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log(`[FRONTEND] Before confirm. Showing custom confirmation dialog for assignment ID: ${asg._id}`);
                      setAssignmentToDelete(asg);
                      setShowDeleteConfirm(true);
                    }}
                    className="p-1.5 bg-rose-50 border border-rose-100 hover:bg-rose-100 rounded-lg text-rose-600 shadow-sm cursor-pointer"
                    id={`delete-asg-btn-${asg._id}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
            {assignments.length === 0 && (
              <div className="p-8 text-center text-slate-400 font-medium">No challenges scheduled yet. Click Create to post one.</div>
            )}
          </div>
        </div>

        {/* Right Column: Detailed student submissions */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2 flex flex-col min-h-[400px]">
          {selectedAssignment ? (
            <div className="flex flex-col h-full">
              {/* Challenge Details header */}
              <div className="border-b border-slate-100 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded uppercase font-sans">Active Challenge Specification</span>
                </div>
                <h2 className="text-base font-extrabold text-slate-950 font-display mt-1.5">{selectedAssignment.title}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium mt-1">
                  <span>Due Date: <span className="font-semibold text-rose-600">{selectedAssignment.dueDate}</span></span>
                  <span>Passing marks: <span className="font-semibold text-slate-800">{selectedAssignment.passMarks || 50}</span>/{selectedAssignment.maxPoints || 100}</span>
                </div>

                {selectedAssignment.description && (
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-100 p-3 rounded-xl font-medium">
                    {selectedAssignment.description}
                  </p>
                )}

                {/* Show attachments if any */}
                {selectedAssignment.attachments && selectedAssignment.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedAssignment.attachments.map((file: any, i: number) => (
                      <div key={i} className="flex items-center gap-1.5 bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-xl text-[10px] font-mono">
                        <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-bold">{file.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submissions Section */}
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide mb-3">
                Student Upload Sheets ({submissions.length})
              </h3>

              <div className="flex-1 overflow-y-auto max-h-[350px] divide-y divide-slate-100 pr-1">
                {submissions.map((sub) => {
                  const isLate = selectedAssignment.dueDate && sub.submittedAt.split('T')[0] > selectedAssignment.dueDate;
                  return (
                    <div key={sub._id} className="py-4 flex flex-col md:flex-row justify-between gap-4 items-start md:items-center text-xs">
                      <div className="space-y-1.5 flex-1 pr-4">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-extrabold text-slate-950">{sub.studentName}</strong>
                          <span className="text-[10px] text-slate-400 font-mono font-medium">{sub.studentEmail}</span>
                          {isLate && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[8px] font-bold uppercase font-mono animate-pulse">LATE</span>
                          )}
                        </div>
                        
                        <p className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100 leading-relaxed font-mono">
                          {sub.submissionText || 'No text content provided.'}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400 font-mono mt-1">
                          <span>Uploaded: {new Date(sub.submittedAt).toLocaleString()}</span>
                          {sub.fileUrl && (
                            <a
                              href={`/api/submissions/${sub._id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brand-600 font-bold underline flex items-center gap-1 hover:text-brand-700 cursor-pointer"
                            >
                              Attached File ({sub.submittedFile?.name || 'View File'})
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right flex flex-col items-end gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase inline-block ${
                          sub.status === 'Graded' || sub.status === 'graded' 
                            ? sub.result === 'Fail' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {sub.status === 'Graded' || sub.status === 'graded' 
                            ? `Graded: ${sub.grade} (${sub.result})` 
                            : 'Pending Evaluation'}
                        </span>
                        
                        <button
                          onClick={() => {
                            setActiveSubmission(sub);
                            setGradeInput(sub.grade || '90');
                            setFeedbackInput(sub.feedback || '');
                            setGradeStatus('Graded');
                            setShowGradeModal(true);
                          }}
                          className="px-3 py-1.5 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition-all cursor-pointer"
                        >
                          {sub.status === 'Graded' || sub.status === 'graded' ? 'Regrade Solution' : 'Evaluate Solution'}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {submissions.length === 0 && (
                  <div className="py-12 text-center text-slate-400 font-medium">No student uploaded homework sheets for this assignment yet.</div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 font-medium my-auto flex flex-col items-center gap-2">
              <ClipboardList className="h-10 w-10 text-slate-300 animate-pulse" />
              <span>Select an assignment challenge from the left syllabus index to grade student sheets.</span>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Assignment Modal */}
      {showAddAssignment && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-extrabold text-slate-900 font-display mb-1.5">
              {editingAssignment ? 'Edit Curriculum Challenge' : 'Publish New Challenge'}
            </h3>
            <p className="text-xs text-slate-500 font-medium mb-4">Set clear technical requirements, rubrics, scoring targets, and attachments.</p>
            
            <form onSubmit={editingAssignment ? handleEditAssignment : handleAddAssignment} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Challenge Title</label>
                <input 
                  type="text" 
                  required 
                  value={newAssignmentData.title} 
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, title: e.target.value })} 
                  className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 font-bold text-slate-950" 
                  placeholder="e.g. Node.js REST API with Drizzle ORM" 
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Specifications & Instructions</label>
                <textarea 
                  required 
                  value={newAssignmentData.description} 
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, description: e.target.value })} 
                  className="w-full border rounded-xl p-2.5 h-24 outline-none focus:ring-1 focus:ring-brand-500 font-medium text-slate-800" 
                  placeholder="Outline step-by-step specifications, setup criteria, and scoring metrics..." 
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Due Date</label>
                  <input 
                    type="date" 
                    required 
                    value={newAssignmentData.dueDate} 
                    onChange={(e) => setNewAssignmentData({ ...newAssignmentData, dueDate: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" 
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Max Marks</label>
                  <input 
                    type="number" 
                    required 
                    value={newAssignmentData.maxPoints} 
                    onChange={(e) => setNewAssignmentData({ ...newAssignmentData, maxPoints: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 font-bold" 
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Passing Marks</label>
                  <input 
                    type="number" 
                    required 
                    value={newAssignmentData.passMarks} 
                    onChange={(e) => setNewAssignmentData({ ...newAssignmentData, passMarks: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 font-bold" 
                  />
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Visibility Status</label>
                <select
                  value={newAssignmentData.status}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, status: e.target.value as any })}
                  className="w-full border rounded-xl p-2.5 outline-none cursor-pointer focus:ring-1 focus:ring-brand-500"
                >
                  <option value="published">Published (Visible to Students)</option>
                  <option value="draft">Draft (Saved only in Instructor logs)</option>
                </select>
              </div>

              {/* Reference Files drag-and-drop simulated component */}
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Reference Files (PDF, DOCX, ZIP)</label>
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-4 text-center transition-all relative ${
                    dragActive ? 'border-brand-500 bg-brand-50/25' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <Paperclip className="h-6 w-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-[10px] text-slate-500 font-medium">Drag and drop file here, or click upload</p>
                  <input 
                    type="file" 
                    id="trainer-file-upload-form"
                    onChange={handleFileInput}
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                  />
                </div>

                {/* List of currently attached reference files */}
                {newAssignmentData.attachments.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {newAssignmentData.attachments.map((file, i) => (
                      <div key={i} className="flex justify-between items-center bg-slate-100 p-2 rounded-lg text-[10px] font-mono">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                          <span>{file.name} ({file.fileType.toUpperCase()})</span>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setNewAssignmentData(prev => ({
                            ...prev,
                            attachments: prev.attachments.filter((_, idx) => idx !== i)
                          }))}
                          className="text-rose-500 hover:text-rose-700 font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* External Resource Links */}
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Reference Hyperlinks</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="e.g. https://github.com/zentriya-tutorials"
                    value={linkInput}
                    onChange={(e) => setLinkInput(e.target.value)}
                    className="flex-1 border rounded-xl p-2 outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <button 
                    type="button"
                    onClick={handleAddLink}
                    className="px-3 bg-slate-150 hover:bg-slate-200 border rounded-xl font-bold transition-all cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {newAssignmentData.externalLinks.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {newAssignmentData.externalLinks.map((link, i) => (
                      <div key={i} className="flex justify-between items-center bg-slate-50 border p-1.5 rounded-lg text-[10px] font-mono text-slate-600">
                        <span className="truncate max-w-[80%]">{link}</span>
                        <button 
                          type="button"
                          onClick={() => setNewAssignmentData(prev => ({
                            ...prev,
                            externalLinks: prev.externalLinks.filter((_, idx) => idx !== i)
                          }))}
                          className="text-rose-500 font-bold px-1"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowAddAssignment(false)} 
                  className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer transition-colors"
                >
                  {editingAssignment ? 'Update Specifications' : 'Publish Challenge'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Grade Submission Modal */}
      {showGradeModal && activeSubmission && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-extrabold text-slate-900 font-display mb-1.5">Assess Student Sheet</h3>
            <p className="text-xs text-slate-500 font-medium mb-4">Provide evaluation scores, result outcomes, and feedback comments for {activeSubmission.studentName}.</p>
            
            <form onSubmit={handleGradeSubmission} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Score Points (out of {selectedAssignment?.maxPoints || 100})</label>
                <input 
                  type="text" 
                  required 
                  value={gradeInput} 
                  onChange={(e) => setGradeInput(e.target.value)} 
                  className="w-full border rounded-xl p-2.5 font-bold focus:ring-1 focus:ring-brand-500 font-mono text-slate-900 text-sm" 
                  placeholder="e.g. 95" 
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Evaluation Status</label>
                <select
                  value={gradeStatus}
                  onChange={(e) => setGradeStatus(e.target.value as any)}
                  className="w-full border rounded-xl p-2.5 outline-none cursor-pointer focus:ring-1 focus:ring-brand-500"
                >
                  <option value="Graded">Graded (Earmarks finalized)</option>
                  <option value="Under Review">Under Review (Requires revisions/resubmission)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Feedback Remarks</label>
                <textarea 
                  required 
                  value={feedbackInput} 
                  onChange={(e) => setFeedbackInput(e.target.value)} 
                  className="w-full border rounded-xl p-2.5 h-24 font-medium" 
                  placeholder="Outline strengths, corrective action areas, or resubmission instructions..." 
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowGradeModal(false)} 
                  className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer transition-colors"
                >
                  Save Assessment
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && assignmentToDelete && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4" id="delete-confirm-overlay">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100"
              id="delete-confirm-modal"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Confirm Deletion</h3>
                <button 
                  onClick={() => { 
                    console.log(`[FRONTEND] After confirm. User clicked Cancel/No (confirmed = false) for assignment ID: ${assignmentToDelete._id}`);
                    setShowDeleteConfirm(false); 
                    setAssignmentToDelete(null); 
                  }} 
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="py-2 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-600 mb-4 border border-rose-100">
                  <Trash2 className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">Are you sure you want to delete this assignment?</h4>
                <p className="text-xs text-slate-500 leading-normal">
                  You are about to delete <strong className="text-slate-800">{assignmentToDelete.title}</strong>. 
                  This will safely delete this assignment and all of its student submissions. This action cannot be undone.
                </p>
              </div>
              <div className="flex justify-end gap-2.5 mt-6 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => { 
                    console.log(`[FRONTEND] After confirm. User clicked Cancel/No (confirmed = false) for assignment ID: ${assignmentToDelete._id}`);
                    setShowDeleteConfirm(false); 
                    setAssignmentToDelete(null); 
                  }} 
                  className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer text-xs"
                  id="delete-cancel-btn"
                >
                  No
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    console.log(`[FRONTEND] After confirm. User clicked YES (confirmed = true) for assignment ID: ${assignmentToDelete._id}`);
                    setShowDeleteConfirm(false);
                    handleDeleteAssignment(assignmentToDelete._id);
                  }} 
                  className="px-4 py-2 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 cursor-pointer text-xs shadow-sm"
                  id="delete-confirm-btn"
                >
                  Yes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
