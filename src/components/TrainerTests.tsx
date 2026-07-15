import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Plus, BookOpen, Clock, AlertCircle, Edit, Trash2, CheckCircle2, ChevronUp, ChevronDown, 
  ArrowLeft, Upload, Image, HelpCircle, X, Download, FileText, Settings, Eye, CheckSquare, BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Test, Result, QuizQuestion } from '../types';

interface TrainerTestsProps {
  token: string;
}

export default function TrainerTests({ token }: TrainerTestsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [tests, setTests] = useState<Test[]>([]);
  const [selectedTest, setSelectedTest] = useState<Test | null>(null);
  const [testResults, setTestResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  // Messages
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Editor states (Add & Edit)
  const [isEditing, setIsEditing] = useState(false); // false = view/list, true = quiz editor
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null); // null = creating, string = editing

  // Delete confirmation modal state
  const [deleteQuizId, setDeleteQuizId] = useState<string | null>(null);

  // Editor Form Fields
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDescription, setQuizDescription] = useState('');
  const [quizInstructions, setQuizInstructions] = useState('');
  const [quizDuration, setQuizDuration] = useState('15');
  const [passingMarks, setPassingMarks] = useState('5');
  const [totalMarks, setTotalMarks] = useState('10');
  const [quizStatus, setQuizStatus] = useState<'published' | 'draft'>('published');

  // Settings
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [showResultImmediately, setShowResultImmediately] = useState(true);
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(true);
  const [maxAttempts, setMaxAttempts] = useState('1');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');

  // Questions
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);

  // Detailed attempt score viewer modal
  const [selectedAttempt, setSelectedAttempt] = useState<Result | null>(null);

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

  const fetchTests = async () => {
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}/tests`, { headers });
      if (res.ok) {
        const list = await res.json();
        setTests(list);
        if (list.length > 0) {
          // Keep selection if exists, else select first
          const stillExists = list.find((t: Test) => selectedTest && t._id === selectedTest._id);
          setSelectedTest(stillExists || list[0]);
        } else {
          setSelectedTest(null);
          setTestResults([]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTests();
  }, [selectedCourse]);

  useEffect(() => {
    if (!selectedTest) {
      setTestResults([]);
      return;
    }
    const fetchResults = async () => {
      try {
        const res = await fetch(`/api/tests/${selectedTest._id}/results`, { headers });
        if (res.ok) {
          setTestResults(await res.json());
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchResults();
  }, [selectedTest]);

  const handleCourseChange = (courseId: string) => {
    const matched = courses.find(c => c._id === courseId);
    if (matched) {
      setSelectedCourse(matched);
      localStorage.setItem('trainer_focus_course_id', courseId);
    }
  };

  // Open Builder for NEW Quiz
  const handleOpenCreateQuiz = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingQuizId(null);
    
    // Reset Form fields
    setQuizTitle('');
    setQuizDescription('');
    setQuizInstructions('');
    setQuizDuration('15');
    setPassingMarks('5');
    setTotalMarks('10');
    setQuizStatus('published');
    setShuffleQuestions(false);
    setShuffleOptions(false);
    setShowResultImmediately(true);
    setShowCorrectAnswers(true);
    setMaxAttempts('1');
    setStartDate('');
    setStartTime('');
    setEndDate('');
    setEndTime('');

    // Default with 1 MCQ (Single Correct) question
    setQuestions([
      {
        questionText: '',
        type: 'single',
        options: ['', '', '', ''],
        correctAnswer: 0,
        correctOptionIndex: 0,
        marks: 2,
        explanation: ''
      }
    ]);

    setIsEditing(true);
  };

  // Open Builder for EDITING existing Quiz
  const handleOpenEditQuiz = (quiz: Test) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingQuizId(quiz._id);

    setQuizTitle(quiz.title || '');
    setQuizDescription(quiz.description || '');
    setQuizInstructions(quiz.instructions || '');
    setQuizDuration(String(quiz.duration || 15));
    setPassingMarks(String(quiz.passingMarks || 5));
    setTotalMarks(String(quiz.totalMarks || 10));
    setQuizStatus(quiz.status || 'published');

    if (quiz.settings) {
      setShuffleQuestions(quiz.settings.shuffleQuestions || false);
      setShuffleOptions(quiz.settings.shuffleOptions || false);
      setShowResultImmediately(quiz.settings.showResultImmediately !== false);
      setShowCorrectAnswers(quiz.settings.showCorrectAnswers !== false);
      setMaxAttempts(String(quiz.settings.maxAttempts || 1));
      
      if (quiz.settings.startDate) {
        const d = new Date(quiz.settings.startDate);
        setStartDate(quiz.settings.startDate.substring(0, 10));
        setStartTime(quiz.settings.startDate.substring(11, 16));
      } else {
        setStartDate('');
        setStartTime('');
      }

      if (quiz.settings.endDate) {
        const d = new Date(quiz.settings.endDate);
        setEndDate(quiz.settings.endDate.substring(0, 10));
        setEndTime(quiz.settings.endDate.substring(11, 16));
      } else {
        setEndDate('');
        setEndTime('');
      }
    } else {
      setShuffleQuestions(false);
      setShuffleOptions(false);
      setShowResultImmediately(true);
      setShowCorrectAnswers(true);
      setMaxAttempts('1');
      setStartDate('');
      setStartTime('');
      setEndDate('');
      setEndTime('');
    }

    // Load questions, ensuring safety
    const formattedQuestions: QuizQuestion[] = quiz.questions.map(q => ({
      questionText: q.questionText || '',
      type: q.type || 'single',
      options: q.options || ['', '', '', ''],
      correctAnswer: q.correctAnswer !== undefined ? q.correctAnswer : q.correctOptionIndex,
      correctOptionIndex: q.correctOptionIndex !== undefined ? q.correctOptionIndex : 0,
      image: q.image || '',
      marks: q.marks || 1,
      explanation: q.explanation || ''
    }));

    setQuestions(formattedQuestions);
    setIsEditing(true);
  };

  // Question manipulation
  const addQuestion = (type: 'single' | 'multiple' | 'true_false' | 'fill_in_the_blank') => {
    let newQ: QuizQuestion = {
      questionText: '',
      type,
      options: [],
      correctAnswer: '',
      correctOptionIndex: 0,
      marks: 1,
      explanation: ''
    };

    if (type === 'single') {
      newQ.options = ['', '', '', ''];
      newQ.correctAnswer = 0;
      newQ.correctOptionIndex = 0;
    } else if (type === 'multiple') {
      newQ.options = ['', '', '', ''];
      newQ.correctAnswer = [];
    } else if (type === 'true_false') {
      newQ.options = ['True', 'False'];
      newQ.correctAnswer = true;
    } else if (type === 'fill_in_the_blank') {
      newQ.options = [];
      newQ.correctAnswer = '';
    }

    setQuestions([...questions, newQ]);
  };

  const deleteQuestion = (index: number) => {
    const updated = questions.filter((_, idx) => idx !== index);
    setQuestions(updated);
  };

  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === questions.length - 1) return;
    
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const updated = [...questions];
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setQuestions(updated);
  };

  const handleQuestionChange = (index: number, field: keyof QuizQuestion, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const handleOptionChange = (qIndex: number, oIndex: number, val: string) => {
    const updated = [...questions];
    const opts = [...updated[qIndex].options];
    opts[oIndex] = val;
    updated[qIndex].options = opts;
    setQuestions(updated);
  };

  const addOptionField = (qIndex: number) => {
    const updated = [...questions];
    if (updated[qIndex].options.length >= 6) return;
    updated[qIndex].options = [...updated[qIndex].options, ''];
    setQuestions(updated);
  };

  const removeOptionField = (qIndex: number, oIndex: number) => {
    const updated = [...questions];
    if (updated[qIndex].options.length <= 2) return;
    
    const currentCorrect = updated[qIndex].correctAnswer;
    
    // Update correct answer if index is removed
    if (updated[qIndex].type === 'single') {
      if (currentCorrect === oIndex) {
        updated[qIndex].correctAnswer = 0;
        updated[qIndex].correctOptionIndex = 0;
      } else if (Number(currentCorrect) > oIndex) {
        updated[qIndex].correctAnswer = Number(currentCorrect) - 1;
        updated[qIndex].correctOptionIndex = Number(currentCorrect) - 1;
      }
    } else if (updated[qIndex].type === 'multiple' && Array.isArray(currentCorrect)) {
      const filteredCorrect = currentCorrect
        .filter(idx => idx !== oIndex)
        .map(idx => (idx > oIndex ? idx - 1 : idx));
      updated[qIndex].correctAnswer = filteredCorrect;
    }

    updated[qIndex].options = updated[qIndex].options.filter((_, idx) => idx !== oIndex);
    setQuestions(updated);
  };

  // Image Upload helper
  const handleImageUpload = (qIndex: number, file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      handleQuestionChange(qIndex, 'image', reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteQuiz = (quizId: string) => {
    setDeleteQuizId(quizId);
  };

  const executeDeleteQuiz = async (quizId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/tests/${quizId}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        setSuccessMsg('Quiz deleted successfully.');
        setSelectedTest(null);
        fetchTests();
      } else {
        setErrorMsg('Failed to delete quiz.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('An error occurred during deletion.');
    }
  };

  // Save Quiz Handler
  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Dynamic validations
    if (!selectedCourse) {
      setErrorMsg('No active course selected.');
      return;
    }
    if (!quizTitle.trim()) {
      setErrorMsg('Quiz Title is required.');
      return;
    }
    if (questions.length === 0) {
      setErrorMsg('Quiz must have at least one question.');
      return;
    }

    // Questions validation
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        setErrorMsg(`Question ${i + 1} text cannot be empty.`);
        return;
      }

      if (q.type === 'single' || q.type === 'multiple') {
        if (q.options.some(o => !o.trim())) {
          setErrorMsg(`Options for Question ${i + 1} cannot be empty.`);
          return;
        }

        if (q.type === 'single') {
          const ans = Number(q.correctAnswer);
          if (isNaN(ans) || ans < 0 || ans >= q.options.length) {
            setErrorMsg(`Please select a valid correct option for Question ${i + 1}.`);
            return;
          }
        } else if (q.type === 'multiple') {
          const ansList = q.correctAnswer;
          if (!Array.isArray(ansList) || ansList.length === 0) {
            setErrorMsg(`Please mark at least one correct option for Multiple-Choice Question ${i + 1}.`);
            return;
          }
        }
      }

      if (q.type === 'fill_in_the_blank') {
        if (!String(q.correctAnswer).trim()) {
          setErrorMsg(`Please provide a correct answer for Fill in the Blank Question ${i + 1}.`);
          return;
        }
      }

      if (q.marks <= 0) {
        setErrorMsg(`Marks for Question ${i + 1} must be greater than 0.`);
        return;
      }
    }

    // Passing marks validation
    const pMarks = Number(passingMarks);
    const tMarks = Number(totalMarks);
    if (isNaN(pMarks) || pMarks <= 0) {
      setErrorMsg('Passing Marks must be greater than 0.');
      return;
    }
    if (isNaN(tMarks) || tMarks <= 0) {
      setErrorMsg('Total Marks must be greater than 0.');
      return;
    }
    if (pMarks > tMarks) {
      setErrorMsg('Passing Marks cannot exceed Total Marks.');
      return;
    }

    // Time restrictions parsing
    let startDT: string | undefined = undefined;
    if (startDate) {
      startDT = new Date(`${startDate}T${startTime || '00:00'}`).toISOString();
    }
    let endDT: string | undefined = undefined;
    if (endDate) {
      endDT = new Date(`${endDate}T${endTime || '23:59'}`).toISOString();
      if (startDT && new Date(startDT) >= new Date(endDT)) {
        setErrorMsg('End Date & Time must be after Start Date & Time.');
        return;
      }
    }

    // Assemble Settings
    const settings = {
      shuffleQuestions,
      shuffleOptions,
      showResultImmediately,
      showCorrectAnswers,
      maxAttempts: Number(maxAttempts) || 1,
      startDate: startDT,
      endDate: endDT
    };

    // Assemble questions payload with correctOptionIndex mapping for maximum compliance
    const questionsPayload = questions.map(q => {
      const idx = q.type === 'single' ? Number(q.correctAnswer) : 0;
      return {
        ...q,
        correctOptionIndex: idx, // legacy fallback compatibility
        marks: Number(q.marks)
      };
    });

    const payload = {
      courseId: selectedCourse._id,
      title: quizTitle.trim(),
      description: quizDescription.trim(),
      instructions: quizInstructions.trim(),
      status: quizStatus,
      duration: Number(quizDuration) || 15,
      passingMarks: pMarks,
      totalMarks: tMarks,
      settings,
      questions: questionsPayload
    };

    try {
      const url = editingQuizId 
        ? `/api/tests/${editingQuizId}` 
        : `/api/courses/${selectedCourse._id}/tests`;
      const method = editingQuizId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSuccessMsg(editingQuizId ? 'Quiz updated successfully!' : 'Quiz published successfully!');
        setIsEditing(false);
        setEditingQuizId(null);
        fetchTests();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Failed to save quiz.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Server connection failed while saving.');
    }
  };

  // Helper for toggle checkboxes for multiple correct
  const toggleMultipleCorrect = (qIndex: number, oIndex: number) => {
    const updated = [...questions];
    let correct = Array.isArray(updated[qIndex].correctAnswer) 
      ? (updated[qIndex].correctAnswer as number[]) 
      : [];
    
    if (correct.includes(oIndex)) {
      correct = correct.filter(idx => idx !== oIndex);
    } else {
      correct = [...correct, oIndex].sort();
    }
    updated[qIndex].correctAnswer = correct;
    setQuestions(updated);
  };

  const handleExportCSVReport = () => {
    if (!selectedTest || testResults.length === 0) return;
    const headersRow = [
      'Student Name', 'Student Email', 'Score', 'Total Questions', 'Percentage %', 'Result Status', 'Submitted At', 'Trainer Remarks'
    ];
    
    const rows = testResults.map(res => [
      res.studentName || 'Unknown Student',
      res.studentEmail || '-',
      res.score,
      res.totalQuestions,
      res.percentage !== undefined ? `${res.percentage}%` : `${Math.round((res.score / res.totalQuestions)*100)}%`,
      res.result || 'Pass',
      new Date(res.submittedAt).toLocaleString(),
      res.trainerRemarks || ''
    ]);

    const csvContent = [headersRow, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Quiz_Report_${selectedTest.title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Save trainer comments/remarks for an attempt
  const handleSaveRemarks = async (attemptId: string, remarks: string) => {
    try {
      const res = await fetch(`/api/results/${attemptId}/remarks`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ trainerRemarks: remarks })
      });
      if (res.ok) {
        // Update local state
        setTestResults(prev => prev.map(r => r._id === attemptId ? { ...r, trainerRemarks: remarks } : r));
        if (selectedAttempt && selectedAttempt._id === attemptId) {
          setSelectedAttempt({ ...selectedAttempt, trainerRemarks: remarks });
        }
        setSuccessMsg('Remarks updated successfully.');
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
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-quizzes-view">
      
      {/* Messages */}
      {successMsg && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{successMsg}</span>
          </span>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-500 hover:text-emerald-700">×</button>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-xl flex items-center justify-between animate-shake">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>{errorMsg}</span>
          </span>
          <button onClick={() => setErrorMsg(null)} className="text-rose-500 hover:text-rose-700">×</button>
        </div>
      )}

      {isEditing ? (
        // ==========================================
        // QUIZ CREATOR & QUESTION BUILDER PANEL
        // ==========================================
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <button 
              type="button" 
              onClick={() => setIsEditing(false)} 
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-bold uppercase transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Console</span>
            </button>
            <h2 className="text-base font-bold text-slate-900 font-display">
              {editingQuizId ? `Edit Quiz: ${quizTitle}` : 'Construct Advanced Assessment'}
            </h2>
          </div>

          <form onSubmit={handleSaveQuiz} className="space-y-6 text-xs font-medium text-slate-700">
            {/* Step 1: Core Meta Information */}
            <div className="space-y-4 bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Settings className="h-4 w-4 text-brand-600" />
                <span>1. Quiz Information & Evaluation Scheme</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-slate-600 mb-1">Quiz Title *</label>
                  <input 
                    type="text" 
                    required 
                    value={quizTitle} 
                    onChange={(e) => setQuizTitle(e.target.value)} 
                    className="w-full text-xs border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 bg-white shadow-sm"
                    placeholder="e.g. Node.js Streams & Buffers Mastery Assessment" 
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-600 mb-1">Description</label>
                  <textarea 
                    value={quizDescription} 
                    onChange={(e) => setQuizDescription(e.target.value)} 
                    className="w-full text-xs border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 bg-white shadow-sm h-16 resize-none"
                    placeholder="Briefly summarize the target concepts..." 
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-600 mb-1">Syllabus / Special Instructions</label>
                  <textarea 
                    value={quizInstructions} 
                    onChange={(e) => setQuizInstructions(e.target.value)} 
                    className="w-full text-xs border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 bg-white shadow-sm h-16 resize-none"
                    placeholder="Provide exam rules, guidelines, or passing scores..." 
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">Time Limit (Minutes) *</label>
                  <input 
                    type="number" 
                    required 
                    min="1"
                    value={quizDuration} 
                    onChange={(e) => setQuizDuration(e.target.value)} 
                    className="w-full text-xs border rounded-xl p-2.5 outline-none bg-white shadow-sm" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-600 mb-1">Passing Marks *</label>
                    <input 
                      type="number" 
                      required 
                      min="1"
                      value={passingMarks} 
                      onChange={(e) => setPassingMarks(e.target.value)} 
                      className="w-full text-xs border rounded-xl p-2.5 outline-none bg-white shadow-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Total Marks *</label>
                    <input 
                      type="number" 
                      required 
                      min="1"
                      value={totalMarks} 
                      onChange={(e) => setTotalMarks(e.target.value)} 
                      className="w-full text-xs border rounded-xl p-2.5 outline-none bg-white shadow-sm" 
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">Max Attempts Allowed *</label>
                  <input 
                    type="number" 
                    required 
                    min="1"
                    value={maxAttempts} 
                    onChange={(e) => setMaxAttempts(e.target.value)} 
                    className="w-full text-xs border rounded-xl p-2.5 outline-none bg-white shadow-sm" 
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">Save Status</label>
                  <select 
                    value={quizStatus} 
                    onChange={(e) => setQuizStatus(e.target.value as any)} 
                    className="w-full text-xs border rounded-xl p-2.5 outline-none bg-white shadow-sm cursor-pointer"
                  >
                    <option value="published">Publish (Visible to Students)</option>
                    <option value="draft">Draft (Save as Offline Draft)</option>
                  </select>
                </div>

                {/* Date & Time Restrictions */}
                <div>
                  <label className="block text-slate-600 mb-1">Availability Start (Date & Time)</label>
                  <div className="flex gap-1">
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-1/2 text-xs border rounded-xl p-2 bg-white" />
                    <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-1/2 text-xs border rounded-xl p-2 bg-white" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">Availability End (Date & Time)</label>
                  <div className="flex gap-1">
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-1/2 text-xs border rounded-xl p-2 bg-white" />
                    <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-1/2 text-xs border rounded-xl p-2 bg-white" />
                  </div>
                </div>
              </div>

              {/* Behavior Settings checkboxes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-200">
                <label className="flex items-center gap-2.5 p-2 bg-white border rounded-xl shadow-sm cursor-pointer hover:bg-slate-50 select-none">
                  <input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4" />
                  <div>
                    <span className="font-bold text-slate-800">Shuffle Questions</span>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Shuffles question sequence per attempt</p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2 bg-white border rounded-xl shadow-sm cursor-pointer hover:bg-slate-50 select-none">
                  <input type="checkbox" checked={shuffleOptions} onChange={(e) => setShuffleOptions(e.target.checked)} className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4" />
                  <div>
                    <span className="font-bold text-slate-800">Shuffle Options</span>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Shuffles choices for multiple-choice questions</p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2 bg-white border rounded-xl shadow-sm cursor-pointer hover:bg-slate-50 select-none">
                  <input type="checkbox" checked={showResultImmediately} onChange={(e) => setShowResultImmediately(e.target.checked)} className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4" />
                  <div>
                    <span className="font-bold text-slate-800">Show Results Immediately</span>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Students see score immediately on submit</p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2 bg-white border rounded-xl shadow-sm cursor-pointer hover:bg-slate-50 select-none">
                  <input type="checkbox" checked={showCorrectAnswers} onChange={(e) => setShowCorrectAnswers(e.target.checked)} className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4" />
                  <div>
                    <span className="font-bold text-slate-800">Show Correct Answers & Explanations</span>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Reveals correct choices and tutoring explanations</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Step 2: Advanced Interactive Question Builder */}
            <div className="space-y-6 border-t border-slate-100 pt-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <HelpCircle className="h-4 w-4 text-brand-600" />
                    <span>2. Build & Structure Questions Ledger ({questions.length})</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Choose multiple item types, upload optional graphics, and define answer structures.</p>
                </div>

                {/* Dropdown/Buttons to add different types */}
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => addQuestion('single')} className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer">
                    <Plus className="h-3 w-3" /> MCQ (Single)
                  </button>
                  <button type="button" onClick={() => addQuestion('multiple')} className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer">
                    <Plus className="h-3 w-3" /> MCQ (Multi)
                  </button>
                  <button type="button" onClick={() => addQuestion('true_false')} className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer">
                    <Plus className="h-3 w-3" /> True/False
                  </button>
                  <button type="button" onClick={() => addQuestion('fill_in_the_blank')} className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer">
                    <Plus className="h-3 w-3" /> Fill In Blank
                  </button>
                </div>
              </div>

              {/* Questions Stack */}
              <div className="space-y-6">
                {questions.map((q, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4 relative" id={`question-builder-card-${idx}`}>
                    
                    {/* Floating Controls for Question Card */}
                    <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                      <span className="font-extrabold text-xs text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-lg border border-brand-100">
                        Question {idx + 1}
                      </span>
                      
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveQuestion(idx, 'up')} disabled={idx === 0} className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 cursor-pointer" title="Move Up">
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => moveQuestion(idx, 'down')} disabled={idx === questions.length - 1} className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 cursor-pointer" title="Move Down">
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => deleteQuestion(idx)} className="p-1 text-rose-500 hover:text-rose-700 ml-2 cursor-pointer" title="Delete Question">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question Meta Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-slate-500 font-bold mb-1">Question Type</label>
                        <select 
                          value={q.type} 
                          onChange={(e) => {
                            const newType = e.target.value as any;
                            // reset options / correct answers appropriately to prevent corruptions
                            const updated = [...questions];
                            updated[idx].type = newType;
                            if (newType === 'single') {
                              updated[idx].options = ['', '', '', ''];
                              updated[idx].correctAnswer = 0;
                            } else if (newType === 'multiple') {
                              updated[idx].options = ['', '', '', ''];
                              updated[idx].correctAnswer = [];
                            } else if (newType === 'true_false') {
                              updated[idx].options = ['True', 'False'];
                              updated[idx].correctAnswer = true;
                            } else if (newType === 'fill_in_the_blank') {
                              updated[idx].options = [];
                              updated[idx].correctAnswer = '';
                            }
                            setQuestions(updated);
                          }} 
                          className="w-full text-xs border rounded-xl p-2 bg-white"
                        >
                          <option value="single">Multiple Choice (Single Correct)</option>
                          <option value="multiple">Multiple Choice (Multiple Correct)</option>
                          <option value="true_false">True / False</option>
                          <option value="fill_in_the_blank">Fill in the Blank</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 font-bold mb-1">Marks Allocation</label>
                        <input 
                          type="number" 
                          min="1" 
                          required
                          value={q.marks} 
                          onChange={(e) => handleQuestionChange(idx, 'marks', Number(e.target.value) || 1)} 
                          className="w-full text-xs border rounded-xl p-2 bg-white" 
                        />
                      </div>
                    </div>

                    {/* Question Text */}
                    <div>
                      <label className="block text-slate-500 font-bold mb-1">Question Text *</label>
                      <input 
                        type="text" 
                        required
                        value={q.questionText} 
                        onChange={(e) => handleQuestionChange(idx, 'questionText', e.target.value)} 
                        placeholder="e.g. Which of the following describes asynchronous execution flow in Node?"
                        className="w-full text-xs border rounded-xl p-2.5 bg-white shadow-sm" 
                      />
                    </div>

                    {/* Question Image (Optional) */}
                    <div className="space-y-2">
                      <label className="block text-slate-500 font-bold">Question Image (Optional)</label>
                      <div className="flex items-center gap-3">
                        {q.image ? (
                          <div className="relative h-16 w-24 border rounded-xl overflow-hidden bg-slate-100 group">
                            <img src={q.image} referrerPolicy="no-referrer" alt="Question preview" className="h-full w-full object-cover" />
                            <button 
                              type="button" 
                              onClick={() => handleQuestionChange(idx, 'image', '')}
                              className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex justify-center items-center text-white"
                            >
                              <X className="h-5 w-5" />
                            </button>
                          </div>
                        ) : (
                          <label className="border border-dashed border-slate-300 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100/50 transition-colors w-28 text-center text-[10px] text-slate-400 font-bold">
                            <Upload className="h-4 w-4 mb-1 text-slate-400" />
                            <span>Upload Image</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  handleImageUpload(idx, e.target.files[0]);
                                }
                              }} 
                            />
                          </label>
                        )}
                        <input 
                          type="text" 
                          placeholder="Or paste external image URL..." 
                          value={q.image || ''} 
                          onChange={(e) => handleQuestionChange(idx, 'image', e.target.value)}
                          className="flex-1 text-xs border rounded-xl p-2 bg-white" 
                        />
                      </div>
                    </div>

                    {/* Question Choices & Answers Selection */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3.5">
                      {q.type === 'single' && (
                        <div className="space-y-2.5">
                          <div className="flex justify-between items-center">
                            <label className="block text-slate-700 font-bold">Answer Options (Select One Correct Index)</label>
                            <button type="button" onClick={() => addOptionField(idx)} className="text-[10px] text-brand-600 hover:text-brand-700 font-bold flex items-center gap-1">
                              <Plus className="h-3 w-3" /> Add Choice
                            </button>
                          </div>
                          <div className="space-y-2">
                            {q.options.map((opt, oidx) => (
                              <div key={oidx} className="flex items-center gap-2">
                                <input 
                                  type="radio" 
                                  name={`correct-single-${idx}`} 
                                  checked={Number(q.correctAnswer) === oidx} 
                                  onChange={() => handleQuestionChange(idx, 'correctAnswer', oidx)} 
                                  className="text-brand-600 focus:ring-brand-500 h-4 w-4 cursor-pointer" 
                                />
                                <input 
                                  type="text" 
                                  required
                                  value={opt} 
                                  onChange={(e) => handleOptionChange(idx, oidx, e.target.value)} 
                                  placeholder={`Choice ${oidx + 1}`}
                                  className="flex-1 text-xs border rounded-xl p-2 bg-slate-50/30" 
                                />
                                <button type="button" onClick={() => removeOptionField(idx, oidx)} disabled={q.options.length <= 2} className="p-1 text-slate-300 hover:text-rose-500 disabled:opacity-20 cursor-pointer">
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.type === 'multiple' && (
                        <div className="space-y-2.5">
                          <div className="flex justify-between items-center">
                            <label className="block text-slate-700 font-bold">Answer Options (Check All Correct Indices)</label>
                            <button type="button" onClick={() => addOptionField(idx)} className="text-[10px] text-brand-600 hover:text-brand-700 font-bold flex items-center gap-1">
                              <Plus className="h-3 w-3" /> Add Choice
                            </button>
                          </div>
                          <div className="space-y-2">
                            {q.options.map((opt, oidx) => {
                              const isChecked = Array.isArray(q.correctAnswer) && q.correctAnswer.includes(oidx);
                              return (
                                <div key={oidx} className="flex items-center gap-2">
                                  <input 
                                    type="checkbox" 
                                    checked={isChecked} 
                                    onChange={() => toggleMultipleCorrect(idx, oidx)} 
                                    className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4 cursor-pointer" 
                                  />
                                  <input 
                                    type="text" 
                                    required
                                    value={opt} 
                                    onChange={(e) => handleOptionChange(idx, oidx, e.target.value)} 
                                    placeholder={`Choice ${oidx + 1}`}
                                    className="flex-1 text-xs border rounded-xl p-2 bg-slate-50/30" 
                                  />
                                  <button type="button" onClick={() => removeOptionField(idx, oidx)} disabled={q.options.length <= 2} className="p-1 text-slate-300 hover:text-rose-500 disabled:opacity-20 cursor-pointer">
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {q.type === 'true_false' && (
                        <div className="space-y-2">
                          <label className="block text-slate-700 font-bold">Select Correct Answer</label>
                          <div className="grid grid-cols-2 gap-3">
                            <button 
                              type="button" 
                              onClick={() => handleQuestionChange(idx, 'correctAnswer', true)} 
                              className={`py-2.5 rounded-xl border font-bold text-center transition-all ${
                                q.correctAnswer === true 
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-sm ring-1 ring-emerald-300' 
                                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              True
                            </button>
                            <button 
                              type="button" 
                              onClick={() => handleQuestionChange(idx, 'correctAnswer', false)} 
                              className={`py-2.5 rounded-xl border font-bold text-center transition-all ${
                                q.correctAnswer === false 
                                  ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-sm ring-1 ring-rose-300' 
                                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              False
                            </button>
                          </div>
                        </div>
                      )}

                      {q.type === 'fill_in_the_blank' && (
                        <div className="space-y-2">
                          <label className="block text-slate-700 font-bold">Provide Correct Text Answer *</label>
                          <input 
                            type="text" 
                            required
                            value={String(q.correctAnswer || '')} 
                            onChange={(e) => handleQuestionChange(idx, 'correctAnswer', e.target.value)} 
                            placeholder="Enter the precise correct keyword/text (evaluation will be case-insensitive)..."
                            className="w-full text-xs border rounded-xl p-2.5 bg-slate-50/50" 
                          />
                        </div>
                      )}
                    </div>

                    {/* Explanations block */}
                    <div>
                      <label className="block text-slate-500 font-bold mb-1">Answer Tutoring Explanation / Rationales</label>
                      <textarea 
                        value={q.explanation || ''} 
                        onChange={(e) => handleQuestionChange(idx, 'explanation', e.target.value)} 
                        placeholder="Provide detailed rationales to display to students when viewing corrected results..."
                        className="w-full text-xs border rounded-xl p-2 bg-white resize-none h-12" 
                      />
                    </div>

                  </div>
                ))}

                {questions.length === 0 && (
                  <div className="p-8 text-center bg-slate-50 border rounded-2xl text-slate-400">
                    Your questions list is empty. Click one of the buttons above to build MCQ, True/False, or Fill in the Blank items.
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex justify-end gap-3 pt-5 border-t border-slate-200">
              <button 
                type="button" 
                onClick={() => setIsEditing(false)} 
                className="px-5 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-5 py-2.5 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer shadow-md shadow-brand-500/15"
              >
                {editingQuizId ? 'Update and Save Quiz' : 'Finalize & Publish Quiz'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        // ==========================================
        // STANDARD DASHBOARD VIEW (QUIZZES LIST)
        // ==========================================
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
            <div>
              <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
                <span>Trainer Quizzes Console</span>
              </h1>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Assemble structured examinations, configure automated tutoring explanations, and check Student score submissions.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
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

              {selectedCourse && (
                <button 
                  onClick={handleOpenCreateQuiz}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Advanced Quiz</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Quiz list of course */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-1 space-y-4">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide border-b border-slate-100 pb-3">
                Published & Draft Quizzes
              </h3>
              
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {tests.map((t) => {
                  const isDraft = t.status === 'draft';
                  return (
                    <div 
                      key={t._id}
                      onClick={() => setSelectedTest(t)}
                      className={`w-full text-left p-3.5 rounded-xl border text-xs font-medium transition-all cursor-pointer relative block ${
                        selectedTest?._id === t._id 
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-950 shadow-sm' 
                          : 'border-slate-100 bg-slate-50 hover:bg-slate-100/80 text-slate-700'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <strong className="block text-sm font-bold leading-snug pr-4">{t.title}</strong>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase shrink-0 ${
                          isDraft ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isDraft ? 'Draft' : 'Live'}
                        </span>
                      </div>
                      
                      <div className="text-slate-400 font-semibold flex justify-between items-center mt-2.5 pt-2 border-t border-slate-200/40">
                        <span>{t.duration} mins | Qs: {t.questions?.length || 0}</span>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => handleOpenEditQuiz(t)} className="p-1 hover:bg-white rounded text-slate-500 hover:text-brand-600" title="Edit Quiz">
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDeleteQuiz(t._id)} className="p-1 hover:bg-white rounded text-slate-500 hover:text-rose-600" title="Delete Quiz">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {tests.length === 0 && (
                  <div className="p-8 text-center text-slate-400 font-medium">No quizzes published. Click "Create Advanced Quiz" to begin.</div>
                )}
              </div>
            </div>

            {/* Right Column: Students submissions ledger */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wide">
                  Trainee Attempts Ledger: {selectedTest?.title || 'No quiz selected'}
                </h3>
                {selectedTest && testResults.length > 0 && (
                  <button 
                    onClick={handleExportCSVReport}
                    className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-[10px] font-bold hover:bg-slate-850 flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> Export Ledger (CSV)
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100 text-xs font-medium max-h-[480px] overflow-y-auto">
                {testResults.map((res) => {
                  const passPercent = selectedTest?.passingMarks && selectedTest?.totalMarks 
                    ? Math.round((selectedTest.passingMarks / selectedTest.totalMarks) * 100) 
                    : 50;
                  const scorePercentage = res.percentage !== undefined 
                    ? res.percentage 
                    : Math.round((res.score / res.totalQuestions) * 100);
                  const isPass = res.result === 'Pass' || scorePercentage >= passPercent;

                  return (
                    <div key={res._id} className="py-4 flex justify-between items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 text-sm font-bold">{res.studentName}</strong>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                            isPass ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}>
                            {isPass ? 'Pass' : 'Fail'}
                          </span>
                        </div>
                        <p className="text-slate-400 mt-1">Submitted: {new Date(res.submittedAt).toLocaleString()}</p>
                        {res.trainerRemarks && (
                          <p className="text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md mt-1.5 inline-block text-[10px] font-semibold">
                            ✍️ Remarks: {res.trainerRemarks}
                          </p>
                        )}
                      </div>
                      
                      <div className="text-right flex items-center gap-3 shrink-0">
                        <div>
                          <span className="text-base font-bold font-display text-slate-900 block">{res.score} / {res.totalQuestions}</span>
                          <span className="text-[10px] text-slate-400 block">Accuracy: {scorePercentage}%</span>
                        </div>
                        <button 
                          onClick={() => setSelectedAttempt(res)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-500 cursor-pointer"
                          title="View Attempt Details & Remarks"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {testResults.length === 0 && (
                  <div className="py-12 text-center text-slate-400 font-medium">No student records found. Quiz submissions will instantly populate here once trainees complete assessments.</div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Attempt Details & Comments Drawer/Modal */}
      <AnimatePresence>
        {selectedAttempt && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-100 my-8 space-y-4"
              id="selected-attempt-modal"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 font-display">Trainee Quiz Attempt Sheet</h3>
                <button onClick={() => setSelectedAttempt(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Student Name</span>
                  <strong className="text-slate-800 text-sm mt-0.5 block">{selectedAttempt.studentName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Time Logged</span>
                  <strong className="text-slate-800 text-sm mt-0.5 block">{new Date(selectedAttempt.submittedAt).toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Accuracy Score</span>
                  <strong className="text-brand-600 text-lg font-display mt-0.5 block">{selectedAttempt.score} / {selectedAttempt.totalQuestions}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Outcome Status</span>
                  <strong className={`text-sm font-bold mt-0.5 block ${selectedAttempt.result === 'Pass' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {selectedAttempt.result || 'Completed'}
                  </strong>
                </div>
              </div>

              {/* Remarks/Comments Form */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-slate-600 text-xs font-bold">Trainer Evaluator Remarks</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    defaultValue={selectedAttempt.trainerRemarks || ''}
                    id={`trainer-remarks-${selectedAttempt._id}`}
                    placeholder="Enter grading feedback, counseling notes, or review suggestions..."
                    className="flex-1 text-xs border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500 bg-white" 
                  />
                  <button 
                    onClick={() => {
                      const input = document.getElementById(`trainer-remarks-${selectedAttempt._id}`) as HTMLInputElement;
                      if (input) handleSaveRemarks(selectedAttempt._id, input.value.trim());
                    }}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-white rounded-xl text-xs font-bold shadow cursor-pointer transition-all"
                  >
                    Save Remarks
                  </button>
                </div>
              </div>

              {/* Answers Audit logs */}
              {selectedTest && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Question Answers Log</h4>
                  <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1 text-xs">
                    {selectedTest.questions.map((q, qidx) => {
                      const studentAns = selectedAttempt.answers?.[qidx];
                      let isCorrect = false;

                      if (q.type === 'single') {
                        isCorrect = Number(studentAns) === Number(q.correctAnswer);
                      } else if (q.type === 'multiple') {
                        const correctList = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
                        const studentList = Array.isArray(studentAns) ? studentAns : [];
                        isCorrect = correctList.length === studentList.length && correctList.every(v => studentList.includes(v));
                      } else if (q.type === 'true_false') {
                        isCorrect = String(studentAns).toLowerCase() === String(q.correctAnswer).toLowerCase();
                      } else if (q.type === 'fill_in_the_blank') {
                        isCorrect = String(studentAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
                      }

                      return (
                        <div key={qidx} className={`p-3 rounded-xl border ${isCorrect ? 'bg-emerald-50/40 border-emerald-100' : 'bg-rose-50/40 border-rose-100'}`}>
                          <strong className="block text-[11px] text-slate-800">Q{qidx + 1}. {q.questionText}</strong>
                          <div className="grid grid-cols-2 gap-2 mt-2 font-semibold text-[10px] uppercase">
                            <div className="text-slate-500">
                              <span>Student Response: </span>
                              <span className={isCorrect ? 'text-emerald-700' : 'text-rose-700 font-extrabold'}>
                                {q.type === 'true_false' ? (studentAns ? 'True' : 'False') :
                                 q.type === 'fill_in_the_blank' ? String(studentAns || '-') :
                                 Array.isArray(studentAns) ? studentAns.map(idx => q.options[idx]).join(', ') :
                                 q.options[Number(studentAns)] || '-'}
                              </span>
                            </div>
                            <div className="text-slate-500">
                              <span>Correct Answer: </span>
                              <span className="text-emerald-700 font-extrabold">
                                {q.type === 'true_false' ? (q.correctAnswer ? 'True' : 'False') :
                                 q.type === 'fill_in_the_blank' ? String(q.correctAnswer) :
                                 Array.isArray(q.correctAnswer) ? q.correctAnswer.map(idx => q.options[idx]).join(', ') :
                                 q.options[Number(q.correctAnswer)]}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button onClick={() => setSelectedAttempt(null)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 text-xs cursor-pointer">
                  Close Review
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Delete Quiz Confirmation Modal */}
      <AnimatePresence>
        {deleteQuizId && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="delete-quiz-confirmation-modal"
            >
              <div className="flex items-center gap-3 text-rose-600">
                <div className="p-2 bg-rose-50 rounded-full">
                  <Trash2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Delete Quiz Assessment?</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Are you absolutely sure you want to delete this quiz? This action is irreversible and will permanently delete all associated trainee attempts, grades, and feedback.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button 
                  onClick={() => setDeleteQuizId(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    executeDeleteQuiz(deleteQuizId);
                    setDeleteQuizId(null);
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/15 cursor-pointer"
                >
                  Yes, Delete Quiz
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
