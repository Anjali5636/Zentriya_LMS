import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit, Trash2, X, BookOpen, Clock, Award, PlayCircle, FileText, CheckCircle2, ChevronRight, User, PlusCircle, Paperclip, CheckSquare, Award as CertificateIcon, Check, Users, ListCollapse, ListPlus, Shield, Sparkles, HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, CourseModule, Video, Material, Assignment, Test } from '../types';

interface ManageCoursesProps {
  token: string;
}

export default function ManageCourses({ token }: ManageCoursesProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Course modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  // Curriculum curation workspace modal
  const [showCuratorModal, setShowCuratorModal] = useState(false);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [materials, setMaterialList] = useState<Material[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Test[]>([]);
  const [curatorLoading, setCuratorLoading] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState<string>('all');

  // Sub-forms & Edit states
  const [activeTab, setActiveTab] = useState<'modules' | 'videos' | 'materials' | 'assignments' | 'quizzes'>('modules');
  const [editingItem, setEditingItem] = useState<{ type: string; id: string; data: any } | null>(null);

  // Forms state
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    category: 'Full Stack Development',
    duration: '8 Weeks',
    difficulty: 'Intermediate' as any,
    status: 'Active' as any,
    thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60',
    trainerId: '',
    trainerIds: [] as string[],
    enrolledStudents: [] as string[]
  });

  const [moduleForm, setModuleForm] = useState({ title: '', order: '1' });
  const [videoForm, setVideoForm] = useState({ title: '', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', duration: '12:30', order: '1', moduleId: '', isPreview: false });
  const [materialForm, setMaterialForm] = useState({ title: '', fileType: 'pdf' as any, fileUrl: 'https://arxiv.org/pdf/quant-ph/0410100.pdf', description: '', moduleId: '' });
  const [assignmentForm, setAssignmentForm] = useState({ title: '', description: '', dueDate: '', maxPoints: '100', moduleId: '' });
  const [quizForm, setQuizForm] = useState({
    title: '',
    duration: '15',
    moduleId: '',
    questions: [
      { questionText: '', options: ['', ''], correctOptionIndex: 0 }
    ]
  });

  const headers = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [coursesRes, usersRes] = await Promise.all([
        fetch('/api/courses', { headers }),
        fetch('/api/users', { headers })
      ]);

      if (coursesRes.ok) {
        setCourses(await coursesRes.json());
      }
      if (usersRes.ok) {
        const allUsers = await usersRes.json();
        setTrainers(allUsers.filter((u: any) => u.role === 'trainer'));
        setStudents(allUsers.filter((u: any) => u.role === 'student'));
      }
    } catch (err) {
      console.error('Error fetching dashboard courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Load unified curation contents
  const loadCurriculum = async (course: Course) => {
    setSelectedCourse(course);
    setCuratorLoading(true);
    setShowCuratorModal(true);
    setActiveModuleId('all');
    setActiveTab('modules');
    setEditingItem(null);
    try {
      const [modsRes, vidsRes, matsRes, assRes, qzRes] = await Promise.all([
        fetch(`/api/courses/${course._id}/modules`, { headers }),
        fetch(`/api/courses/${course._id}/videos`, { headers }),
        fetch(`/api/courses/${course._id}/materials`, { headers }),
        fetch(`/api/courses/${course._id}/assignments`, { headers }),
        fetch(`/api/courses/${course._id}/tests`, { headers })
      ]);

      if (modsRes.ok) setModules(await modsRes.json());
      if (vidsRes.ok) setVideos(await vidsRes.json());
      if (matsRes.ok) setMaterialList(await matsRes.json());
      if (assRes.ok) setAssignments(await assRes.json());
      if (qzRes.ok) setQuizzes(await qzRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setCuratorLoading(false);
    }
  };

  const refreshCurriculum = async () => {
    if (!selectedCourse) return;
    try {
      const [modsRes, vidsRes, matsRes, assRes, qzRes] = await Promise.all([
        fetch(`/api/courses/${selectedCourse._id}/modules`, { headers }),
        fetch(`/api/courses/${selectedCourse._id}/videos`, { headers }),
        fetch(`/api/courses/${selectedCourse._id}/materials`, { headers }),
        fetch(`/api/courses/${selectedCourse._id}/assignments`, { headers }),
        fetch(`/api/courses/${selectedCourse._id}/tests`, { headers })
      ]);

      if (modsRes.ok) setModules(await modsRes.json());
      if (vidsRes.ok) setVideos(await vidsRes.json());
      if (matsRes.ok) setMaterialList(await matsRes.json());
      if (assRes.ok) setAssignments(await assRes.json());
      if (qzRes.ok) setQuizzes(await qzRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  // Reset core Course Form
  const resetCourseForm = () => {
    setCourseForm({
      title: '',
      description: '',
      category: 'Full Stack Development',
      duration: '8 Weeks',
      difficulty: 'Intermediate',
      status: 'Active',
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60',
      trainerId: trainers[0]?.id || '',
      trainerIds: trainers[0] ? [trainers[0].id] : [],
      enrolledStudents: []
    });
    setSelectedCourse(null);
  };

  // Create Course
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(courseForm)
      });
      if (res.ok) {
        setShowAddModal(false);
        resetCourseForm();
        fetchData();
      } else {
        alert('Could not launch curriculum course track.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Edit Course
  const handleEditCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const res = await fetch(`/api/courses/${selectedCourse._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(courseForm)
      });
      if (res.ok) {
        setShowEditModal(false);
        resetCourseForm();
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Course
  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm('Are you sure you want to delete this course and all associated lectures, materials, assignments and student results?')) return;
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openEditCourse = (course: Course) => {
    setSelectedCourse(course);
    setCourseForm({
      title: course.title,
      description: course.description,
      category: course.category,
      duration: course.duration,
      difficulty: course.difficulty,
      status: (course.status as any) || 'Active',
      thumbnail: course.thumbnail,
      trainerId: course.trainerId || '',
      trainerIds: course.trainerIds || (course.trainerId ? [course.trainerId] : []),
      enrolledStudents: course.enrolledStudents || []
    });
    setShowEditModal(true);
  };

  // Toggle checklist multi-select items
  const toggleTrainerSelection = (tId: string) => {
    const isSelected = courseForm.trainerIds.includes(tId);
    let nextTrainers = [...courseForm.trainerIds];
    if (isSelected) {
      nextTrainers = nextTrainers.filter(id => id !== tId);
    } else {
      nextTrainers.push(tId);
    }
    setCourseForm(prev => ({
      ...prev,
      trainerIds: nextTrainers,
      trainerId: nextTrainers[0] || '' // lead fallback
    }));
  };

  const toggleStudentSelection = (sId: string) => {
    const isSelected = courseForm.enrolledStudents.includes(sId);
    let nextStudents = [...courseForm.enrolledStudents];
    if (isSelected) {
      nextStudents = nextStudents.filter(id => id !== sId);
    } else {
      nextStudents.push(sId);
    }
    setCourseForm(prev => ({
      ...prev,
      enrolledStudents: nextStudents
    }));
  };

  // MODULE CRUD
  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const isEditing = editingItem?.type === 'module';
      const url = isEditing ? `/api/modules/${editingItem.id}` : `/api/courses/${selectedCourse._id}/modules`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          title: moduleForm.title,
          order: Number(moduleForm.order)
        })
      });

      if (res.ok) {
        setModuleForm({ title: '', order: String(modules.length + 2) });
        setEditingItem(null);
        refreshCurriculum();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteModule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this module? Items inside will become uncategorized.')) return;
    try {
      const res = await fetch(`/api/modules/${id}`, { method: 'DELETE', headers });
      if (res.ok) {
        refreshCurriculum();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // VIDEO CRUD
  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const isEditing = editingItem?.type === 'video';
      const url = isEditing ? `/api/videos/${editingItem.id}` : `/api/courses/${selectedCourse._id}/videos`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          title: videoForm.title,
          url: videoForm.url,
          duration: videoForm.duration,
          order: Number(videoForm.order),
          moduleId: videoForm.moduleId || undefined,
          isPreview: videoForm.isPreview
        })
      });

      if (res.ok) {
        setVideoForm({ title: '', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', duration: '12:30', order: String(videos.length + 2), moduleId: activeModuleId !== 'all' ? activeModuleId : '', isPreview: false });
        setEditingItem(null);
        refreshCurriculum();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteVideo = async (id: string) => {
    if (!confirm('Are you sure you want to remove this lecture video?')) return;
    try {
      const res = await fetch(`/api/videos/${id}`, { method: 'DELETE', headers });
      if (res.ok) {
        refreshCurriculum();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // STUDY MATERIALS CRUD
  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const isEditing = editingItem?.type === 'material';
      const url = isEditing ? `/api/materials/${editingItem.id}` : `/api/courses/${selectedCourse._id}/materials`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          title: materialForm.title,
          fileType: materialForm.fileType,
          fileUrl: materialForm.fileUrl,
          description: materialForm.description,
          moduleId: materialForm.moduleId || undefined
        })
      });

      if (res.ok) {
        setMaterialForm({ title: '', fileType: 'pdf', fileUrl: 'https://arxiv.org/pdf/quant-ph/0410100.pdf', description: '', moduleId: activeModuleId !== 'all' ? activeModuleId : '' });
        setEditingItem(null);
        refreshCurriculum();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (!confirm('Are you sure you want to delete this study material?')) return;
    try {
      const res = await fetch(`/api/materials/${id}`, { method: 'DELETE', headers });
      if (res.ok) {
        refreshCurriculum();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ASSIGNMENTS CRUD
  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const isEditing = editingItem?.type === 'assignment';
      const url = isEditing ? `/api/assignments/${editingItem.id}` : `/api/courses/${selectedCourse._id}/assignments`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          title: assignmentForm.title,
          description: assignmentForm.description,
          dueDate: assignmentForm.dueDate,
          maxPoints: Number(assignmentForm.maxPoints),
          moduleId: assignmentForm.moduleId || undefined
        })
      });

      if (res.ok) {
        setAssignmentForm({ title: '', description: '', dueDate: '', maxPoints: '100', moduleId: activeModuleId !== 'all' ? activeModuleId : '' });
        setEditingItem(null);
        refreshCurriculum();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!confirm('Are you sure you want to remove this assignment task?')) return;
    try {
      const res = await fetch(`/api/assignments/${id}`, { method: 'DELETE', headers });
      if (res.ok) {
        refreshCurriculum();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // QUIZ / TESTS CRUD
  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const isEditing = editingItem?.type === 'quiz';
      const url = isEditing ? `/api/tests/${editingItem.id}` : `/api/courses/${selectedCourse._id}/tests`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          title: quizForm.title,
          duration: Number(quizForm.duration),
          questions: quizForm.questions,
          moduleId: quizForm.moduleId || undefined
        })
      });

      if (res.ok) {
        setQuizForm({
          title: '',
          duration: '15',
          moduleId: activeModuleId !== 'all' ? activeModuleId : '',
          questions: [{ questionText: '', options: ['', ''], correctOptionIndex: 0 }]
        });
        setEditingItem(null);
        refreshCurriculum();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    if (!confirm('Are you sure you want to remove this auto-evaluated quiz assessment?')) return;
    try {
      const res = await fetch(`/api/tests/${id}`, { method: 'DELETE', headers });
      if (res.ok) {
        refreshCurriculum();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Quiz dynamic question list state managers
  const handleQuizQuestionChange = (index: number, val: string) => {
    const qs = [...quizForm.questions];
    qs[index].questionText = val;
    setQuizForm({ ...quizForm, questions: qs });
  };

  const handleQuizOptionChange = (qIndex: number, oIndex: number, val: string) => {
    const qs = [...quizForm.questions];
    qs[qIndex].options[oIndex] = val;
    setQuizForm({ ...quizForm, questions: qs });
  };

  const addQuizOption = (qIndex: number) => {
    const qs = [...quizForm.questions];
    qs[qIndex].options.push('');
    setQuizForm({ ...quizForm, questions: qs });
  };

  const removeQuizOption = (qIndex: number, oIndex: number) => {
    const qs = [...quizForm.questions];
    if (qs[qIndex].options.length > 2) {
      qs[qIndex].options.splice(oIndex, 1);
      setQuizForm({ ...quizForm, questions: qs });
    }
  };

  const addQuizQuestion = () => {
    setQuizForm({
      ...quizForm,
      questions: [
        ...quizForm.questions,
        { questionText: '', options: ['', ''], correctOptionIndex: 0 }
      ]
    });
  };

  const removeQuizQuestion = (index: number) => {
    const qs = [...quizForm.questions];
    if (qs.length > 1) {
      qs.splice(index, 1);
      setQuizForm({ ...quizForm, questions: qs });
    }
  };

  const selectQuizCorrectOption = (qIndex: number, oIndex: number) => {
    const qs = [...quizForm.questions];
    qs[qIndex].correctOptionIndex = oIndex;
    setQuizForm({ ...quizForm, questions: qs });
  };

  // Open Edit sub-form workspace helpers
  const startEditItem = (type: string, item: any) => {
    setEditingItem({ type, id: item._id, data: item });
    if (type === 'module') {
      setModuleForm({ title: item.title, order: String(item.order) });
    } else if (type === 'video') {
      setVideoForm({
        title: item.title,
        url: item.url,
        duration: item.duration,
        order: String(item.order),
        moduleId: item.moduleId || '',
        isPreview: !!item.isPreview
      });
    } else if (type === 'material') {
      setMaterialForm({
        title: item.title,
        fileType: item.fileType,
        fileUrl: item.fileUrl,
        description: item.description || '',
        moduleId: item.moduleId || ''
      });
    } else if (type === 'assignment') {
      setAssignmentForm({
        title: item.title,
        description: item.description,
        dueDate: item.dueDate ? item.dueDate.split('T')[0] : '',
        maxPoints: String(item.maxPoints),
        moduleId: item.moduleId || ''
      });
    } else if (type === 'quiz') {
      setQuizForm({
        title: item.title,
        duration: String(item.duration),
        moduleId: item.moduleId || '',
        questions: item.questions && item.questions.length > 0 ? item.questions : [{ questionText: '', options: ['', ''], correctOptionIndex: 0 }]
      });
    }
  };

  const cancelEditItem = () => {
    setEditingItem(null);
    setModuleForm({ title: '', order: String(modules.length + 1) });
    setVideoForm({ title: '', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', duration: '12:30', order: String(videos.length + 1), moduleId: activeModuleId !== 'all' ? activeModuleId : '', isPreview: false });
    setMaterialForm({ title: '', fileType: 'pdf', fileUrl: 'https://arxiv.org/pdf/quant-ph/0410100.pdf', description: '', moduleId: activeModuleId !== 'all' ? activeModuleId : '' });
    setAssignmentForm({ title: '', description: '', dueDate: '', maxPoints: '100', moduleId: activeModuleId !== 'all' ? activeModuleId : '' });
    setQuizForm({
      title: '',
      duration: '15',
      moduleId: activeModuleId !== 'all' ? activeModuleId : '',
      questions: [{ questionText: '', options: ['', ''], correctOptionIndex: 0 }]
    });
  };

  const filteredCourses = courses.filter(c => 
    c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Manage Academic Courses</span>
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-emerald-100">
              {courses.length} courses
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Plan study tracks, curate syllabus content logs, designate lead trainers, and organize curriculum paths.
          </p>
        </div>
        <button
          onClick={() => { resetCourseForm(); setShowAddModal(true); }}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-brand-600 text-white rounded-xl shadow-md hover:bg-brand-700 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Course</span>
        </button>
      </div>

      {/* Search filtering */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6">
        <div className="relative rounded-xl max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="Search courses by category, title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Courses Cards Layout */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((c) => (
            <div key={c._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="relative h-40 bg-slate-100 overflow-hidden shrink-0">
                  <img src={c.thumbnail} alt={c.title} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  <span className={`absolute top-3 right-3 text-[9px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full ${
                    c.status === 'Completed' ? 'bg-indigo-600 text-white' : c.status === 'Active' ? 'bg-emerald-500 text-white' : 'bg-slate-500 text-white'
                  }`}>
                    {c.status}
                  </span>
                </div>

                <div className="p-5">
                  <span className="text-[10px] text-brand-600 font-bold uppercase tracking-wider">{c.category}</span>
                  <h3 className="font-bold text-slate-900 text-sm mt-1 leading-snug line-clamp-2">{c.title}</h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">{c.description}</p>

                  <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] font-medium text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-slate-400" /> {c.duration}</span>
                    <span className="flex items-center gap-1"><Award className="h-3.5 w-3.5 text-slate-400" /> {c.difficulty}</span>
                    <span className="col-span-2 border-t border-slate-200/50 pt-1.5 mt-1.5 flex items-center justify-between leading-none text-slate-600">
                      <span className="flex items-center gap-1"><User className="h-3.5 w-3.5 text-slate-400" /> Lead: <strong>{c.trainerName || 'Lead Trainer'}</strong></span>
                      <span className="flex items-center gap-1 text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                        <Users className="h-3 w-3" /> {c.enrolledStudents?.length || 0} Students
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-slate-50 flex justify-between items-center bg-slate-50/50">
                <button
                  onClick={() => loadCurriculum(c)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                >
                  <ListPlus className="h-3.5 w-3.5" />
                  <span>Curate Syllabus</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button onClick={() => openEditCourse(c)} className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer" title="Edit Course"><Edit className="h-4 w-4" /></button>
                  <button onClick={() => handleDeleteCourse(c._id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 cursor-pointer" title="Delete Course"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
          {filteredCourses.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-400 font-semibold">No courses published currently.</div>
          )}
        </div>
      )}

      {/* --- ADD COURSE MODAL --- */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-1.5">
                  <Sparkles className="h-5 w-5 text-brand-500" />
                  <span>Create Course Milestone Track</span>
                </h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleCreateCourse} className="space-y-4 text-xs font-medium text-slate-700">
                <div>
                  <label className="block mb-1 text-slate-800 font-semibold">Course Title</label>
                  <input type="text" required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. Master MERN Stack Development" />
                </div>

                <div>
                  <label className="block mb-1 text-slate-800 font-semibold">Description</label>
                  <textarea required value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="Objectives, key projects, student expectations..." />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Category</label>
                    <select value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                      <option value="Full Stack Development">Full Stack Development</option>
                      <option value="Data Science & ML">Data Science & ML</option>
                      <option value="UI/UX Engineering">UI/UX Engineering</option>
                      <option value="Cloud Computing">Cloud Computing</option>
                      <option value="Digital Marketing">Digital Marketing</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Lead Instructor</label>
                    <select required value={courseForm.trainerId} onChange={(e) => setCourseForm({ ...courseForm, trainerId: e.target.value, trainerIds: [e.target.value] })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                      <option value="">-- Assign Instructor --</option>
                      {trainers.map(t => (
                        <option key={t._id} value={t._id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Duration</label>
                    <input type="text" required value={courseForm.duration} onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g., 6 Weeks" />
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Difficulty Level</label>
                    <select value={courseForm.difficulty} onChange={(e) => setCourseForm({ ...courseForm, difficulty: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Course Status</label>
                    <select value={courseForm.status} onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                      <option value="Active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="Completed">Completed</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>

                {/* Trainer Checklist assigning */}
                <div className="border border-slate-100 rounded-xl p-3 bg-slate-50">
                  <span className="block mb-1.5 text-slate-800 font-semibold">Assign Instructors (Co-Trainers)</span>
                  <div className="grid grid-cols-2 gap-2 max-h-24 overflow-y-auto">
                    {trainers.map((t) => (
                      <label key={t._id} className="flex items-center gap-2 text-slate-600 bg-white border rounded-lg px-2.5 py-1 cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={courseForm.trainerIds.includes(t._id)} onChange={() => toggleTrainerSelection(t._id)} className="rounded text-brand-600 focus:ring-brand-500" />
                        <span>{t.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Student Assignment Checklist */}
                <div className="border border-slate-100 rounded-xl p-3 bg-slate-50">
                  <span className="block mb-1.5 text-slate-800 font-semibold">Assign Enrolled Students Track ({courseForm.enrolledStudents.length})</span>
                  <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                    {students.map((s) => (
                      <label key={s._id} className="flex items-center gap-2 text-slate-600 bg-white border rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={courseForm.enrolledStudents.includes(s._id)} onChange={() => toggleStudentSelection(s._id)} className="rounded text-brand-600 focus:ring-brand-500" />
                        <span className="truncate">{s.name} ({s.email})</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block mb-1 text-slate-800 font-semibold">Thumbnail URL</label>
                  <input type="text" value={courseForm.thumbnail} onChange={(e) => setCourseForm({ ...courseForm, thumbnail: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none" />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t mt-4">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Launch Course</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- EDIT COURSE MODAL --- */}
      <AnimatePresence>
        {showEditModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-1.5">
                  <Edit className="h-5 w-5 text-indigo-500" />
                  <span>Edit Academic Course Milestones</span>
                </h3>
                <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleEditCourse} className="space-y-4 text-xs font-medium text-slate-700">
                <div>
                  <label className="block mb-1 text-slate-800 font-semibold">Course Title</label>
                  <input type="text" required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>

                <div>
                  <label className="block mb-1 text-slate-800 font-semibold">Description</label>
                  <textarea required value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Category</label>
                    <input type="text" value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Lead Supervising Trainer</label>
                    <select required value={courseForm.trainerId} onChange={(e) => setCourseForm({ ...courseForm, trainerId: e.target.value })} className="w-full border rounded-xl p-2.5 bg-white">
                      <option value="">-- Assign Instructor --</option>
                      {trainers.map(t => (
                        <option key={t._id} value={t._id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Duration</label>
                    <input type="text" required value={courseForm.duration} onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Difficulty Level</label>
                    <select value={courseForm.difficulty} onChange={(e) => setCourseForm({ ...courseForm, difficulty: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-800 font-semibold">Status</label>
                    <select value={courseForm.status} onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-white outline-none">
                      <option value="Active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="Completed">Completed</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>

                {/* Trainer Checklist assigning */}
                <div className="border border-slate-100 rounded-xl p-3 bg-slate-50">
                  <span className="block mb-1.5 text-slate-800 font-semibold">Assign Instructors (Co-Trainers)</span>
                  <div className="grid grid-cols-2 gap-2 max-h-24 overflow-y-auto">
                    {trainers.map((t) => (
                      <label key={t._id} className="flex items-center gap-2 text-slate-600 bg-white border rounded-lg px-2.5 py-1 cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={courseForm.trainerIds.includes(t._id)} onChange={() => toggleTrainerSelection(t._id)} className="rounded text-brand-600" />
                        <span>{t.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Student Assignment Checklist */}
                <div className="border border-slate-100 rounded-xl p-3 bg-slate-50">
                  <span className="block mb-1.5 text-slate-800 font-semibold">Assign Enrolled Students Track ({courseForm.enrolledStudents.length})</span>
                  <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                    {students.map((s) => (
                      <label key={s._id} className="flex items-center gap-2 text-slate-600 bg-white border rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={courseForm.enrolledStudents.includes(s._id)} onChange={() => toggleStudentSelection(s._id)} className="rounded text-brand-600" />
                        <span className="truncate">{s.name} ({s.email})</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block mb-1 text-slate-800 font-semibold">Thumbnail URL</label>
                  <input type="text" value={courseForm.thumbnail} onChange={(e) => setCourseForm({ ...courseForm, thumbnail: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Save Changes</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- ADVANCED UNIFIED CURRICULUM CURATOR MODAL --- */}
      <AnimatePresence>
        {showCuratorModal && selectedCourse && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-5xl w-full p-6 shadow-xl flex flex-col max-h-[90vh]">
              
              {/* Header */}
              <div className="flex justify-between items-center border-b border-slate-150 pb-3 mb-4 shrink-0">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-brand-600" />
                    <span>Curriculum Curator Sandbox</span>
                  </h3>
                  <p className="text-[10px] text-slate-500 font-semibold">
                    Course: <strong className="text-slate-800 font-bold">{selectedCourse.title}</strong>
                  </p>
                </div>
                <button onClick={() => setShowCuratorModal(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"><X className="h-5 w-5" /></button>
              </div>

              {curatorLoading ? (
                <div className="flex-1 flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
                </div>
              ) : (
                <div className="flex-1 overflow-hidden flex flex-col md:flex-row gap-6">
                  
                  {/* LEFT RAIL: MODULE MANAGER */}
                  <div className="w-full md:w-64 border-r border-slate-150 pr-0 md:pr-4 flex flex-col shrink-0 overflow-y-auto">
                    <div className="flex justify-between items-center mb-2.5">
                      <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-500 font-display">Syllabus Modules</span>
                      <button
                        onClick={() => startEditItem('module', { _id: '', title: '', order: modules.length + 1 })}
                        className="text-[10px] font-bold text-brand-600 hover:text-brand-800 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> New Module
                      </button>
                    </div>

                    {/* Module Form (Docked Inline) */}
                    {editingItem?.type === 'module' && (
                      <form onSubmit={handleSaveModule} className="mb-4 bg-slate-50 border rounded-xl p-3 text-[11px] font-medium space-y-2">
                        <span className="font-bold text-slate-700 uppercase block text-[9px]">{editingItem.id ? 'Edit Module Name' : 'New Module Section'}</span>
                        <input type="text" required placeholder="e.g., Introduction & Setup" value={moduleForm.title} onChange={e => setModuleForm({ ...moduleForm, title: e.target.value })} className="w-full border rounded-lg p-2 bg-white outline-none focus:ring-1 focus:ring-brand-500" />
                        <div className="flex gap-1">
                          <input type="number" placeholder="Order" value={moduleForm.order} onChange={e => setModuleForm({ ...moduleForm, order: e.target.value })} className="w-16 border rounded-lg p-1 text-center bg-white outline-none" />
                          <button type="submit" className="flex-1 bg-brand-600 text-white font-bold py-1 px-2 rounded-lg leading-none cursor-pointer">Save</button>
                          <button type="button" onClick={cancelEditItem} className="border text-slate-600 font-bold py-1 px-2 rounded-lg leading-none cursor-pointer">X</button>
                        </div>
                      </form>
                    )}

                    {/* Modules Selector List */}
                    <div className="space-y-1 flex-1">
                      <button
                        onClick={() => setActiveModuleId('all')}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex justify-between items-center transition-all ${
                          activeModuleId === 'all' ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span>📦 Complete Lecture Stack</span>
                        <span className="text-[10px] bg-white border px-1.5 py-0.5 rounded font-mono font-bold">{videos.length} videos</span>
                      </button>

                      {modules.map((m) => (
                        <div
                          key={m._id}
                          className={`group w-full rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                            activeModuleId === m._id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <button
                            onClick={() => setActiveModuleId(m._id)}
                            className="flex-1 text-left px-3 py-2 truncate font-bold"
                          >
                            #{m.order} - {m.title}
                          </button>
                          <div className="opacity-0 group-hover:opacity-100 flex items-center pr-2 shrink-0 gap-1">
                            <button onClick={() => startEditItem('module', m)} className="text-amber-600 hover:text-amber-800 p-0.5 rounded"><Edit className="h-3 w-3" /></button>
                            <button onClick={() => handleDeleteModule(m._id)} className="text-rose-600 hover:text-rose-800 p-0.5 rounded"><Trash2 className="h-3 w-3" /></button>
                          </div>
                        </div>
                      ))}

                      {modules.length === 0 && (
                        <p className="text-[11px] text-slate-400 italic text-center py-6">No study modules configured.</p>
                      )}
                    </div>
                  </div>

                  {/* RIGHT PANEL: CONTENT CATEGORY TABS & FORMS */}
                  <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
                    
                    {/* Content type navigation tabs */}
                    <div className="flex border-b border-slate-150 shrink-0 mb-3 text-[11px] font-bold">
                      <button onClick={() => { setActiveTab('videos'); cancelEditItem(); }} className={`px-4 py-2 border-b-2 transition-all cursor-pointer ${activeTab === 'videos' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Videos</button>
                      <button onClick={() => { setActiveTab('materials'); cancelEditItem(); }} className={`px-4 py-2 border-b-2 transition-all cursor-pointer ${activeTab === 'materials' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Materials</button>
                      <button onClick={() => { setActiveTab('assignments'); cancelEditItem(); }} className={`px-4 py-2 border-b-2 transition-all cursor-pointer ${activeTab === 'assignments' ? 'border-pink-600 text-pink-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Assignments</button>
                      <button onClick={() => { setActiveTab('quizzes'); cancelEditItem(); }} className={`px-4 py-2 border-b-2 transition-all cursor-pointer ${activeTab === 'quizzes' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Quizzes</button>
                    </div>

                    {/* DOCKABLE CURATOR EDITING FORMS */}
                    {activeTab === 'videos' && (
                      <form onSubmit={handleSaveVideo} className="bg-slate-50 border rounded-xl p-3 mb-4 text-[11px] font-medium space-y-2.5">
                        <span className="font-bold text-slate-800 block text-[9px] uppercase">{editingItem?.type === 'video' ? 'Modify Video Lesson' : 'Upload Video Lecture Node'}</span>
                        <div className="grid grid-cols-2 gap-2">
                          <input type="text" required placeholder="Lesson Title" value={videoForm.title} onChange={e => setVideoForm({...videoForm, title: e.target.value})} className="border rounded-lg p-2 bg-white" />
                          <input type="text" placeholder="Duration (e.g., 14:15)" value={videoForm.duration} onChange={e => setVideoForm({...videoForm, duration: e.target.value})} className="border rounded-lg p-2 bg-white" />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input type="text" placeholder="YouTube Embed URL" value={videoForm.url} onChange={e => setVideoForm({...videoForm, url: e.target.value})} className="col-span-2 border rounded-lg p-2 bg-white" />
                          <input type="number" placeholder="Sort Order" value={videoForm.order} onChange={e => setVideoForm({...videoForm, order: e.target.value})} className="border rounded-lg p-2 bg-white" />
                        </div>
                        <div className="flex items-center justify-between">
                          <select value={videoForm.moduleId} onChange={e => setVideoForm({...videoForm, moduleId: e.target.value})} className="border rounded-lg p-2 bg-white outline-none">
                            <option value="">-- No Module Selected --</option>
                            {modules.map(m => (
                              <option key={m._id} value={m._id}>{m.title}</option>
                            ))}
                          </select>
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700">
                            <input type="checkbox" checked={videoForm.isPreview} onChange={e => setVideoForm({...videoForm, isPreview: e.target.checked})} className="rounded text-brand-600" />
                            <span>Allow Guest Preview Lesson</span>
                          </label>
                        </div>
                        <div className="flex gap-2 justify-end">
                          {editingItem?.type === 'video' && <button type="button" onClick={cancelEditItem} className="border px-4 py-1.5 rounded-lg">Cancel</button>}
                          <button type="submit" className="bg-brand-600 hover:bg-brand-700 text-white font-bold px-4 py-1.5 rounded-lg leading-none cursor-pointer">
                            {editingItem?.type === 'video' ? 'Save Lesson' : 'Attach Lecture Video'}
                          </button>
                        </div>
                      </form>
                    )}

                    {activeTab === 'materials' && (
                      <form onSubmit={handleSaveMaterial} className="bg-slate-50 border rounded-xl p-3 mb-4 text-[11px] font-medium space-y-2.5">
                        <span className="font-bold text-slate-800 block text-[9px] uppercase">{editingItem?.type === 'material' ? 'Modify Resource Asset' : 'Attach Study Material File'}</span>
                        <div className="grid grid-cols-2 gap-2">
                          <input type="text" required placeholder="Material Title" value={materialForm.title} onChange={e => setMaterialForm({...materialForm, title: e.target.value})} className="border rounded-lg p-2 bg-white" />
                          <select value={materialForm.fileType} onChange={e => setMaterialForm({...materialForm, fileType: e.target.value as any})} className="border rounded-lg p-2 bg-white">
                            <option value="pdf">PDF Document</option>
                            <option value="ppt">PowerPoint Presentation</option>
                            <option value="docx">Word Document</option>
                            <option value="zip">ZIP Archive</option>
                            <option value="link">Reference Web link</option>
                          </select>
                        </div>
                        <input type="text" required placeholder="Asset Download Path/URL" value={materialForm.fileUrl} onChange={e => setMaterialForm({...materialForm, fileUrl: e.target.value})} className="w-full border rounded-lg p-2 bg-white" />
                        <div className="grid grid-cols-2 gap-2">
                          <input type="text" placeholder="Short description" value={materialForm.description} onChange={e => setMaterialForm({...materialForm, description: e.target.value})} className="border rounded-lg p-2 bg-white" />
                          <select value={materialForm.moduleId} onChange={e => setMaterialForm({...materialForm, moduleId: e.target.value})} className="border rounded-lg p-2 bg-white outline-none">
                            <option value="">-- No Module Selected --</option>
                            {modules.map(m => (
                              <option key={m._id} value={m._id}>{m.title}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex gap-2 justify-end">
                          {editingItem?.type === 'material' && <button type="button" onClick={cancelEditItem} className="border px-4 py-1.5 rounded-lg">Cancel</button>}
                          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-1.5 rounded-lg leading-none cursor-pointer">
                            {editingItem?.type === 'material' ? 'Save Asset' : 'Attach Document Asset'}
                          </button>
                        </div>
                      </form>
                    )}

                    {activeTab === 'assignments' && (
                      <form onSubmit={handleSaveAssignment} className="bg-slate-50 border rounded-xl p-3 mb-4 text-[11px] font-medium space-y-2.5">
                        <span className="font-bold text-slate-800 block text-[9px] uppercase">{editingItem?.type === 'assignment' ? 'Modify Assignment Node' : 'Create Student Assignment task'}</span>
                        <div className="grid grid-cols-2 gap-2">
                          <input type="text" required placeholder="Assignment Title" value={assignmentForm.title} onChange={e => setAssignmentForm({...assignmentForm, title: e.target.value})} className="border rounded-lg p-2 bg-white" />
                          <input type="date" required value={assignmentForm.dueDate} onChange={e => setAssignmentForm({...assignmentForm, dueDate: e.target.value})} className="border rounded-lg p-2 bg-white" />
                        </div>
                        <input type="text" required placeholder="Detailed Instructions & guidelines" value={assignmentForm.description} onChange={e => setAssignmentForm({...assignmentForm, description: e.target.value})} className="w-full border rounded-lg p-2 bg-white" />
                        <div className="grid grid-cols-2 gap-2">
                          <input type="number" required placeholder="Max Marks (e.g. 100)" value={assignmentForm.maxPoints} onChange={e => setAssignmentForm({...assignmentForm, maxPoints: e.target.value})} className="border rounded-lg p-2 bg-white" />
                          <select value={assignmentForm.moduleId} onChange={e => setAssignmentForm({...assignmentForm, moduleId: e.target.value})} className="border rounded-lg p-2 bg-white outline-none">
                            <option value="">-- No Module Selected --</option>
                            {modules.map(m => (
                              <option key={m._id} value={m._id}>{m.title}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex gap-2 justify-end">
                          {editingItem?.type === 'assignment' && <button type="button" onClick={cancelEditItem} className="border px-4 py-1.5 rounded-lg">Cancel</button>}
                          <button type="submit" className="bg-pink-600 hover:bg-pink-700 text-white font-bold px-4 py-1.5 rounded-lg leading-none cursor-pointer">
                            {editingItem?.type === 'assignment' ? 'Save Task' : 'Publish Assignment'}
                          </button>
                        </div>
                      </form>
                    )}

                    {activeTab === 'quizzes' && (
                      <form onSubmit={handleSaveQuiz} className="bg-slate-50 border rounded-xl p-3 mb-4 text-[11px] font-medium space-y-3">
                        <span className="font-bold text-slate-800 block text-[9px] uppercase">{editingItem?.type === 'quiz' ? 'Modify Quiz Structure' : 'Construct New Auto-Evaluated Quiz'}</span>
                        <div className="grid grid-cols-3 gap-2">
                          <input type="text" required placeholder="Quiz Title" value={quizForm.title} onChange={e => setQuizForm({...quizForm, title: e.target.value})} className="col-span-2 border rounded-lg p-2 bg-white" />
                          <input type="number" required placeholder="Duration (min)" value={quizForm.duration} onChange={e => setQuizForm({...quizForm, duration: e.target.value})} className="border rounded-lg p-2 bg-white" />
                        </div>
                        <div>
                          <select value={quizForm.moduleId} onChange={e => setQuizForm({...quizForm, moduleId: e.target.value})} className="w-full border rounded-lg p-2 bg-white outline-none">
                            <option value="">-- No Module Selected --</option>
                            {modules.map(m => (
                              <option key={m._id} value={m._id}>{m.title}</option>
                            ))}
                          </select>
                        </div>

                        {/* Questions List builder */}
                        <div className="space-y-3.5 max-h-48 overflow-y-auto border-t border-slate-200/50 pt-2">
                          <span className="font-bold text-slate-800 text-[10px] block uppercase">Auto Evaluated MCQs ({quizForm.questions.length})</span>
                          {quizForm.questions.map((q, qIndex) => (
                            <div key={qIndex} className="p-3 bg-white border border-slate-200 rounded-lg space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-[10px] text-slate-500">MCQ Question #{qIndex + 1}</span>
                                {quizForm.questions.length > 1 && (
                                  <button type="button" onClick={() => removeQuizQuestion(qIndex)} className="text-rose-500 hover:text-rose-700 text-[10px] font-bold">Remove</button>
                                )}
                              </div>
                              <input type="text" required placeholder="Question prompt (e.g. Which hook triggers side effects?)" value={q.questionText} onChange={e => handleQuizQuestionChange(qIndex, e.target.value)} className="w-full border rounded-lg p-2 text-xs" />
                              
                              <div className="space-y-1.5 pl-3 border-l-2 border-indigo-100">
                                <span className="text-[9px] text-slate-400 font-bold block uppercase">Provide Answer Choices (Select Correct radio)</span>
                                {q.options.map((opt, oIndex) => (
                                  <div key={oIndex} className="flex items-center gap-2">
                                    <input type="radio" checked={q.correctOptionIndex === oIndex} onChange={() => selectQuizCorrectOption(qIndex, oIndex)} className="text-emerald-600 focus:ring-emerald-500" />
                                    <input type="text" required placeholder={`Choice Option ${oIndex + 1}`} value={opt} onChange={e => handleQuizOptionChange(qIndex, oIndex, e.target.value)} className="flex-1 border rounded-lg p-1.5 text-xs bg-slate-50 focus:bg-white" />
                                    {q.options.length > 2 && (
                                      <button type="button" onClick={() => removeQuizOption(qIndex, oIndex)} className="text-slate-400 hover:text-rose-500 font-mono text-xs">×</button>
                                    )}
                                  </div>
                                ))}
                                <button type="button" onClick={() => addQuizOption(qIndex)} className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold">+ Add Option choice</button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-between items-center border-t border-slate-200/50 pt-2">
                          <button type="button" onClick={addQuizQuestion} className="text-[11px] font-bold text-brand-600 hover:text-brand-800">+ Add New MCQ Question</button>
                          <div className="flex gap-2">
                            {editingItem?.type === 'quiz' && <button type="button" onClick={cancelEditItem} className="border px-4 py-1.5 rounded-lg">Cancel</button>}
                            <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-1.5 rounded-lg leading-none cursor-pointer">
                              {editingItem?.type === 'quiz' ? 'Save Quiz' : 'Publish Quiz'}
                            </button>
                          </div>
                        </div>
                      </form>
                    )}

                    {/* RENDERED SYLLABUS LISTS (FILTERED BY ACTIVE MODULE) */}
                    <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                      {activeTab === 'videos' && (
                        <>
                          {videos.filter(v => activeModuleId === 'all' || v.moduleId === activeModuleId).map((vid) => (
                            <div key={vid._id} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-center shadow-sm">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="bg-slate-100 text-slate-700 font-mono text-[9px] h-5 w-5 rounded-full flex items-center justify-center shrink-0">#{vid.order}</span>
                                  <strong className="text-xs text-slate-800 font-bold block">{vid.title}</strong>
                                </div>
                                <span className="text-[9px] text-slate-400 font-mono mt-1.5 block">Embed: <span className="text-slate-500">{vid.url}</span></span>
                                {vid.isPreview && <span className="text-[9px] bg-amber-50 border border-amber-200 text-amber-700 font-bold px-1.5 py-0.5 rounded-md mt-1 inline-block">⭐ Guest Preview Lesson</span>}
                              </div>
                              <div className="flex items-center gap-3 ml-4">
                                <span className="text-xs text-slate-500 font-bold font-mono shrink-0">{vid.duration}</span>
                                <div className="flex gap-1">
                                  <button onClick={() => startEditItem('video', vid)} className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer"><Edit className="h-3.5 w-3.5" /></button>
                                  <button onClick={() => handleDeleteVideo(vid._id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              </div>
                            </div>
                          ))}
                          {videos.filter(v => activeModuleId === 'all' || v.moduleId === activeModuleId).length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center py-8">No lecture videos published inside this section.</p>
                          )}
                        </>
                      )}

                      {activeTab === 'materials' && (
                        <>
                          {materials.filter(m => activeModuleId === 'all' || m.moduleId === activeModuleId).map((mat) => (
                            <div key={mat._id} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-start shadow-sm">
                              <div>
                                <strong className="text-xs text-slate-800 font-bold block">{mat.title}</strong>
                                <span className="text-[10px] text-slate-400 block mt-1">{mat.description || 'Reference guide document'}</span>
                                <span className="text-[9px] text-slate-400 font-mono mt-1.5 block truncate max-w-sm">File: <a href={mat.fileUrl} target="_blank" className="text-indigo-600 font-bold underline" referrerPolicy="no-referrer">{mat.fileUrl}</a></span>
                              </div>
                              <div className="flex items-center gap-3 ml-4 shrink-0">
                                <span className="text-[9px] bg-indigo-50 border border-indigo-100 text-indigo-700 uppercase font-bold px-1.5 py-0.5 rounded-md font-mono shrink-0">
                                  {mat.fileType}
                                </span>
                                <div className="flex gap-1">
                                  <button onClick={() => startEditItem('material', mat)} className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer"><Edit className="h-3.5 w-3.5" /></button>
                                  <button onClick={() => handleDeleteMaterial(mat._id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              </div>
                            </div>
                          ))}
                          {materials.filter(m => activeModuleId === 'all' || m.moduleId === activeModuleId).length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center py-8">No reference files uploaded in this section.</p>
                          )}
                        </>
                      )}

                      {activeTab === 'assignments' && (
                        <>
                          {assignments.filter(a => activeModuleId === 'all' || a.moduleId === activeModuleId).map((ass) => (
                            <div key={ass._id} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-start shadow-sm">
                              <div>
                                <strong className="text-xs text-slate-800 font-bold block">{ass.title}</strong>
                                <span className="text-[10px] text-slate-500 block mt-1">{ass.description}</span>
                                <span className="text-[9px] text-pink-600 font-bold block mt-1.5">📅 Due Date: {ass.dueDate ? new Date(ass.dueDate).toLocaleDateString() : 'No limit'}</span>
                              </div>
                              <div className="flex items-center gap-3 ml-4 shrink-0">
                                <span className="text-[9px] bg-pink-50 border border-pink-100 text-pink-700 uppercase font-bold px-1.5 py-0.5 rounded-md font-mono shrink-0">
                                  {ass.maxPoints} pts
                                </span>
                                <div className="flex gap-1">
                                  <button onClick={() => startEditItem('assignment', ass)} className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer"><Edit className="h-3.5 w-3.5" /></button>
                                  <button onClick={() => handleDeleteAssignment(ass._id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              </div>
                            </div>
                          ))}
                          {assignments.filter(a => activeModuleId === 'all' || a.moduleId === activeModuleId).length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center py-8">No homework assignments created inside this section.</p>
                          )}
                        </>
                      )}

                      {activeTab === 'quizzes' && (
                        <>
                          {quizzes.filter(q => activeModuleId === 'all' || q.moduleId === activeModuleId).map((qz) => (
                            <div key={qz._id} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-start shadow-sm">
                              <div>
                                <strong className="text-xs text-slate-800 font-bold block">{qz.title}</strong>
                                <span className="text-[10px] text-slate-400 block mt-1">Contains {qz.questions?.length || 0} evaluation questions.</span>
                                <span className="text-[9px] text-emerald-600 font-bold block mt-1.5">⏱️ Time Limit: {qz.duration} Minutes</span>
                              </div>
                              <div className="flex items-center gap-3 ml-4 shrink-0">
                                <span className="text-[9px] bg-emerald-50 border border-emerald-100 text-emerald-700 uppercase font-bold px-1.5 py-0.5 rounded-md font-mono shrink-0">
                                  Auto Evaluation
                                </span>
                                <div className="flex gap-1">
                                  <button onClick={() => startEditItem('quiz', qz)} className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer"><Edit className="h-3.5 w-3.5" /></button>
                                  <button onClick={() => handleDeleteQuiz(qz._id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              </div>
                            </div>
                          ))}
                          {quizzes.filter(q => activeModuleId === 'all' || q.moduleId === activeModuleId).length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center py-8">No quiz assessments designed in this section.</p>
                          )}
                        </>
                      )}
                    </div>

                  </div>

                </div>
              )}

              {/* Close Footer */}
              <div className="flex justify-end border-t border-slate-150 pt-3.5 shrink-0">
                <button onClick={() => setShowCuratorModal(false)} className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer">
                  Close Sandbox Curator
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
