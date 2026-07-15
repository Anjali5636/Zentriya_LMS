import React, { useState, useEffect } from 'react';
import { 
  Briefcase, Users, Calendar, Clock, ClipboardList, Send, Code, ExternalLink, 
  Plus, Edit, Trash2, X, Check, Star, RefreshCw, Award, Info, FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Internship, InternshipTask, InternshipSubmission } from '../types';

interface TrainerInternshipsProps {
  token: string;
}

type TabType = 'cohorts' | 'tasks' | 'submissions' | 'feedback';

export default function TrainerInternships({ token }: TrainerInternshipsProps) {
  const [activeTab, setActiveTab] = useState<TabType>('cohorts');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [myInternships, setMyInternships] = useState<Internship[]>([]);
  const [selectedInternship, setSelectedInternship] = useState<Internship | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Tasks states
  const [tasks, setTasks] = useState<InternshipTask[]>([]);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<InternshipTask | null>(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    deadline: '',
    maxMarks: 100,
    submissionType: 'GitHub Link',
    taskType: 'Daily Task' as 'Daily Task' | 'Weekly Task' | 'Mini Project' | 'Final Project',
    attachment: ''
  });

  // Submissions states
  const [submissions, setSubmissions] = useState<InternshipSubmission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<InternshipSubmission | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [gradeForm, setGradeForm] = useState({
    marks: '',
    feedback: '',
    status: 'Graded' as 'Graded' | 'Rejected' | 'Resubmission Requested'
  });

  // Performance rating state
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    remarks: ''
  });

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Get Me profile to filter mentored placements
      const meRes = await fetch('/api/auth/me', { headers });
      if (!meRes.ok) return;
      const me = await meRes.json();
      setCurrentUser(me);

      // 2. Fetch Placements
      const res = await fetch('/api/internships', { headers });
      if (res.ok) {
        const list: Internship[] = await res.json();
        const mentored = list.filter((i) => i.mentorId === me.id);
        setMyInternships(mentored);
        if (mentored.length > 0 && !selectedInternship) {
          setSelectedInternship(mentored[0]);
        }
      }

      // 3. Fetch students for feedback panel
      const uRes = await fetch('/api/users', { headers });
      if (uRes.ok) {
        const users = await uRes.json();
        setStudents(users.filter((u: any) => u.role === 'student'));
      }
    } catch (e) {
      console.error('Error fetching data:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCohortAssets = async () => {
    if (!selectedInternship) return;
    try {
      const [tRes, sRes] = await Promise.all([
        fetch(`/api/internships/${selectedInternship._id}/tasks`, { headers }),
        fetch(`/api/internships/${selectedInternship._id}/submissions`, { headers })
      ]);
      if (tRes.ok) setTasks(await tRes.json());
      if (sRes.ok) setSubmissions(await sRes.json());
    } catch (e) {
      console.error('Error fetching tasks/submissions:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  useEffect(() => {
    if (selectedInternship) {
      fetchCohortAssets();
    }
  }, [selectedInternship]);

  // Create Task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInternship) return;
    try {
      const res = await fetch(`/api/internships/${selectedInternship._id}/tasks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...taskForm,
          maxMarks: Number(taskForm.maxMarks)
        })
      });
      if (res.ok) {
        alert('Curriculum Task published and broadcasted to all active interns.');
        setShowAddTaskModal(false);
        resetTaskForm();
        fetchCohortAssets();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to create task.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Edit Task
  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    try {
      const res = await fetch(`/api/internships/tasks/${selectedTask._id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          ...taskForm,
          maxMarks: Number(taskForm.maxMarks)
        })
      });
      if (res.ok) {
        alert('Task specs updated.');
        setShowEditTaskModal(false);
        resetTaskForm();
        fetchCohortAssets();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to edit task.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task? All student submissions will be lost.')) return;
    try {
      const res = await fetch(`/api/internships/tasks/${taskId}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        fetchCohortAssets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Grade student submission
  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    try {
      const res = await fetch(`/api/internships/submissions/${selectedSubmission._id}/grade`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          marks: Number(gradeForm.marks),
          feedback: gradeForm.feedback,
          status: gradeForm.status
        })
      });
      if (res.ok) {
        alert('Grade evaluation successfully filed. Trainee progress index re-calculated.');
        setShowGradeModal(false);
        setSelectedSubmission(null);
        fetchCohortAssets();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to file evaluation.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Star rating and performance feedback
  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInternship || !selectedStudentId) {
      alert('Please select an active trainee to grade.');
      return;
    }
    try {
      const res = await fetch(`/api/internships/${selectedInternship._id}/students/${selectedStudentId}/feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          rating: Number(feedbackForm.rating),
          remarks: feedbackForm.remarks
        })
      });
      if (res.ok) {
        alert('Professional assessment successfully submitted to trainee ledger.');
        setFeedbackForm({ rating: 5, remarks: '' });
        setSelectedStudentId('');
        fetchCohortAssets();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to submit feedback.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditTaskModal = (task: InternshipTask) => {
    setSelectedTask(task);
    setTaskForm({
      title: task.title,
      description: task.description,
      deadline: task.deadline ? task.deadline.substring(0, 10) : '',
      maxMarks: task.maxMarks,
      submissionType: task.submissionType,
      taskType: task.taskType as any,
      attachment: task.attachment || ''
    });
    setShowEditTaskModal(true);
  };

  const resetTaskForm = () => {
    setTaskForm({
      title: '',
      description: '',
      deadline: '',
      maxMarks: 100,
      submissionType: 'GitHub Link',
      taskType: 'Daily Task',
      attachment: ''
    });
    setSelectedTask(null);
  };

  const openGradeModal = (sub: InternshipSubmission) => {
    setSelectedSubmission(sub);
    const validStatuses = ['Graded', 'Rejected', 'Resubmission Requested'];
    setGradeForm({
      marks: sub.marks !== undefined ? String(sub.marks) : String(sub.maxMarks || 100),
      feedback: sub.feedback || '',
      status: validStatuses.includes(sub.status) ? (sub.status as any) : 'Graded'
    });
    setShowGradeModal(true);
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-100 font-sans" id="trainer-internships-view">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2 font-display">
            <Briefcase className="h-6 w-6 text-indigo-600" />
            <span>Supervisor Intern Matrix</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Manage your assigned training placements, publish curriculum milestones, inspect code bases, and submit performance scores.
          </p>
        </div>
      </div>

      {/* Cohort Selector dropdown bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 select-none">
        <div className="flex items-center gap-2 max-w-sm w-full">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0">Active Cohort:</label>
          <select 
            value={selectedInternship?._id || ''} 
            onChange={(e) => {
              const matching = myInternships.find((i) => i._id === e.target.value);
              if (matching) setSelectedInternship(matching);
            }}
            className="w-full text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 focus:outline-none"
          >
            {myInternships.map((intern) => (
              <option key={intern._id} value={intern._id}>{intern.title} ({intern.companyName})</option>
            ))}
            {myInternships.length === 0 && (
              <option value="">No Mentoring Placements Assigned</option>
            )}
          </select>
        </div>

        <div className="flex gap-2 text-xs font-bold text-slate-500 font-mono">
          <span>Mode: <strong className="text-slate-800">{selectedInternship?.mode || 'N/A'}</strong></span>
          <span>&bull;</span>
          <span>Total Interns: <strong className="text-indigo-600">{selectedInternship?.applicants?.length || 0}</strong></span>
        </div>
      </div>

      {selectedInternship ? (
        <div>
          {/* Sub-tabs list */}
          <div className="flex border-b border-slate-200 mb-6 gap-2 bg-white p-1 rounded-xl shadow-sm max-w-xl select-none">
            <button
              onClick={() => setActiveTab('cohorts')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'cohorts'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Assigned Trainees</span>
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'tasks'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Manage Tasks ({tasks.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('submissions')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'submissions'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Evaluations ({submissions.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('feedback')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'feedback'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Star className="h-3.5 w-3.5" />
              <span>Trainee Ratings</span>
            </button>
          </div>

          {/* TAB 1: ASSIGNED COHORTS TRAINEES LIST */}
          {activeTab === 'cohorts' && (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center select-none">
                <h3 className="text-sm font-bold text-slate-900 font-display">Trainees Cohort Registry</h3>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100/30">
                  {selectedInternship.applicants?.length || 0} Registered Candidates
                </span>
              </div>

              <div className="divide-y divide-slate-100 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="text-[10px] uppercase font-bold text-slate-400 bg-slate-50 select-none">
                      <th className="px-6 py-4">Trainee Name</th>
                      <th className="px-6 py-4">Academic Email</th>
                      <th className="px-6 py-4">Placement Status</th>
                      <th className="px-6 py-4">Required Skills Match</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {students.filter(s => selectedInternship.applicants?.includes(s.id)).map((candidate) => (
                      <tr key={candidate.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <strong className="text-slate-900 block font-bold text-sm">{candidate.name}</strong>
                          <span className="text-[10px] text-slate-400 mt-0.5 block">{candidate.profile?.department || 'General Trainee'}</span>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-500">{candidate.email}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase bg-emerald-50 text-emerald-800 border border-emerald-100">
                            Active Placement
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {selectedInternship.requiredSkills?.map((skill, idx) => (
                              <span key={idx} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[9px] font-bold">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {students.filter(s => selectedInternship.applicants?.includes(s.id)).length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-slate-400 font-semibold bg-slate-50/20">
                          No active students have enrolled or been placed in this cohort yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: MANAGE CURRICULUM TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 select-none">
                <span className="text-xs font-bold text-slate-500">Publish daily learning tasks, criteria checklists, or coding projects.</span>
                <button
                  onClick={() => { resetTaskForm(); setShowAddTaskModal(true); }}
                  className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-xl uppercase tracking-wider transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Task</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {tasks.map((task) => (
                  <div key={task._id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="bg-slate-100 text-slate-600 border border-slate-200/50 text-[10px] px-2.5 py-0.5 font-bold uppercase rounded-md">
                          {task.taskType || 'Daily Task'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold">Max score: {task.maxMarks} pts</span>
                      </div>

                      <h3 className="text-sm font-extrabold text-slate-950 font-display mb-1.5 leading-snug">{task.title}</h3>
                      <p className="text-[11px] text-slate-500 leading-relaxed mb-4">{task.description}</p>

                      <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-4 text-slate-600 font-medium select-none">
                        <span className="truncate">Deadline: <strong className="text-slate-800">{new Date(task.deadline).toLocaleDateString()}</strong></span>
                        <span className="truncate">Criteria: <strong className="text-indigo-600">{task.submissionType}</strong></span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex justify-end gap-1">
                      <button onClick={() => openEditTaskModal(task)} className="text-amber-600 hover:text-amber-800 p-2 rounded-xl hover:bg-amber-50 cursor-pointer" title="Edit Task"><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDeleteTask(task._id)} className="text-rose-600 hover:text-rose-800 p-2 rounded-xl hover:bg-rose-50 cursor-pointer" title="Delete Task"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
                {tasks.length === 0 && (
                  <div className="col-span-full py-16 text-center bg-white border border-dashed border-slate-300 rounded-3xl text-slate-500 font-semibold flex flex-col items-center justify-center gap-2">
                    <ClipboardList className="h-10 w-10 text-slate-300" />
                    <span>No learning tasks published for this cohort. Click "Add Task" to create one.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SUBMISSIONS EVALUATION AND GRADING */}
          {activeTab === 'submissions' && (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center select-none">
                <h3 className="text-sm font-bold text-slate-900 font-display">Trainee Submissions Audit</h3>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">
                  {submissions.length} Total Solutions Filed
                </span>
              </div>

              <div className="divide-y divide-slate-100 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="text-[10px] uppercase font-bold text-slate-400 bg-slate-50 select-none">
                      <th className="px-6 py-4">Trainee Candidate</th>
                      <th className="px-6 py-4">Assignment Task</th>
                      <th className="px-6 py-4">Workspace Materials</th>
                      <th className="px-6 py-4">Marks Awarded</th>
                      <th className="px-6 py-4">Evaluation Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {submissions.map((sub) => {
                      const isGraded = sub.status === 'Graded';
                      
                      return (
                        <tr key={sub._id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <strong className="text-slate-900 font-bold text-sm">{sub.studentName}</strong>
                              <span className="text-[10px] text-slate-400 mt-0.5">{sub.studentEmail}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-800">{sub.taskTitle}</span>
                              <span className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide font-medium">{sub.taskType}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-2 text-[10px] font-bold text-indigo-600">
                              {sub.githubLink && (
                                <a href={sub.githubLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md"><Code className="h-3 w-3" /> GitHub</a>
                              )}
                              {sub.liveUrl && (
                                <a href={sub.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md"><ExternalLink className="h-3 w-3" /> Demo</a>
                              )}
                              {!sub.githubLink && !sub.liveUrl && <span className="text-slate-400">Notes / Offline Solution</span>}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono font-bold text-slate-700">
                            {isGraded ? `${sub.marks} / ${sub.maxMarks || 100}` : '-- / --'}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase border inline-flex items-center gap-1 ${
                              sub.status === 'Graded' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                              sub.status === 'Rejected' || sub.status === 'Resubmission Requested' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                              'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}>
                              <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse"></span>
                              <span>{sub.status}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => openGradeModal(sub)}
                              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] rounded-lg uppercase tracking-wider shadow-sm cursor-pointer transition-colors"
                            >
                              Grade Solution
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {submissions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 font-semibold bg-slate-50/20">
                          No submissions filed by trainees yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: MENTOR star RATINGS AND PERFORMANCE FEEDBACK */}
          {activeTab === 'feedback' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 max-w-2xl mx-auto my-4 space-y-6">
              <div className="text-center space-y-2">
                <div className="h-12 w-12 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-full flex items-center justify-center mx-auto">
                  <Star className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Trainee Professional Rating</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">Grade performance metrics, Star scores, and provide formal career advice to active cohort participants.</p>
              </div>

              <form onSubmit={handleAddFeedback} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">Select Trainee Participant</label>
                  <select
                    required
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full border rounded-xl p-3 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-500 font-medium"
                  >
                    <option value="">-- Choose active trainee student --</option>
                    {students.filter(s => selectedInternship.applicants?.includes(s.id)).map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>{candidate.name} ({candidate.email})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">Professional Rating Scale (1 to 5 Stars)</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedbackForm({ ...feedbackForm, rating: star })}
                        className="p-1 cursor-pointer"
                      >
                        <Star 
                          className={`h-7 w-7 transition-all ${
                            star <= feedbackForm.rating 
                              ? 'text-amber-500 fill-amber-500 scale-110' 
                              : 'text-slate-200 hover:text-slate-300'
                          }`} 
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">Aptitude & Performance Appraisal Remarks</label>
                  <textarea
                    required
                    value={feedbackForm.remarks}
                    onChange={(e) => setFeedbackForm({ ...feedbackForm, remarks: e.target.value })}
                    className="w-full border rounded-xl p-3 h-24 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-500 font-medium"
                    placeholder="Provide professional remarks about core design work, documentation, work ethic, and technical aptitude..."
                  />
                </div>

                <div className="flex justify-end pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl uppercase tracking-wider shadow-md cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    <Send className="h-4 w-4" />
                    <span>Save Appraisal remarks</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-16 text-center text-slate-400 font-semibold select-none flex flex-col items-center justify-center gap-2">
          <Briefcase className="h-12 w-12 text-slate-300 animate-pulse" />
          <span>No Mentored Internships assigned to your Trainer ID.</span>
        </div>
      )}

      {/* --- ADD TASK MODAL --- */}
      <AnimatePresence>
        {showAddTaskModal && selectedInternship && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4 select-none">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">Add Internship Cohort Task</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Publish a new learning objective or criteria sheet</p>
                </div>
                <button onClick={() => { setShowAddTaskModal(false); resetTaskForm(); }} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Task Title</label>
                    <input type="text" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" placeholder="e.g., Build Auth Middleware" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Task Category Type</label>
                    <select value={taskForm.taskType} onChange={(e) => setTaskForm({ ...taskForm, taskType: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Daily Task">Daily Task Checklist</option>
                      <option value="Weekly Task">Weekly Code Sprint</option>
                      <option value="Mini Project">Mini Project Milestones</option>
                      <option value="Final Project">Final Thesis Project</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Task Scope & Description Checklist</label>
                  <textarea required value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 bg-slate-50 focus:outline-none" placeholder="Requirements scope, tech dependencies, files to edit..." />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Criteria Mode</label>
                    <select value={taskForm.submissionType} onChange={(e) => setTaskForm({ ...taskForm, submissionType: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="GitHub Link">GitHub Repo Link Only</option>
                      <option value="Live URL">Live Deployment Link</option>
                      <option value="Notes">Notes Text Paragraph</option>
                      <option value="PDF">PDF Report File</option>
                      <option value="ZIP">ZIP Codebase Bundle</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Deadline Date</label>
                    <input type="date" required value={taskForm.deadline} onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Max Score</label>
                    <input type="number" required value={taskForm.maxMarks} onChange={(e) => setTaskForm({ ...taskForm, maxMarks: Number(e.target.value) })} className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => { setShowAddTaskModal(false); resetTaskForm(); }} className="px-4 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer">Publish Task</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- EDIT TASK MODAL --- */}
      <AnimatePresence>
        {showEditTaskModal && selectedInternship && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4 select-none">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">Edit Internship Task</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Update current task specifications</p>
                </div>
                <button onClick={() => { setShowEditTaskModal(false); resetTaskForm(); }} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleEditTask} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Task Title</label>
                    <input type="text" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Task Category Type</label>
                    <select value={taskForm.taskType} onChange={(e) => setTaskForm({ ...taskForm, taskType: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Daily Task">Daily Task Checklist</option>
                      <option value="Weekly Task">Weekly Code Sprint</option>
                      <option value="Mini Project">Mini Project Milestones</option>
                      <option value="Final Project">Final Thesis Project</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Task Scope & Description Checklist</label>
                  <textarea required value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 bg-slate-50 focus:outline-none" />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Criteria Mode</label>
                    <select value={taskForm.submissionType} onChange={(e) => setTaskForm({ ...taskForm, submissionType: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="GitHub Link">GitHub Repo Link Only</option>
                      <option value="Live URL">Live Deployment Link</option>
                      <option value="Notes">Notes Text Paragraph</option>
                      <option value="PDF">PDF Report File</option>
                      <option value="ZIP">ZIP Codebase Bundle</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Deadline Date</label>
                    <input type="date" required value={taskForm.deadline} onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Max Score</label>
                    <input type="number" required value={taskForm.maxMarks} onChange={(e) => setTaskForm({ ...taskForm, maxMarks: Number(e.target.value) })} className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => { setShowEditTaskModal(false); resetTaskForm(); }} className="px-4 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer">Save Changes</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- EVALUATION / GRADING OVERLAY FORM --- */}
      <AnimatePresence>
        {showGradeModal && selectedSubmission && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4 select-none">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">Grade solution submission</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Candidate: <strong className="text-slate-700 font-bold">{selectedSubmission.studentName}</strong> &bull; Task: {selectedSubmission.taskTitle}</p>
                </div>
                <button onClick={() => setShowGradeModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleGradeSubmission} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Score Marks (Max: {selectedSubmission.maxMarks || 100})</label>
                    <input 
                      type="number" 
                      required 
                      max={selectedSubmission.maxMarks || 100}
                      min={0}
                      value={gradeForm.marks} 
                      onChange={(e) => setGradeForm({ ...gradeForm, marks: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Evaluation Decision</label>
                    <select value={gradeForm.status} onChange={(e) => setGradeForm({ ...gradeForm, status: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Graded">Accept & Pass (Graded)</option>
                      <option value="Rejected">Decline & Fail (Rejected)</option>
                      <option value="Resubmission Requested">Request Corrections (Resubmission)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Critique Remarks & Assessment</label>
                  <textarea 
                    required
                    value={gradeForm.feedback} 
                    onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 h-24 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-500 font-semibold" 
                    placeholder="Provide constructive assessment comments about implementation, code quality, and styling..." 
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => setShowGradeModal(false)} className="px-4 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer">Save Evaluation</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
