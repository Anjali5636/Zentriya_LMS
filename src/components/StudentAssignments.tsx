import React, { useState, useEffect } from 'react';
import { ClipboardList, BookOpen, Clock, FileText, CheckCircle2, AlertTriangle, Paperclip, ExternalLink, Download, ArrowUpRight, RefreshCw, FileCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Assignment, Submission } from '../types';

interface StudentAssignmentsProps {
  token: string;
}

export default function StudentAssignments({ token }: StudentAssignmentsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Submit Form States
  const [submissionText, setSubmissionText] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; url: string; size?: string } | null>(null);
  const [fileUrlInput, setFileUrlInput] = useState('https://github.com/example/repo');
  const [dragActive, setDragActive] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const loadCourses = async () => {
    try {
      setLoading(true);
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

  useEffect(() => {
    loadCourses();
  }, [token]);

  const loadAssignments = async () => {
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/assignments/student`, { headers });
      if (res.ok) {
        const list = await res.json();
        // filter assignments matching current course
        const filtered = list.filter((a: any) => a.courseId === selectedCourse._id);
        setAssignments(filtered);
        
        if (filtered.length > 0) {
          // Keep active selection or fallback to first
          const stillExists = filtered.find((a: any) => selectedAssignment && a._id === selectedAssignment._id);
          const active = stillExists || filtered[0];
          setSelectedAssignment(active);
          
          // Prepopulate text/fields if they have submitted already
          if (active.submission) {
            setSubmissionText(active.submission.submissionText || '');
            setFileUrlInput(active.submission.fileUrl || 'https://github.com/example/repo');
            if (active.submission.submittedFile) {
              setAttachedFile(active.submission.submittedFile);
            } else {
              setAttachedFile(null);
            }
          } else {
            setSubmissionText('');
            setFileUrlInput('https://github.com/example/repo');
            setAttachedFile(null);
          }
        } else {
          setSelectedAssignment(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [selectedCourse]);

  // When active assignment changes, update form fields
  useEffect(() => {
    if (!selectedAssignment) return;
    if (selectedAssignment.submission) {
      setSubmissionText(selectedAssignment.submission.submissionText || '');
      setFileUrlInput(selectedAssignment.submission.fileUrl || 'https://github.com/example/repo');
      if (selectedAssignment.submission.submittedFile) {
        setAttachedFile(selectedAssignment.submission.submittedFile);
      } else {
        setAttachedFile(null);
      }
    } else {
      setSubmissionText('');
      setFileUrlInput('https://github.com/example/repo');
      setAttachedFile(null);
    }
  }, [selectedAssignment]);

  const handleCourseChange = (courseId: string) => {
    const matched = courses.find(c => c._id === courseId);
    if (matched) {
      setSelectedCourse(matched);
      localStorage.setItem('student_focus_course_id', courseId);
    }
  };

  // Drag & drop handlers for student submissions
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const simulateStudentFileUpload = (file: File) => {
    const fakeFile = {
      name: file.name,
      size: `${(file.size / 1024).toFixed(1)} KB`,
      url: `/api/simulated-download/${file.name}`
    };
    setAttachedFile(fakeFile);
    if (fileUrlInput === 'https://github.com/example/repo') {
      setFileUrlInput(`https://cloud-storage.zentriya.lms/${file.name}`);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      simulateStudentFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      simulateStudentFileUpload(e.target.files[0]);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent, isResubmit = false) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    try {
      setSubmitting(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const endpoint = isResubmit 
        ? `/api/assignments/${selectedAssignment._id}/resubmit` 
        : `/api/assignments/${selectedAssignment._id}/submissions`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ 
          submissionText, 
          fileUrl: fileUrlInput,
          submittedFile: attachedFile || undefined
        })
      });

      if (res.ok) {
        setSuccessMsg(isResubmit 
          ? 'Solution resubmitted and uploaded successfully. Instructor has been notified.' 
          : 'Syllabus solution uploaded and submitted successfully to Instructor logs!'
        );
        loadAssignments();
      } else {
        const err = await res.json();
        setErrorMsg(err.message || 'Submission failed');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error. Failed to dispatch upload packets.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && courses.length === 0) {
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
          <ClipboardList className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-base font-bold text-slate-900 font-display">No Enrolled Courses for Assignments</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You must be enrolled in a course to view, complete, and submit homework or technical projects. Join an active cohort in "Explore Courses" to get started!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-assignments-view">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Course Assignments Workspace</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Review detailed requirements specifications, submit answers and attachments, and track technical grading feedback.
          </p>
        </div>

        {/* Course Switcher */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border shadow-sm">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase">My Syllabus:</span>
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

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Assignment index */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-1 flex flex-col min-h-[350px]">
          <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide border-b border-slate-100 pb-3 mb-4">Course Challenges</h3>
          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[500px]">
            {assignments.map((asg) => {
              const subStatus = asg.submissionStatus || 'Not Submitted';
              const isGraded = subStatus === 'Graded' || subStatus === 'graded';
              return (
                <button
                  key={asg._id}
                  onClick={() => setSelectedAssignment(asg)}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs font-medium transition-all cursor-pointer relative group ${
                    selectedAssignment?._id === asg._id 
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-950 shadow-sm' 
                      : 'border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <strong className="block text-sm font-bold truncate max-w-[70%]">{asg.title}</strong>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide shrink-0 ${
                      isGraded 
                        ? asg.submission?.result === 'Fail' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        : subStatus === 'Submitted' || subStatus === 'Submitted'
                          ? 'bg-blue-100 text-blue-800'
                          : subStatus === 'Under Review'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-600'
                    }`}>
                      {isGraded ? asg.submission?.result : subStatus}
                    </span>
                  </div>
                  
                  <span className="text-slate-400 font-semibold block mt-1">Due: {asg.dueDate}</span>
                </button>
              );
            })}
            {assignments.length === 0 && (
              <div className="p-8 text-center text-slate-400 font-medium">No challenges scheduled yet for this classroom cohort.</div>
            )}
          </div>
        </div>

        {/* Right Column: Specification panel and Submit Form */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2">
          {selectedAssignment ? (
            <div className="space-y-6">
              {/* Assignment Spec details */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-[10px] font-bold bg-brand-50 text-brand-700 px-2 py-0.5 rounded font-sans uppercase">Syllabus Node Challenge</span>
                <h2 className="text-base font-extrabold text-slate-950 font-display mt-1.5">{selectedAssignment.title}</h2>
                <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-400 mt-1">
                  <span>Submit before: <span className="text-rose-600">{selectedAssignment.dueDate}</span></span>
                  <span>Max Score: <span className="text-slate-700">{selectedAssignment.maxPoints || 100} points</span></span>
                  <span>Passing Score: <span className="text-indigo-600">{selectedAssignment.passMarks || 50} points</span></span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-100 p-4 rounded-xl font-medium">
                  {selectedAssignment.description}
                </p>

                {/* Downloadable Reference Files */}
                {selectedAssignment.attachments && selectedAssignment.attachments.length > 0 && (
                  <div className="mt-4">
                    <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mb-2">REFERENCE FILES FROM INSTRUCTOR:</span>
                    <div className="flex flex-wrap gap-2">
                      {selectedAssignment.attachments.map((file: any, i: number) => (
                        <a
                          key={i}
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-950 transition-colors cursor-pointer"
                        >
                          <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                          <span>{file.name}</span>
                          <Download className="h-3 w-3 text-indigo-400 ml-1" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reference External Links */}
                {selectedAssignment.externalLinks && selectedAssignment.externalLinks.length > 0 && (
                  <div className="mt-4">
                    <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mb-2">REFERENCE HYPERLINKS:</span>
                    <div className="space-y-1">
                      {selectedAssignment.externalLinks.map((link: string, i: number) => (
                        <a
                          key={i}
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 text-xs text-brand-600 font-bold hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                          <span>{link}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Status Display Card (if submitted/graded) */}
              {selectedAssignment.submission && (
                <div className="bg-slate-50 border rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-200/50 pb-2">
                    <span className="text-xs text-slate-500 font-bold uppercase">Your Submitted worksheet</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase inline-block ${
                      selectedAssignment.submissionStatus === 'Graded' || selectedAssignment.submissionStatus === 'graded'
                        ? selectedAssignment.submission.result === 'Fail' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {selectedAssignment.submissionStatus === 'Graded' || selectedAssignment.submissionStatus === 'graded'
                        ? `Graded: ${selectedAssignment.submission.grade}/${selectedAssignment.maxPoints} (${selectedAssignment.submission.result})`
                        : selectedAssignment.submissionStatus === 'Under Review'
                          ? 'Instructor Requested Revisions'
                          : 'Submitted - Pending Review'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="text-slate-600 font-mono italic">Submitted on: {new Date(selectedAssignment.submission.submittedAt).toLocaleString()}</p>
                    <p className="text-slate-800 font-mono bg-white p-3 border border-slate-100 rounded-xl leading-relaxed whitespace-pre-wrap">
                      {selectedAssignment.submission.submissionText}
                    </p>
                    {selectedAssignment.submission.submittedFile && (
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                        <Paperclip className="h-3.5 w-3.5" />
                        <span>Attached Solution: {selectedAssignment.submission.submittedFile.name} ({selectedAssignment.submission.submittedFile.size})</span>
                      </div>
                    )}
                  </div>

                  {selectedAssignment.submission.feedback && (
                    <div className="bg-indigo-50/50 border border-indigo-100 p-3 rounded-xl text-xs text-indigo-950 leading-relaxed font-medium">
                      <strong className="block text-indigo-950 font-bold mb-1">Technical Review Recommendations:</strong>
                      "{selectedAssignment.submission.feedback}"
                    </div>
                  )}
                </div>
              )}

              {/* Success / Error notification */}
              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit Form (Only show if allowed to submit or resubmit) */}
              {(!selectedAssignment.submission || 
                selectedAssignment.submissionStatus === 'Under Review' || 
                selectedAssignment.submissionStatus === 'Submitted' ||
                selectedAssignment.submissionStatus === 'pending') && (
                <form 
                  onSubmit={(e) => handleSubmitAssignment(e, !!selectedAssignment.submission)} 
                  className="space-y-4 text-xs font-semibold text-slate-700"
                >
                  <div className="border-t border-slate-100 pt-4">
                    <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider mb-3">
                      {selectedAssignment.submission ? 'Resubmit Your Solution' : 'Submit Your Solution'}
                    </h4>
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Your Code / Answers / Documentation Remarks</label>
                    <textarea 
                      required 
                      value={submissionText} 
                      onChange={(e) => setSubmissionText(e.target.value)} 
                      className="w-full border rounded-xl p-2.5 h-28 outline-none focus:ring-1 focus:ring-brand-500 font-medium text-slate-850" 
                      placeholder="Paste your source code segments, completion remarks, or modular routes instructions..." 
                    />
                  </div>

                  {/* Attachment upload - drag-and-drop & click select as per Guidelines */}
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Upload Submission Archive (PDF, DOCX, ZIP)</label>
                    <div 
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-xl p-5 text-center transition-all relative cursor-pointer ${
                        dragActive ? 'border-brand-500 bg-brand-50/25' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <Paperclip className="h-6 w-6 text-slate-400 mx-auto mb-1.5" />
                      <p className="text-[10px] text-slate-500 font-medium">Drag and drop file here, or click to select manual files</p>
                      <input 
                        type="file" 
                        id="student-file-upload-form"
                        onChange={handleFileInput}
                        className="absolute inset-0 opacity-0 cursor-pointer" 
                      />
                    </div>

                    {attachedFile && (
                      <div className="mt-2 flex justify-between items-center bg-slate-100 p-2 rounded-lg text-[10px] font-mono">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                          <span>{attachedFile.name} ({attachedFile.size || 'N/A'})</span>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setAttachedFile(null)}
                          className="text-rose-500 hover:text-rose-700 font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Project Link (e.g., GitHub repo / deployment URL)</label>
                    <input 
                      type="text" 
                      required 
                      value={fileUrlInput} 
                      onChange={(e) => setFileUrlInput(e.target.value)} 
                      className="w-full border rounded-xl p-2.5 font-mono outline-none focus:ring-1 focus:ring-brand-500 text-slate-900" 
                    />
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button 
                      type="submit" 
                      disabled={submitting}
                      className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold shadow cursor-pointer transition-colors flex items-center gap-2"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <FileCheck className="h-4 w-4" />
                          <span>{selectedAssignment.submission ? 'Resubmit Challenge Solutions' : 'Upload Solution & Finalize Submission'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {selectedAssignment.submissionStatus === 'Graded' && (
                <div className="border-t border-slate-100 pt-5 text-center py-6 text-slate-400 font-semibold flex flex-col items-center gap-2">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <span>This challenge sheet evaluation is completed. You can no longer modify or resubmit solutions.</span>
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 font-medium flex flex-col items-center gap-2">
              <ClipboardList className="h-10 w-10 text-slate-300" />
              <span>Select a challenge item from the left index list to review specifications and upload answers.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
