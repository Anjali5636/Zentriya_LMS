import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Search, Trash2, BookOpen, User, CheckCircle2, X, PlusCircle, BarChart3, Download, RefreshCw, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Test, Result, User as LMSUser } from '../types';

interface ManageQuizzesProps {
  token: string;
}

export default function ManageQuizzes({ token }: ManageQuizzesProps) {
  const [quizzes, setQuizzes] = useState<Test[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<LMSUser[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('all');
  const [selectedTrainerId, setSelectedTrainerId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Delete modal state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [quizToDelete, setQuizToDelete] = useState<Test | null>(null);

  const headers = { Authorization: `Bearer ${token}` };

  const loadAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // 1. Fetch courses
      const courseRes = await fetch('/api/courses', { headers });
      let courseList: Course[] = [];
      if (courseRes.ok) {
        courseList = await courseRes.json();
        setCourses(courseList);
      }

      // 2. Fetch users to filter trainers
      const userRes = await fetch('/api/users', { headers });
      if (userRes.ok) {
        const userList: LMSUser[] = await userRes.json();
        setTrainers(userList.filter(u => u.role === 'trainer'));
      }

      // 3. Fetch all quizzes
      // We will call a custom backend endpoint /api/tests that returns all quizzes.
      // If that doesn't exist, we will fetch for all courses or handle fallback gracefully.
      const quizRes = await fetch('/api/tests', { headers });
      let quizList: Test[] = [];
      if (quizRes.ok) {
        quizList = await quizRes.json();
        setQuizzes(quizList);
      } else {
        // Fallback: fetch sequentially for all courses
        const allQuizzes: Test[] = [];
        for (const course of courseList) {
          const res = await fetch(`/api/courses/${course._id}/tests`, { headers });
          if (res.ok) {
            const list = await res.json();
            allQuizzes.push(...list);
          }
        }
        setQuizzes(allQuizzes);
        quizList = allQuizzes;
      }

      // 4. Fetch all results/attempts to aggregate metrics
      const resultsRes = await fetch('/api/results', { headers });
      if (resultsRes.ok) {
        setResults(await resultsRes.json());
      } else {
        // Fallback: fetch results for each quiz in parallel
        const allResults: Result[] = [];
        await Promise.all(quizList.map(async (quiz) => {
          const res = await fetch(`/api/tests/${quiz._id}/results`, { headers });
          if (res.ok) {
            const list = await res.json();
            allResults.push(...list);
          }
        }));
        setResults(allResults);
      }
    } catch (err) {
      console.error('Error fetching admin quizzes data:', err);
      setErrorMsg('Failed to fetch quizzes data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [token]);

  const handleDeleteQuiz = async (quizId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/tests/${quizId}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        setSuccessMsg('Quiz deleted successfully.');
        setQuizzes(prev => prev.filter(q => q._id !== quizId));
        setResults(prev => prev.filter(r => r.testId !== quizId));
      } else {
        const data = await res.json();
        setErrorMsg(data.message || 'Failed to delete quiz.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to delete quiz.');
    } finally {
      setShowDeleteConfirm(false);
      setQuizToDelete(null);
    }
  };

  // Stats computation
  const totalQuizzes = quizzes.length;
  const activeQuizzes = quizzes.filter(q => q.status === 'published' || !q.status).length; // default published if status not specified
  const draftQuizzes = quizzes.filter(q => q.status === 'draft').length;
  const totalAttempts = results.length;
  
  // Calculate Pass/Fail across all results
  const passedStudents = results.filter(r => {
    // Find associated quiz
    const quiz = quizzes.find(q => q._id === r.testId);
    if (!quiz) return r.score / r.totalQuestions >= 0.5;
    const passMarks = quiz.passingMarks || Math.round((quiz.totalMarks || quiz.questions.length) * 0.5);
    const totalM = quiz.totalMarks || quiz.questions.length;
    // Check if score is a percentage or marks
    return r.score >= passMarks;
  }).length;
  const failedStudents = totalAttempts - passedStudents;

  // Filters logic
  const filteredQuizzes = quizzes.filter(quiz => {
    const matchesSearch = quiz.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (quiz.description && quiz.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCourse = selectedCourseId === 'all' || quiz.courseId === selectedCourseId;
    
    // Find course to check trainerId
    const courseObj = courses.find(c => c._id === quiz.courseId);
    const matchesTrainer = selectedTrainerId === 'all' || (courseObj && (courseObj.trainerId === selectedTrainerId || (courseObj.trainerIds && courseObj.trainerIds.includes(selectedTrainerId))));
    
    const quizStatus = quiz.status || 'published';
    const matchesStatus = selectedStatus === 'all' || quizStatus === selectedStatus;

    return matchesSearch && matchesCourse && matchesTrainer && matchesStatus;
  });

  const handleExportCSV = () => {
    if (filteredQuizzes.length === 0) return;
    const headersRow = [
      'Quiz ID', 'Quiz Title', 'Course Title', 'Time Limit (mins)', 'Questions Count', 'Status', 'Total Marks', 'Passing Marks'
    ];
    
    const rows = filteredQuizzes.map(q => {
      const course = courses.find(c => c._id === q.courseId);
      return [
        q._id,
        q.title,
        course ? course.title : 'Unknown Course',
        q.duration,
        q.questions?.length || 0,
        q.status || 'published',
        q.totalMarks || q.questions?.length || 0,
        q.passingMarks || Math.round((q.totalMarks || q.questions?.length || 0) * 0.5)
      ];
    });

    const csvContent = [headersRow, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `LMS_Admin_Quizzes_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="admin-quizzes-view">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Global Quiz Control Panel</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor, filter, and audit assessments across Zentriya classrooms, oversee attempts, and download reports.
          </p>
        </div>

        <button 
          onClick={handleExportCSV}
          disabled={filteredQuizzes.length === 0}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export Quiz Sheet (CSV)</span>
        </button>
      </div>

      {errorMsg && (
        <div className="mb-6 p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Quizzes</span>
          <span className="text-xl font-bold text-slate-900 font-display mt-2">{totalQuizzes}</span>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Quizzes</span>
          <span className="text-xl font-bold text-emerald-600 font-display mt-2">{activeQuizzes}</span>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Draft Quizzes</span>
          <span className="text-xl font-bold text-amber-600 font-display mt-2">{draftQuizzes}</span>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Attempts Taken</span>
          <span className="text-xl font-bold text-blue-600 font-display mt-2">{totalAttempts}</span>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Passed Students</span>
          <span className="text-xl font-bold text-emerald-600 font-display mt-2">{passedStudents}</span>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Failed Students</span>
          <span className="text-xl font-bold text-rose-600 font-display mt-2">{failedStudents}</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search quiz title or description..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs border rounded-xl pl-10 pr-4 py-2.5 outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50/50"
            />
          </div>

          {/* Course filter */}
          <div>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full text-xs border rounded-xl p-2.5 bg-slate-50/50 outline-none cursor-pointer focus:ring-1 focus:ring-brand-500 text-slate-700 font-semibold"
            >
              <option value="all">Filter: All Courses</option>
              {courses.map(c => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>

          {/* Trainer filter */}
          <div>
            <select
              value={selectedTrainerId}
              onChange={(e) => setSelectedTrainerId(e.target.value)}
              className="w-full text-xs border rounded-xl p-2.5 bg-slate-50/50 outline-none cursor-pointer focus:ring-1 focus:ring-brand-500 text-slate-700 font-semibold"
            >
              <option value="all">Filter: All Trainers</option>
              {trainers.map(t => (
                <option key={t._id} value={t._id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-xs border rounded-xl p-2.5 bg-slate-50/50 outline-none cursor-pointer focus:ring-1 focus:ring-brand-500 text-slate-700 font-semibold"
            >
              <option value="all">Filter: All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quizzes Grid layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredQuizzes.map((quiz) => {
          const course = courses.find(c => c._id === quiz.courseId);
          const quizAttempts = results.filter(r => r.testId === quiz._id);
          const isDraft = quiz.status === 'draft';
          
          return (
            <div 
              key={quiz._id} 
              className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow relative"
              id={`admin-quiz-card-${quiz._id}`}
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                    isDraft ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  }`}>
                    {isDraft ? 'Draft' : 'Active'}
                  </span>

                  <button 
                    onClick={() => {
                      setQuizToDelete(quiz);
                      setShowDeleteConfirm(true);
                    }}
                    className="p-1.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg hover:bg-rose-100 cursor-pointer shadow-sm"
                    title="Delete Quiz"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-tight font-display">{quiz.title}</h3>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">{quiz.description || 'No description provided.'}</p>

                <div className="mt-4 space-y-1.5 border-t border-slate-50 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                    <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{course ? course.title : 'No course associated'}</span>
                  </div>
                  {course?.trainerName && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                      <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">By {course.trainerName}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-[11px] font-bold uppercase tracking-wide text-slate-400">
                <span>{quiz.duration} Mins</span>
                <span>{quiz.questions?.length || 0} Questions</span>
                <span className="text-brand-600 bg-brand-50/50 px-2 py-0.5 rounded-md">{quizAttempts.length} Attempts</span>
              </div>
            </div>
          );
        })}

        {filteredQuizzes.length === 0 && (
          <div className="col-span-full bg-white border border-slate-150 rounded-2xl p-12 text-center shadow-sm max-w-xl mx-auto">
            <ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-900">No Quizzes Found</h3>
            <p className="text-xs text-slate-400 mt-1">Try modifying your filters, status options, or search terms.</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && quizToDelete && (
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
                    setShowDeleteConfirm(false); 
                    setQuizToDelete(null); 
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
                <h4 className="text-sm font-bold text-slate-900 mb-2">Are you sure you want to delete this quiz?</h4>
                <p className="text-xs text-slate-500 leading-normal">
                  You are about to delete <strong className="text-slate-800">{quizToDelete.title}</strong>. 
                  This will safely delete this quiz and all of its student submissions. This action cannot be undone.
                </p>
              </div>
              <div className="flex justify-end gap-2.5 mt-6 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => { 
                    setShowDeleteConfirm(false); 
                    setQuizToDelete(null); 
                  }} 
                  className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer text-xs"
                  id="delete-cancel-btn"
                >
                  No
                </button>
                <button 
                  type="button" 
                  onClick={() => handleDeleteQuiz(quizToDelete._id)} 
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
