import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit, Trash2, Eye, X, BookOpen, GraduationCap, Award, Phone, Mail, FileText, CheckCircle2, CheckSquare, PlusCircle,
  ShieldAlert, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ManageTrainersProps {
  token: string;
}

export default function ManageTrainers({ token }: ManageTrainersProps) {
  const [trainers, setTrainers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);

  const [selectedTrainer, setSelectedTrainer] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: 'trainer123',
    bio: '',
    phone: '',
    department: '',
    specialization: '',
    skills: ''
  });

  // Assign courses selection state
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [usersRes, coursesRes] = await Promise.all([
        fetch('/api/users', { headers }),
        fetch('/api/courses', { headers })
      ]);

      if (usersRes.ok) {
        const list = await usersRes.json();
        setTrainers(list.filter((u: any) => u.role === 'trainer'));
      }
      if (coursesRes.ok) {
        setCourses(await coursesRes.json());
      }
    } catch (err) {
      console.error('Error loading trainer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Create Trainer
  const handleCreateTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const skillsArray = formData.skills ? formData.skills.split(',').map(s => s.trim()) : [];
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: 'trainer',
          profile: {
            bio: formData.bio || 'Senior instructor at Zentriya.',
            phone: formData.phone,
            department: formData.department || 'Web Engineering',
            specialization: formData.specialization || 'Full Stack Development',
            skills: skillsArray
          }
        })
      });

      if (res.ok) {
        setShowAddModal(false);
        resetForm();
        fetchData();
      } else {
        const d = await res.json();
        alert(d.message || 'Error creating trainer');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Edit Trainer
  const handleEditTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrainer) return;
    try {
      const skillsArray = formData.skills ? formData.skills.split(',').map(s => s.trim()) : [];
      const res = await fetch(`/api/users/${selectedTrainer.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          profile: {
            bio: formData.bio,
            phone: formData.phone,
            department: formData.department,
            specialization: formData.specialization,
            skills: skillsArray
          }
        })
      });

      if (res.ok) {
        setShowEditModal(false);
        resetForm();
        fetchData();
      } else {
        const d = await res.json();
        alert(d.message || 'Error updating trainer');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Trainer
  const handleDeleteTrainer = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this user?')) return;
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTrainers(prev => prev.filter(t => t.id !== id));
        setSuccessMessage('Trainer deleted successfully.');
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Error deleting trainer');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Block/Unblock trainer
  const handleToggleBlock = async (trainer: any) => {
    const isBlocked = trainer.status === 'Blocked';
    const actionText = isBlocked ? 'Unblock' : 'Block';
    const confirmMessage = isBlocked 
      ? `Are you sure you want to unblock this trainer?` 
      : `Block this user from accessing the LMS?`;
    
    if (!confirm(confirmMessage)) return;

    try {
      const res = await fetch(`/api/users/${trainer.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: isBlocked ? 'Active' : 'Blocked'
        })
      });

      if (res.ok) {
        setSuccessMessage(`Trainer account ${isBlocked ? 'unblocked' : 'blocked'} successfully.`);
        setTimeout(() => setSuccessMessage(null), 3500);
        fetchData();
      } else {
        const errData = await res.json();
        alert(errData.message || `Error attempting to ${actionText.toLowerCase()} trainer.`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Save Course Assignments
  const handleSaveAssignments = async () => {
    if (!selectedTrainer) return;
    try {
      // For each course, check if its trainerId should point to our selected trainer or not.
      // We will loop through courses.
      const updatePromises = courses.map(async (course) => {
        const isSelectedNow = selectedCourses.includes(course._id);
        const wasSelectedBefore = course.trainerId === selectedTrainer.id;

        if (isSelectedNow && !wasSelectedBefore) {
          // Assign to this trainer
          await fetch(`/api/courses/${course._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ trainerId: selectedTrainer.id })
          });
        } else if (!isSelectedNow && wasSelectedBefore) {
          // Unassign from this trainer (set to admin or empty)
          await fetch(`/api/courses/${course._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ trainerId: 'user_admin_1' })
          });
        }
      });

      await Promise.all(updatePromises);
      setShowAssignModal(false);
      fetchData();
    } catch (err) {
      console.error('Error saving assignments:', err);
    }
  };

  const openEditModal = (trainer: any) => {
    setSelectedTrainer(trainer);
    setFormData({
      name: trainer.name,
      email: trainer.email,
      password: '',
      bio: trainer.profile?.bio || '',
      phone: trainer.profile?.phone || '',
      department: trainer.profile?.department || '',
      specialization: trainer.profile?.specialization || '',
      skills: trainer.profile?.skills?.join(', ') || ''
    });
    setShowEditModal(true);
  };

  const openAssignModal = (trainer: any) => {
    setSelectedTrainer(trainer);
    // Gather all courses assigned to this trainer
    const assignedIds = courses.filter(c => c.trainerId === trainer.id).map(c => c._id);
    setSelectedCourses(assignedIds);
    setShowAssignModal(true);
  };

  const openViewModal = (trainer: any) => {
    setSelectedTrainer(trainer);
    setShowViewModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: 'trainer123',
      bio: '',
      phone: '',
      department: '',
      specialization: '',
      skills: ''
    });
    setSelectedTrainer(null);
  };

  const toggleCourseSelection = (courseId: string) => {
    setSelectedCourses(prev => 
      prev.includes(courseId) ? prev.filter(id => id !== courseId) : [...prev, courseId]
    );
  };

  const filteredTrainers = trainers.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.profile?.specialization?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Manage Training Instructors</span>
            <span className="text-xs bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-amber-100">
              {trainers.length} active experts
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor trainer assignments, assign syllabus tracks, modify contact cards, and manage technical specialists.
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-brand-600 text-white rounded-xl shadow-md hover:bg-brand-700 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Trainer Specialist</span>
        </button>
      </div>

      {/* Search Filter */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6">
        <div className="relative rounded-xl max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="Search trainer by name, technology, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Trainer Cards Layout */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrainers.map((t) => {
            const assignedCourses = courses.filter(c => c.trainerId === t.id);
            return (
              <div key={t.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center gap-3 border-b border-slate-50 pb-4 mb-4">
                    <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center font-display font-bold text-sm uppercase shrink-0 border border-amber-100">
                      {t.name.charAt(0)}
                    </div>
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm leading-none truncate">{t.name}</h3>
                        {t.status === 'Blocked' && (
                          <span className="bg-rose-100 text-rose-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase shrink-0">
                            Blocked
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium tracking-wide capitalize block mt-1.5 leading-none">
                        {t.profile?.specialization || 'Technical Instructor'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 font-medium leading-relaxed italic line-clamp-3 mb-4">
                    "{t.profile?.bio || 'Experienced software professional specializing in system design.'}"
                  </p>

                  {/* Skills tags */}
                  {t.profile?.skills && t.profile.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {t.profile.skills.slice(0, 4).map((skill: string) => (
                        <span key={skill} className="bg-slate-50 border border-slate-200/60 text-slate-600 text-[9px] px-2 py-0.5 rounded-md font-semibold">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Assigned courses */}
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-[11px] mb-4">
                    <span className="text-slate-400 font-bold block mb-1.5 uppercase text-[9px] tracking-wider">Assigned Courses</span>
                    <div className="space-y-1">
                      {assignedCourses.map(course => (
                        <span key={course._id} className="text-slate-700 font-semibold flex items-center gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">{course.title}</span>
                        </span>
                      ))}
                      {assignedCourses.length === 0 && (
                        <span className="text-slate-400 font-medium italic">No courses currently assigned</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-slate-50 pt-3">
                  <button
                    onClick={() => openAssignModal(t)}
                    className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Assign Courses</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button onClick={() => openViewModal(t)} className="text-slate-600 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 cursor-pointer" title="View Profile"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => openEditModal(t)} className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer" title="Edit Profile"><Edit className="h-4 w-4" /></button>
                    {t.status === 'Blocked' ? (
                      <button 
                        onClick={() => handleToggleBlock(t)} 
                        className="text-emerald-600 hover:text-emerald-800 p-1 rounded-lg hover:bg-emerald-50 cursor-pointer animate-pulse" 
                        title="Unblock Instructor"
                        id={`unblock-trainer-btn-${t.id}`}
                      >
                        <ShieldCheck className="h-4 w-4" />
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleToggleBlock(t)} 
                        className="text-amber-600 hover:text-amber-800 p-1 rounded-lg hover:bg-amber-50 cursor-pointer" 
                        title="Block Instructor"
                        id={`block-trainer-btn-${t.id}`}
                      >
                        <ShieldAlert className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => handleDeleteTrainer(t.id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 cursor-pointer" title="Delete Instructor" id={`delete-trainer-btn-${t.id}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredTrainers.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-400 font-semibold">No trainer specialists found matching.</div>
          )}
        </div>
      )}

      {/* --- ADD MODAL --- */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Create Trainer Instructor Card</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleCreateTrainer} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Full Name</label>
                    <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g., Rajesh Kumar" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Email Address</label>
                    <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g., trainer@zentriya.com" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Department</label>
                    <input type="text" required value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g., Web Engineering" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Specialization</label>
                    <input type="text" value={formData.specialization} onChange={(e) => setFormData({ ...formData, specialization: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g., Full Stack, Microservices" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Phone Number</label>
                    <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="+91 98765 XXXXX" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Security Password</label>
                    <input type="password" required value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Skills (Comma-separated list)</label>
                  <input type="text" value={formData.skills} onChange={(e) => setFormData({ ...formData, skills: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g., React, Node.js, AWS, Kubernetes" />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Syllabus Bio / Credentials</label>
                  <textarea value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} className="w-full border rounded-xl p-2.5 h-20" placeholder="Professional details, teaching highlights, experience levels..." />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Launch Instructor</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- EDIT MODAL --- */}
      <AnimatePresence>
        {showEditModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Edit Trainer Profile</h3>
                <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleEditTrainer} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Full Name</label>
                    <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Email Address</label>
                    <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Department</label>
                    <input type="text" required value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Specialization</label>
                    <input type="text" value={formData.specialization} onChange={(e) => setFormData({ ...formData, specialization: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Phone Number</label>
                  <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Skills (Comma-separated)</label>
                  <input type="text" value={formData.skills} onChange={(e) => setFormData({ ...formData, skills: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Instructor Biography</label>
                  <textarea value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} className="w-full border rounded-xl p-2.5 h-20" />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Save Changes</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- ASSIGN COURSES MODAL --- */}
      <AnimatePresence>
        {showAssignModal && selectedTrainer && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Assign Academy Courses</h3>
                <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <p className="text-xs text-slate-500 mb-4 font-medium">
                Select the course schedules that <strong>{selectedTrainer.name}</strong> will supervise as principal instructor.
              </p>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {courses.map(course => {
                  const isChecked = selectedCourses.includes(course._id);
                  return (
                    <div 
                      key={course._id} 
                      onClick={() => toggleCourseSelection(course._id)}
                      className={`p-3 rounded-xl border text-xs font-semibold cursor-pointer flex justify-between items-center transition-colors ${
                        isChecked 
                          ? 'bg-brand-50 border-brand-200 text-brand-950' 
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <BookOpen className={`h-4 w-4 ${isChecked ? 'text-brand-600' : 'text-slate-400'}`} />
                        <span>{course.title}</span>
                      </div>
                      <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                        isChecked ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300'
                      }`}>
                        {isChecked && <CheckCircle2 className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
                {courses.length === 0 && (
                  <p className="text-xs text-center text-slate-400 italic">No courses in portfolio. Go to courses to create one.</p>
                )}
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button type="button" onClick={() => setShowAssignModal(false)} className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="button" onClick={handleSaveAssignments} className="px-4 py-2 bg-slate-900 text-white text-xs rounded-xl font-bold hover:bg-slate-800 cursor-pointer">Save Assignments</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- VIEW PROFILE MODAL --- */}
      <AnimatePresence>
        {showViewModal && selectedTrainer && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Trainer Profile Card</h3>
                <button onClick={() => setShowViewModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              
              <div className="flex flex-col items-center py-4 text-center">
                <div className="h-16 w-16 rounded-full bg-amber-50 text-amber-800 font-bold font-display flex items-center justify-center text-xl uppercase border-2 border-white shadow">
                  {selectedTrainer.name.charAt(0)}
                </div>
                <h4 className="text-base font-bold text-slate-900 font-display mt-3">{selectedTrainer.name}</h4>
                <span className="text-[10px] bg-amber-50 text-amber-700 font-bold uppercase px-2.5 py-0.5 border border-amber-100 rounded-full mt-1.5 leading-none">Senior Trainer</span>
              </div>

              <div className="space-y-3 mt-2 text-xs border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="font-mono">{selectedTrainer.email}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{selectedTrainer.profile?.phone || 'No phone supplied'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <GraduationCap className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Department: <strong>{selectedTrainer.profile?.department || 'Web Engineering'}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Award className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Specialty: <strong>{selectedTrainer.profile?.specialization || 'Full-Stack Development'}</strong></span>
                </div>

                {selectedTrainer.profile?.skills && selectedTrainer.profile.skills.length > 0 && (
                  <div className="mt-2">
                    <strong className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Expertise Tags</strong>
                    <div className="flex flex-wrap gap-1">
                      {selectedTrainer.profile.skills.map((skill: string) => (
                        <span key={skill} className="bg-brand-50 border border-brand-100 text-brand-700 text-[10px] px-2 py-0.5 rounded-lg font-bold">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mt-2">
                  <strong className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Biography</strong>
                  <p className="text-slate-600 italic leading-normal">
                    "{selectedTrainer.profile?.bio || 'Experienced web applications tutor and certified cloud developer.'}"
                  </p>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button onClick={() => setShowViewModal(false)} className="px-5 py-2 bg-slate-900 hover:bg-slate-850 text-white rounded-xl font-bold cursor-pointer text-xs">
                  Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Notification Toast */}
      <AnimatePresence>
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -20 }} 
            className="fixed top-6 right-6 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2 text-xs font-semibold"
            id="success-toast"
          >
            <div className="h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">✓</div>
            <span>{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
