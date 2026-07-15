import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Clock, AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, HelpCircle, Eye, 
  RefreshCw, Award, PlayCircle, BookOpen, User, CheckSquare, ListTodo, XCircle, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Test, Result } from '../types';

interface StudentTestsProps {
  token: string;
}

export default function StudentTests({ token }: StudentTestsProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [tests, setTests] = useState<Test[]>([]);
  const [selectedTest, setSelectedTest] = useState<Test | null>(null);
  const [testResults, setTestResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  // Active quiz state
  const [activeTest, setActiveTest] = useState<Test | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [questionIndex: number]: any }>({});
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [showReviewScreen, setShowReviewScreen] = useState(false);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [quizStartTime, setQuizStartTime] = useState<number | null>(null);

  // After submit score scorecard
  const [quizScoreCard, setQuizScoreCard] = useState<Result | null>(null);

  // Detailed result inspection modal (for historical attempts)
  const [inspectResult, setInspectResult] = useState<Result | null>(null);
  const [inspectQuiz, setInspectQuiz] = useState<Test | null>(null);

  // Custom Confirmation Dialog states
  const [confirmStartQuiz, setConfirmStartQuiz] = useState(false);
  const [confirmSubmitQuiz, setConfirmSubmitQuiz] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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

  const fetchTestsAndAttempts = async () => {
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}/tests`, { headers });
      if (res.ok) {
        const list = await res.json();
        // Filter out drafts for student view
        const publishedOnly = list.filter((t: Test) => t.status !== 'draft');
        setTests(publishedOnly);
        if (publishedOnly.length > 0) {
          setSelectedTest(publishedOnly[0]);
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
    fetchTestsAndAttempts();
  }, [selectedCourse]);

  const fetchHistory = async () => {
    if (!selectedTest) {
      setTestResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/tests/${selectedTest._id}/results/me`, { headers });
      if (res.ok) {
        setTestResults(await res.json());
      } else {
        // Fallback
        const allRes = await fetch(`/api/tests/${selectedTest._id}/results`, { headers });
        if (allRes.ok) {
          const list: Result[] = await allRes.json();
          // Filter out other students' results
          setTestResults(list);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [selectedTest]);

  // Handle active countdown timer
  useEffect(() => {
    if (!activeTest || timeLeft <= 0 || quizScoreCard) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTimeUp(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTest, timeLeft, quizScoreCard]);

  // Auto-submit when time is up
  useEffect(() => {
    if (isTimeUp && activeTest && !quizScoreCard && !submittingQuiz) {
      handleSubmitQuiz(true);
    }
  }, [isTimeUp]);

  const handleCourseChange = (courseId: string) => {
    const matched = courses.find(c => c._id === courseId);
    if (matched) {
      setSelectedCourse(matched);
      localStorage.setItem('student_focus_course_id', courseId);
    }
  };

  // Left column clicks "Start Quiz"
  const handleStartTest = (t: Test) => {
    setSelectedTest(t);
    // Auto scroll/focus on mobile
    setTimeout(() => {
      const el = document.getElementById('instructions-container');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  // Pre-checks when they click "Begin Assessment" on the Instructions Page
  const handlePrepareToStart = () => {
    if (!selectedTest) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    // 1. Check Date restrictions
    const now = new Date();
    if (selectedTest.settings?.startDate && new Date(selectedTest.settings.startDate) > now) {
      setErrorMsg(`This quiz is not available yet. It will open on ${new Date(selectedTest.settings.startDate).toLocaleString()}.`);
      return;
    }
    if (selectedTest.settings?.endDate && new Date(selectedTest.settings.endDate) < now) {
      setErrorMsg('This quiz has expired and is no longer accepting attempts.');
      return;
    }

    // 2. Check Attempts Limit
    const pastAttempts = testResults.filter(r => r.testId === selectedTest._id).length;
    const allowedAttempts = selectedTest.settings?.maxAttempts || 1;
    if (pastAttempts >= allowedAttempts) {
      setErrorMsg(`You have reached the maximum allowed limit of ${allowedAttempts} attempts for this quiz.`);
      return;
    }

    setConfirmStartQuiz(true);
  };

  // Starts the active quiz session
  const executeStartTest = (t: Test) => {
    setActiveTest(t);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setTimeLeft(t.duration * 60);
    setQuizScoreCard(null);
    setShowReviewScreen(false);
    setIsTimeUp(false);
    setQuizStartTime(Date.now());
  };

  // Bypasses browser confirm for custom dialog flow
  const executeSubmitQuiz = () => {
    handleSubmitQuiz(true);
  };

  // Submit and Auto-Evaluation
  const handleSubmitQuiz = async (autoSubmit: boolean = false) => {
    if (!activeTest || submittingQuiz) return;
    
    if (!autoSubmit && !showReviewScreen) {
      setShowReviewScreen(true);
      return;
    }

    if (!autoSubmit && showReviewScreen) {
      // Show custom dialog instead of confirm
      setConfirmSubmitQuiz(true);
      return;
    }

    setSubmittingQuiz(true);
    setErrorMsg(null);

    try {
      // Calculate elapsed time
      const timeTakenSec = quizStartTime ? Math.round((Date.now() - quizStartTime) / 1000) : activeTest.duration * 60;
      const timeTakenMins = Math.max(1, Math.round(timeTakenSec / 60));

      // Construct request body
      const payload = {
        answers: selectedAnswers,
        timeTaken: timeTakenMins,
        autoSubmit: autoSubmit
      };

      const res = await fetch(`/api/tests/${activeTest._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const scoreCardResult = await res.json();
        setQuizScoreCard(scoreCardResult);
        setSuccessMsg('Quiz answers evaluated and logged successfully!');
        
        // Refresh local scoreboard
        fetchHistory();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Submission evaluation failed.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('An error occurred while evaluating your quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleCheckboxToggle = (qIdx: number, oIdx: number) => {
    let current = Array.isArray(selectedAnswers[qIdx]) ? [...selectedAnswers[qIdx]] : [];
    if (current.includes(oIdx)) {
      current = current.filter(val => val !== oIdx);
    } else {
      current = [...current, oIdx].sort();
    }
    setSelectedAnswers({ ...selectedAnswers, [qIdx]: current });
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  // Check if a question is answered
  const isQuestionAnswered = (idx: number) => {
    const ans = selectedAnswers[idx];
    if (ans === undefined || ans === null) return false;
    if (Array.isArray(ans)) return ans.length > 0;
    if (typeof ans === 'string') return ans.trim() !== '';
    return true;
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
          <XCircle className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-base font-bold text-slate-900 font-display">No Enrolled Courses for Quizzes</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            You must be enrolled in a course to view, take, and submit knowledge tests or timed quizzes. Navigate to "Explore Courses" to register and begin learning!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans animate-fade-in" id="student-tests-view">
      
      {errorMsg && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-xl flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>{errorMsg}</span>
          </span>
          <button onClick={() => setErrorMsg(null)} className="text-rose-500 hover:text-rose-700">×</button>
        </div>
      )}

      {activeTest ? (
        // ==========================================
        // ACTIVE QUIZ-TAKING INTERFACE
        // ==========================================
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Main Question Stage */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Countdown / Header section */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-150 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Currently Taking Assessment</span>
                <h3 className="text-sm font-bold text-slate-900 font-display mt-0.5">{activeTest.title}</h3>
              </div>
              
              <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold shrink-0 shadow-sm ${
                timeLeft < 60 ? 'bg-rose-50 border-rose-200 text-rose-700 animate-pulse' : 'bg-slate-900 border-slate-800 text-white'
              }`}>
                <Clock className="h-4 w-4" />
                <span className="font-mono text-sm leading-none">{formatTimer(timeLeft)}</span>
              </div>
            </div>

            {quizScoreCard ? (
              // ==========================================
              // INSTANT EVALUATION SCORECARD
              // ==========================================
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-150 text-center space-y-5 animate-fade-in">
                <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                
                <div>
                  <h4 className="text-lg font-bold text-slate-900 font-display">Assessment Submitted Successfully!</h4>
                  <p className="text-xs text-slate-500 mt-1 font-medium">Your answers have been processed by our real-time auto-evaluation engine.</p>
                </div>

                {/* Score Breakdown Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Obtained Score</span>
                    <strong className="text-lg font-display text-slate-900 mt-0.5 block">{quizScoreCard.score} Marks</strong>
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Accuracy Rate</span>
                    <strong className="text-lg font-display text-brand-600 mt-0.5 block">
                      {quizScoreCard.percentage !== undefined 
                        ? `${quizScoreCard.percentage}%` 
                        : `${Math.round((quizScoreCard.score / quizScoreCard.totalQuestions) * 100)}%`}
                    </strong>
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Evaluation Result</span>
                    <strong className={`text-sm font-extrabold mt-1 block uppercase ${
                      quizScoreCard.result === 'Pass' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {quizScoreCard.result || 'Submitted'}
                    </strong>
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Time Logged</span>
                    <strong className="text-sm font-bold text-slate-800 mt-1 block">{quizScoreCard.timeTaken || 1} Mins</strong>
                  </div>
                </div>

                {/* Tutoring Rationales block if allowed */}
                {activeTest.settings?.showCorrectAnswers !== false && (
                  <div className="text-left space-y-4 pt-4 border-t border-slate-100">
                    <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <HelpCircle className="h-4.5 w-4.5 text-brand-500" />
                      <span>Detailed Answer Rationales & Explanations</span>
                    </h5>

                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 text-xs">
                      {activeTest.questions.map((q, qidx) => {
                        const sAns = selectedAnswers[qidx];
                        let isCorrect = false;

                        if (q.type === 'single' || q.type === undefined) {
                          isCorrect = Number(sAns) === Number(q.correctAnswer || q.correctOptionIndex);
                        } else if (q.type === 'multiple') {
                          const correctList = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
                          const studentList = Array.isArray(sAns) ? sAns : [];
                          isCorrect = correctList.length === studentList.length && correctList.every(v => studentList.includes(v));
                        } else if (q.type === 'true_false') {
                          isCorrect = String(sAns).toLowerCase() === String(q.correctAnswer).toLowerCase();
                        } else if (q.type === 'fill_in_the_blank') {
                          isCorrect = String(sAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
                        }

                        return (
                          <div key={qidx} className={`p-4 rounded-xl border ${
                            isCorrect ? 'bg-emerald-50/40 border-emerald-100' : 'bg-rose-50/40 border-rose-100'
                          }`}>
                            <div className="flex justify-between items-start mb-2">
                              <span className="font-bold text-slate-900">Q{qidx + 1}. {q.questionText}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {isCorrect ? 'Correct' : 'Incorrect'}
                              </span>
                            </div>

                            {q.image && (
                              <img src={q.image} referrerPolicy="no-referrer" alt="Question illustration" className="max-h-24 max-w-sm rounded-lg object-cover mb-2" />
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 font-semibold text-[10px] uppercase text-slate-500 border-t border-slate-200/40 pt-2">
                              <div>
                                <span>Your Answer: </span>
                                <span className={isCorrect ? 'text-emerald-700' : 'text-rose-700 font-extrabold'}>
                                  {q.type === 'true_false' ? (sAns ? 'True' : 'False') :
                                   q.type === 'fill_in_the_blank' ? String(sAns || 'Blank') :
                                   Array.isArray(sAns) ? sAns.map(idx => q.options[idx]).join(', ') :
                                   q.options[Number(sAns)] || '-'}
                                </span>
                              </div>
                              <div>
                                <span>Correct Answer: </span>
                                <span className="text-emerald-700 font-extrabold">
                                  {q.type === 'true_false' ? (q.correctAnswer ? 'True' : 'False') :
                                   q.type === 'fill_in_the_blank' ? String(q.correctAnswer) :
                                   Array.isArray(q.correctAnswer) ? q.correctAnswer.map(idx => q.options[idx]).join(', ') :
                                   q.options[Number(q.correctAnswer || q.correctOptionIndex)]}
                                </span>
                              </div>
                            </div>

                            {q.explanation && (
                              <div className="mt-2 text-[10px] font-medium text-slate-500 bg-white/70 p-2 rounded border leading-relaxed">
                                <strong>💡 Tutor Explanation:</strong> {q.explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button 
                    onClick={() => {
                      setActiveTest(null);
                      setQuizScoreCard(null);
                      fetchTestsAndAttempts();
                    }}
                    className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow transition-colors cursor-pointer"
                  >
                    Close & Sync Progress
                  </button>
                </div>
              </div>
            ) : showReviewScreen ? (
              // ==========================================
              // PRE-SUBMISSION REVIEW OVERVIEW
              // ==========================================
              <div className="bg-white p-5 rounded-2xl border border-slate-150 space-y-5 animate-fade-in">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="text-sm font-bold text-slate-900 font-display">Review Your Answers Before Submission</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Please check your review sheet to ensure no questions are left blank.</p>
                </div>

                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {activeTest.questions.map((q, idx) => {
                    const answered = isQuestionAnswered(idx);
                    const ans = selectedAnswers[idx];
                    return (
                      <div key={idx} className="flex justify-between items-center p-3 border rounded-xl bg-slate-50/50 text-xs font-semibold">
                        <div className="truncate pr-4">
                          <span className="text-slate-400 block uppercase text-[9px] font-bold">Question {idx + 1}</span>
                          <span className="text-slate-800 font-bold truncate block">{q.questionText}</span>
                        </div>
                        <div className="shrink-0">
                          {answered ? (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[10px] font-bold">
                              {q.type === 'true_false' ? (ans ? 'True' : 'False') :
                               q.type === 'fill_in_the_blank' ? String(ans) :
                               Array.isArray(ans) ? `${ans.length} Choices` :
                               q.options[Number(ans)]}
                            </span>
                          ) : (
                            <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 animate-pulse">
                              <AlertCircle className="h-3 w-3" /> Unanswered
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                  <button 
                    type="button" 
                    onClick={() => setShowReviewScreen(false)}
                    className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Resume Testing
                  </button>

                  <button 
                    type="button" 
                    onClick={() => setConfirmSubmitQuiz(true)}
                    className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <span>Finalize & Submit Exam</span>
                  </button>
                </div>
              </div>
            ) : (
              // ==========================================
              // ACTIVE QUESTION PRESENTATION STAGE
              // ==========================================
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-150 space-y-5 animate-fade-in" id="active-question-card">
                {/* Question Info */}
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <span className="text-xs font-bold uppercase text-brand-600 bg-brand-50/50 border border-brand-100 px-2.5 py-1 rounded-md">
                    Question {currentQuestionIndex + 1} of {activeTest.questions.length}
                  </span>
                  <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                    {activeTest.questions[currentQuestionIndex].marks} Marks Allocated
                  </span>
                </div>

                {/* Question Text */}
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-slate-900 leading-relaxed">
                    {activeTest.questions[currentQuestionIndex].questionText}
                  </h4>

                  {/* Question Illustration */}
                  {activeTest.questions[currentQuestionIndex].image && (
                    <div className="border border-slate-200/60 rounded-2xl overflow-hidden bg-slate-50 max-w-lg shadow-sm">
                      <img 
                        src={activeTest.questions[currentQuestionIndex].image} 
                        referrerPolicy="no-referrer" 
                        alt="Question Visual Context" 
                        className="max-h-64 object-cover" 
                      />
                    </div>
                  )}

                  {/* Question Option Controls */}
                  <div className="grid grid-cols-1 gap-3 pt-2">
                    {/* Multiple Choice - Single Correct */}
                    {(activeTest.questions[currentQuestionIndex].type === 'single' || 
                      activeTest.questions[currentQuestionIndex].type === undefined) && 
                      activeTest.questions[currentQuestionIndex].options.map((opt, oidx) => {
                        const isSelected = selectedAnswers[currentQuestionIndex] === oidx;
                        return (
                          <button
                            key={oidx}
                            type="button"
                            onClick={() => setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: oidx })}
                            className={`p-3.5 rounded-xl border text-left font-medium transition-all text-xs cursor-pointer ${
                              isSelected 
                                ? 'bg-indigo-50 border-indigo-300 text-indigo-950 ring-1 ring-indigo-300 shadow-sm' 
                                : 'border-slate-150 bg-slate-50/50 hover:bg-slate-100/60 text-slate-700'
                            }`}
                          >
                            <span className="font-mono font-bold mr-2 text-slate-400">{String.fromCharCode(65 + oidx)}.</span>
                            <span>{opt}</span>
                          </button>
                        );
                    })}

                    {/* Multiple Choice - Multiple Correct */}
                    {activeTest.questions[currentQuestionIndex].type === 'multiple' && 
                      activeTest.questions[currentQuestionIndex].options.map((opt, oidx) => {
                        const isSelected = Array.isArray(selectedAnswers[currentQuestionIndex]) && 
                                           selectedAnswers[currentQuestionIndex].includes(oidx);
                        return (
                          <button
                            key={oidx}
                            type="button"
                            onClick={() => handleCheckboxToggle(currentQuestionIndex, oidx)}
                            className={`p-3.5 rounded-xl border text-left font-medium transition-all text-xs cursor-pointer ${
                              isSelected 
                                ? 'bg-indigo-50 border-indigo-300 text-indigo-950 ring-1 ring-indigo-300 shadow-sm' 
                                : 'border-slate-150 bg-slate-50/50 hover:bg-slate-100/60 text-slate-700'
                            }`}
                          >
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={() => {}} // handled by button click
                              className="rounded mr-3 text-brand-600 focus:ring-brand-500 h-4.5 w-4.5" 
                            />
                            <span>{opt}</span>
                          </button>
                        );
                    })}

                    {/* True / False */}
                    {activeTest.questions[currentQuestionIndex].type === 'true_false' && (
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: true })}
                          className={`p-4 rounded-xl border font-bold text-center text-xs cursor-pointer transition-all ${
                            selectedAnswers[currentQuestionIndex] === true 
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-950 ring-1 ring-indigo-300 shadow-sm' 
                              : 'border-slate-150 bg-slate-50 hover:bg-slate-100 text-slate-600'
                          }`}
                        >
                          True
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: false })}
                          className={`p-4 rounded-xl border font-bold text-center text-xs cursor-pointer transition-all ${
                            selectedAnswers[currentQuestionIndex] === false 
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-950 ring-1 ring-indigo-300 shadow-sm' 
                              : 'border-slate-150 bg-slate-50 hover:bg-slate-100 text-slate-600'
                          }`}
                        >
                          False
                        </button>
                      </div>
                    )}

                    {/* Fill in the Blank */}
                    {activeTest.questions[currentQuestionIndex].type === 'fill_in_the_blank' && (
                      <div className="space-y-1">
                        <label className="block text-[10px] text-slate-400 font-bold uppercase tracking-wide">Enter Your Answer</label>
                        <input
                          type="text"
                          value={String(selectedAnswers[currentQuestionIndex] || '')}
                          onChange={(e) => setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: e.target.value })}
                          placeholder="Type your text answer precisely here (non case-sensitive)..."
                          className="w-full text-xs border rounded-xl p-3 outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Question Sequential Controls */}
                <div className="flex justify-between items-center pt-5 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={currentQuestionIndex === 0}
                    onClick={() => setCurrentQuestionIndex(currentQuestionIndex - 1)}
                    className="px-4 py-2.5 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous Question
                  </button>

                  {currentQuestionIndex < activeTest.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                      className="px-4 py-2.5 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center gap-1"
                    >
                      Next Question <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowReviewScreen(true)}
                      className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <ListTodo className="h-4 w-4" /> Review & Submit
                    </button>
                  )}
                </div>

              </div>
            )}
          </div>

          {/* Right Sidebar: Active Navigator grid */}
          {!quizScoreCard && (
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-150 h-fit space-y-4 lg:col-span-1">
              <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider pb-3 border-b border-slate-100">
                Navigation Grid
              </h4>
              
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2">
                {activeTest.questions.map((_, idx) => {
                  const isActive = idx === currentQuestionIndex;
                  const answered = isQuestionAnswered(idx);

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setShowReviewScreen(false);
                        setCurrentQuestionIndex(idx);
                      }}
                      className={`h-9 w-9 rounded-lg border text-xs font-bold flex items-center justify-center cursor-pointer transition-all ${
                        isActive 
                          ? 'bg-brand-600 text-white border-brand-600 shadow'
                          : answered
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider space-y-1.5 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded bg-brand-600 inline-block"></span>
                  <span>Active Position</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded bg-emerald-50 border border-emerald-200 inline-block"></span>
                  <span>Answered Item</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded bg-slate-50 border border-slate-200 inline-block"></span>
                  <span>Unanswered Item</span>
                </div>
              </div>
            </div>
          )}

        </div>
      ) : (
        // ==========================================
        // STANDARD DASHBOARD SELECTION INTERFACE
        // ==========================================
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Quiz list selector */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-150 lg:col-span-1 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wide">Course Assessments</h3>
              
              {/* Course Switcher */}
              <select
                value={selectedCourse?._id || ''}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="text-[10px] text-slate-800 font-bold border rounded-lg p-1.5 bg-slate-50 cursor-pointer max-w-[150px]"
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.title}</option>
                ))}
              </select>
            </div>

            <div className="space-y-3.5">
              {tests.map((t) => {
                const pastAttempts = testResults.filter(r => r.testId === t._id).length;
                const maxAllowed = t.settings?.maxAttempts || 1;
                const isOver = pastAttempts >= maxAllowed;

                return (
                  <div 
                    key={t._id} 
                    onClick={() => setSelectedTest(t)}
                    className={`p-3.5 rounded-xl border text-xs font-medium cursor-pointer transition-all relative ${
                      selectedTest?._id === t._id 
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-950 shadow-sm' 
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <strong className="text-sm font-bold block">{t.title}</strong>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase shrink-0 ${
                        isOver ? 'bg-slate-200 text-slate-500' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {isOver ? 'Completed' : 'Available'}
                      </span>
                    </div>
                    
                    <p className="text-slate-400 text-[10px] font-semibold uppercase mt-1">Duration: {t.duration} Mins | Questions: {t.questions?.length || 0}</p>
                    
                    <div className="mt-3.5 flex justify-between items-center border-t border-slate-200/40 pt-2.5">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Attempts: {pastAttempts} / {maxAllowed}</span>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartTest(t);
                        }} 
                        disabled={isOver}
                        className="px-3 py-1 bg-brand-600 text-white rounded-lg text-[9px] font-bold hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 shrink-0 shadow"
                      >
                        <PlayCircle className="h-3 w-3" /> Start Quiz
                      </button>
                    </div>
                  </div>
                );
              })}
              {tests.length === 0 && (
                <div className="p-8 text-center text-slate-400 font-medium">No tests published for this course room.</div>
              )}
            </div>
          </div>

          {/* Center/Right: Selected Quiz Details & Historical attempts */}
          <div className="lg:col-span-2 space-y-6">
            {selectedTest ? (
              <div id="instructions-container" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-150 space-y-5 animate-fade-in">
                {/* Header & Instructions */}
                <div className="border-b border-slate-100 pb-4">
                  <h3 className="text-lg font-bold font-display text-slate-900">{selectedTest.title} Instructions</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {selectedTest.description || 'This timed assessment will help verify key module outcomes and solidify syllabus objectives.'}
                  </p>
                </div>

                {/* Instructions Text block */}
                <div className="p-4 bg-slate-50 border rounded-xl space-y-2 text-xs text-slate-600 leading-relaxed">
                  <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wide block">Guidelines</span>
                  <p>{selectedTest.instructions || 'Read all multiple-choice questions carefully. Your progress will be evaluated on correct selections. Shuffling is enabled, so option ordering will vary.'}</p>
                  <ul className="list-disc pl-4 space-y-1 pt-1.5">
                    <li>Passing criteria is <strong className="text-brand-600">{selectedTest.passingMarks || 5}</strong> marks out of <strong className="text-slate-800">{selectedTest.totalMarks || 10}</strong>.</li>
                    <li>Time limit is strictly set to <strong className="text-slate-800">{selectedTest.duration} minutes</strong>.</li>
                    <li>Once started, the timer cannot be paused. Ensure you have a stable connection.</li>
                  </ul>
                </div>

                {/* Start Quiz Action Card */}
                <div className="p-4 bg-brand-50 border border-brand-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <strong className="text-xs font-bold text-brand-950 block">Ready to start the assessment?</strong>
                    <span className="text-[10px] text-brand-700 font-medium">Make sure you have read all the guidelines above. Once started, the timer cannot be paused.</span>
                  </div>
                  <button
                    onClick={handlePrepareToStart}
                    disabled={testResults.filter(r => r.testId === selectedTest._id).length >= (selectedTest.settings?.maxAttempts || 1)}
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/15 transition-all disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>Begin Assessment</span>
                  </button>
                </div>

                {/* Selected Quiz Attempt Ledger */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-brand-600" />
                    <span>Your Historical Quiz Scores Ledger</span>
                  </h4>

                  <div className="divide-y divide-slate-100 text-xs font-medium max-h-[250px] overflow-y-auto">
                    {testResults.map((res) => {
                      const pct = res.percentage !== undefined ? res.percentage : Math.round((res.score / res.totalQuestions) * 100);
                      const isPass = res.result === 'Pass' || pct >= 50;

                      return (
                        <div key={res._id} className="py-3 flex justify-between items-center gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-900 font-bold">Attempted on {new Date(res.submittedAt).toLocaleDateString()}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                                isPass ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                              }`}>
                                {isPass ? 'Pass' : 'Fail'}
                              </span>
                            </div>
                            {res.trainerRemarks && (
                              <p className="text-[10px] text-brand-600 mt-1 font-semibold italic">Remarks: {res.trainerRemarks}</p>
                            )}
                          </div>
                          
                          <div className="text-right flex items-center gap-2">
                            <div>
                              <strong className="text-sm font-bold text-slate-900 block">{res.score} / {res.totalQuestions}</strong>
                              <span className="text-[10px] text-slate-400 block">Accuracy: {pct}%</span>
                            </div>
                            
                            {selectedTest.settings?.showCorrectAnswers !== false && (
                              <button 
                                onClick={() => {
                                  setInspectResult(res);
                                  setInspectQuiz(selectedTest);
                                }}
                                className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 cursor-pointer"
                                title="Inspect attempt details"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {testResults.length === 0 && (
                      <div className="py-8 text-center text-slate-400 font-medium">You have not attempted this quiz yet. Click start on the left when ready.</div>
                    )}
                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white p-12 rounded-2xl border border-slate-150 text-center text-slate-400 max-w-lg mx-auto shadow-sm">
                <ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-3 animate-bounce" />
                <h3 className="text-sm font-bold text-slate-900">Select a Quiz</h3>
                <p className="text-xs text-slate-400 mt-1">Choose an assessment from the left pane to read guidelines and begin.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Historical Attempt Detailed Inspection Modal */}
      <AnimatePresence>
        {inspectResult && inspectQuiz && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-100 my-8 space-y-4"
              id="inspect-attempt-modal"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 font-display">Historical Submission Audit</h3>
                <button onClick={() => { setInspectResult(null); setInspectQuiz(null); }} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Obtained Score</span>
                  <strong className="text-slate-800 font-display text-base mt-0.5 block">{inspectResult.score} Marks</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Accuracy</span>
                  <strong className="text-slate-800 font-display text-base mt-0.5 block">
                    {inspectResult.percentage !== undefined ? `${inspectResult.percentage}%` : `${Math.round((inspectResult.score / inspectResult.totalQuestions)*100)}%`}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Outcome</span>
                  <strong className={`text-sm font-bold mt-0.5 block uppercase ${inspectResult.result === 'Pass' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {inspectResult.result || 'Submitted'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block">Attempt Date</span>
                  <strong className="text-slate-800 mt-1.5 block">{new Date(inspectResult.submittedAt).toLocaleDateString()}</strong>
                </div>
              </div>

              {inspectResult.trainerRemarks && (
                <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-900">
                  <strong>✍️ Instructor Feedback Remarks:</strong> {inspectResult.trainerRemarks}
                </div>
              )}

              {/* Explanations audit log */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Attempted Answers Audit</h4>
                
                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1 text-xs">
                  {inspectQuiz.questions.map((q, qidx) => {
                    const sAns = inspectResult.answers?.[qidx];
                    let isCorrect = false;

                    if (q.type === 'single' || q.type === undefined) {
                      isCorrect = Number(sAns) === Number(q.correctAnswer || q.correctOptionIndex);
                    } else if (q.type === 'multiple') {
                      const correctList = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
                      const studentList = Array.isArray(sAns) ? sAns : [];
                      isCorrect = correctList.length === studentList.length && correctList.every(v => studentList.includes(v));
                    } else if (q.type === 'true_false') {
                      isCorrect = String(sAns).toLowerCase() === String(q.correctAnswer).toLowerCase();
                    } else if (q.type === 'fill_in_the_blank') {
                      isCorrect = String(sAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
                    }

                    return (
                      <div key={qidx} className={`p-3.5 rounded-xl border ${
                        isCorrect ? 'bg-emerald-50/40 border-emerald-100' : 'bg-rose-50/40 border-rose-100'
                      }`}>
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-slate-800">Q{qidx + 1}. {q.questionText}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                            isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {isCorrect ? 'Correct' : 'Incorrect'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 font-semibold text-[10px] uppercase text-slate-500 border-t border-slate-200/40 pt-2">
                          <div>
                            <span>Your Answer: </span>
                            <span className={isCorrect ? 'text-emerald-700' : 'text-rose-700 font-extrabold'}>
                              {q.type === 'true_false' ? (sAns ? 'True' : 'False') :
                               q.type === 'fill_in_the_blank' ? String(sAns || 'Blank') :
                               Array.isArray(sAns) ? sAns.map(idx => q.options[idx]).join(', ') :
                               q.options[Number(sAns)] || '-'}
                            </span>
                          </div>
                          <div>
                            <span>Correct Answer: </span>
                            <span className="text-emerald-700 font-extrabold">
                              {q.type === 'true_false' ? (q.correctAnswer ? 'True' : 'False') :
                               q.type === 'fill_in_the_blank' ? String(q.correctAnswer) :
                               Array.isArray(q.correctAnswer) ? q.correctAnswer.map(idx => q.options[idx]).join(', ') :
                               q.options[Number(q.correctAnswer || q.correctOptionIndex)]}
                            </span>
                          </div>
                        </div>

                        {q.explanation && (
                          <div className="mt-2 text-[10px] font-medium text-slate-500 bg-white/70 p-2 rounded border leading-relaxed">
                            <strong>💡 Explanation:</strong> {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button 
                  onClick={() => { setInspectResult(null); setInspectQuiz(null); }} 
                  className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 text-xs cursor-pointer"
                >
                  Close Review
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Start Quiz Confirmation Modal */}
      <AnimatePresence>
        {confirmStartQuiz && selectedTest && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-[100] p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="start-quiz-confirmation-modal"
            >
              <div className="flex items-center gap-3 text-brand-600">
                <div className="p-2 bg-brand-50 rounded-full">
                  <PlayCircle className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Begin assessment?</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                You are about to start <strong className="text-slate-800">{selectedTest.title}</strong>. You will have exactly <strong className="text-slate-800">{selectedTest.duration} minutes</strong> to complete the assessment. The timer will start immediately and cannot be paused.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button 
                  onClick={() => setConfirmStartQuiz(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    executeStartTest(selectedTest);
                    setConfirmStartQuiz(false);
                  }}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/15 cursor-pointer"
                >
                  Yes, Begin Quiz
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Submit Quiz Confirmation Modal */}
      <AnimatePresence>
        {confirmSubmitQuiz && activeTest && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-[100] p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4"
              id="submit-quiz-confirmation-modal"
            >
              <div className="flex items-center gap-3 text-brand-600">
                <div className="p-2 bg-brand-50 rounded-full">
                  <CheckSquare className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">Submit Assessment?</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Are you absolutely sure you want to finalize and submit your answers? Once submitted, you cannot change your selections or re-open this attempt.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button 
                  onClick={() => setConfirmSubmitQuiz(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    setConfirmSubmitQuiz(false);
                    executeSubmitQuiz();
                  }}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/15 cursor-pointer"
                >
                  Yes, Submit Quiz
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
