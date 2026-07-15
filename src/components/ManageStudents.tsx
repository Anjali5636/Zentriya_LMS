import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit, Trash2, Eye, X, BookOpen, GraduationCap, ChevronLeft, ChevronRight, UserPlus, Phone, Briefcase, Mail, FileText,
  ShieldAlert, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ManageStudentsProps {
  token: string;
}

export default function ManageStudents({ token }: ManageStudentsProps) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('All');

  // Modal control states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Selected student for edit or detailed view
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  // Course assignment states
  const [allCourses, setAllCourses] = useState<any[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [studentForAssignment, setStudentForAssignment] = useState<any>(null);
  const [selectedCoursesForAssignment, setSelectedCoursesForAssignment] = useState<string[]>([]);
  const [assigning, setAssigning] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: 'student123',
    bio: '',
    phone: '',
    department: '',
    specialization: ''
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const usersList = await res.json();
        // Filter only students role
        const studentUsers = usersList.filter((u: any) => u.role === 'student');
        setStudents(studentUsers);
      }
    } catch (err) {
      console.error('Error loading students:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllCourses = async () => {
    try {
      const res = await fetch('/api/courses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setAllCourses(await res.json());
      }
    } catch (err) {
      console.error('Error loading courses:', err);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchAllCourses();
  }, [token]);

  // Handle Course Assignment Modals and submissions
  const openAssignCoursesModal = (student: any) => {
    setStudentForAssignment(student);
    const enrolledIds = (student.enrolledCourses || []).map((c: any) => c.id);
    setSelectedCoursesForAssignment(enrolledIds);
    setShowAssignModal(true);
  };

  const toggleCourseSelection = (courseId: string) => {
    setSelectedCoursesForAssignment((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleAssignCourses = async () => {
    if (!studentForAssignment) return;
    setAssigning(true);
    try {
      const res = await fetch('/api/admin/assign-courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          studentId: studentForAssignment.id,
          courseIds: selectedCoursesForAssignment
        })
      });

      if (res.ok) {
        setShowAssignModal(false);
        setSuccessMessage('Courses assigned successfully.');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchStudents();
      } else {
        const errData = await res.json();
        alert(errData.message || 'Error assigning courses');
      }
    } catch (err) {
      console.error('Error assigning courses:', err);
      alert('An unexpected error occurred during course assignment.');
    } finally {
      setAssigning(false);
    }
  };

  // Handle Create Student
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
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
          role: 'student',
          profile: {
            bio: formData.bio || 'New student at Zentriya LMS.',
            phone: formData.phone,
            department: formData.department || 'Information Technology',
            specialization: formData.specialization || 'Software Engineering',
            skills: []
          }
        })
      });

      if (res.ok) {
        setShowAddModal(false);
        resetForm();
        fetchStudents();
      } else {
        const errData = await res.json();
        alert(errData.message || 'Error creating student');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Edit Student
  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      const res = await fetch(`/api/users/${selectedStudent.id}`, {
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
            specialization: formData.specialization
          }
        })
      });

      if (res.ok) {
        setShowEditModal(false);
        resetForm();
        fetchStudents();
      } else {
        const errData = await res.json();
        alert(errData.message || 'Error updating student');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Delete Student confirmed action
  const handleConfirmDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        // Remove from local UI immediately without page refresh
        setStudents(prev => prev.filter(s => s.id !== id));
        // Reset confirmation modal states
        setShowDeleteConfirm(false);
        setStudentToDelete(null);
        // Show success message
        setSuccessMessage('Student deleted successfully.');
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Error deleting student');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Block/Unblock student
  const handleToggleBlock = async (student: any) => {
    const isBlocked = student.status === 'Blocked';
    const actionText = isBlocked ? 'Unblock' : 'Block';
    const confirmMessage = isBlocked 
      ? `Are you sure you want to unblock this student?` 
      : `Block this user from accessing the LMS?`;
    
    if (!confirm(confirmMessage)) return;

    try {
      const res = await fetch(`/api/users/${student.id}`, {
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
        setSuccessMessage(`Student account ${isBlocked ? 'unblocked' : 'blocked'} successfully.`);
        setTimeout(() => setSuccessMessage(null), 3500);
        fetchStudents();
      } else {
        const errData = await res.json();
        alert(errData.message || `Error attempting to ${actionText.toLowerCase()} student.`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Open Edit Dialog
  const openEditModal = (student: any) => {
    setSelectedStudent(student);
    setFormData({
      name: student.name,
      email: student.email,
      password: '', // Do not expose password
      bio: student.profile?.bio || '',
      phone: student.profile?.phone || '',
      department: student.profile?.department || '',
      specialization: student.profile?.specialization || ''
    });
    setShowEditModal(true);
  };

  // Open View Dialog
  const openViewModal = (student: any) => {
    setSelectedStudent(student);
    setShowViewModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: 'student123',
      bio: '',
      phone: '',
      department: '',
      specialization: ''
    });
    setSelectedStudent(null);
  };

  // Search and Filter Logic
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = filterDept === 'All' || s.profile?.department === filterDept;
    return matchesSearch && matchesDept;
  });

  // Extract unique departments for filter dropdown
  const departments = ['All', ...Array.from(new Set(students.map(s => s.profile?.department).filter(Boolean)))];

  // Pagination Logic
  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStudents = filteredStudents.slice(startIndex, startIndex + itemsPerPage);

  const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Manage Enrolled Students</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-indigo-100">
              {students.length} students
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Register new trainees, audit department profiles, update contact details, and manage student enrollment records.
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-brand-600 text-white rounded-xl shadow-md hover:bg-brand-700 transition-colors cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add New Student</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between gap-4 mb-6">
        <div className="relative rounded-xl max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="Search student by name, email..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold uppercase">Department:</span>
          <select
            value={filterDept}
            onChange={(e) => { setFilterDept(e.target.value); setCurrentPage(1); }}
            className="text-xs border rounded-xl px-3 py-1.5 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200/60">
                  <th className="px-6 py-4">Student Name</th>
                  <th className="px-6 py-4">Email Address</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Specialization</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center font-display text-xs font-extrabold uppercase border border-brand-100 shrink-0">
                        {s.name.charAt(0)}
                      </div>
                      <span>{s.name}</span>
                      {s.status === 'Blocked' && (
                        <span className="bg-rose-100 text-rose-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded ml-2 uppercase shrink-0">
                          Blocked
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-600">{s.email}</td>
                    <td className="px-6 py-4 text-slate-600 font-medium">{s.profile?.department || 'N/A'}</td>
                    <td className="px-6 py-4 text-slate-500 font-medium">{s.profile?.specialization || 'General'}</td>
                    <td className="px-6 py-4 text-center flex justify-center items-center gap-2">
                      <button
                        onClick={() => openAssignCoursesModal(s)}
                        className="text-brand-600 hover:text-brand-800 hover:bg-brand-50 px-2 py-1.5 rounded-lg cursor-pointer transition-all flex items-center gap-1 border border-brand-100"
                        title="Assign Course"
                        id={`assign-course-btn-${s.id}`}
                      >
                        <BookOpen className="h-4.5 w-4.5" />
                        <span className="hidden sm:inline text-[10px] font-bold">Assign Course</span>
                      </button>
                      <button
                        onClick={() => openViewModal(s)}
                        className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 p-1.5 rounded-lg cursor-pointer transition-all"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openEditModal(s)}
                        className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-1.5 rounded-lg cursor-pointer transition-all"
                        title="Edit Student"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      {s.status === 'Blocked' ? (
                        <button
                          onClick={() => handleToggleBlock(s)}
                          className="text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 p-1.5 rounded-lg cursor-pointer transition-all"
                          title="Unblock Student"
                          id={`unblock-student-btn-${s.id}`}
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleBlock(s)}
                          className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-1.5 rounded-lg cursor-pointer transition-all"
                          title="Block Student"
                          id={`block-student-btn-${s.id}`}
                        >
                          <ShieldAlert className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => { setStudentToDelete(s); setShowDeleteConfirm(true); }}
                        className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer transition-all"
                        title="Delete Student"
                        id={`delete-student-btn-${s.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {paginatedStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-semibold">No students found matching filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 flex justify-between items-center bg-slate-50/50">
              <span className="text-xs text-slate-500 font-medium">
                Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, totalItems)} of {totalItems} students
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className="p-1.5 border rounded-lg hover:bg-white text-slate-600 disabled:opacity-50 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs px-3 font-semibold text-slate-700">Page {currentPage} of {totalPages}</span>
                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="p-1.5 border rounded-lg hover:bg-white text-slate-600 disabled:opacity-50 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- ADD MODAL --- */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Enroll New Student Account</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Full Name</label>
                    <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g., Anjali Gupta" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Email Address</label>
                    <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g., student@zentriya.com" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Department</label>
                    <input type="text" required value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g., Information Technology" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Specialization</label>
                    <input type="text" value={formData.specialization} onChange={(e) => setFormData({ ...formData, specialization: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g., MERN Stack" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Phone Number</label>
                    <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="+91 98765 XXXXX" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Default Password</label>
                    <input type="password" required value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Short Profile Bio</label>
                  <textarea value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} className="w-full border rounded-xl p-2.5 h-20" placeholder="Brief details about student's educational background..." />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer">Register Student</button>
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
                <h3 className="text-base font-bold text-slate-900 font-display">Edit Student Profile Details</h3>
                <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleEditStudent} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Full Name</label>
                    <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Email Address</label>
                    <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" />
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
                  <label className="block text-slate-700 font-medium mb-1">Student Bio</label>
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

      {/* --- VIEW MODAL --- */}
      <AnimatePresence>
        {showViewModal && selectedStudent && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Student Card Profile</h3>
                <button onClick={() => setShowViewModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              
              <div className="flex flex-col items-center py-4 text-center">
                <div className="h-16 w-16 rounded-full bg-brand-100 text-brand-800 font-bold font-display flex items-center justify-center text-xl uppercase border-2 border-white shadow">
                  {selectedStudent.name.charAt(0)}
                </div>
                <h4 className="text-base font-bold text-slate-900 font-display mt-3">{selectedStudent.name}</h4>
                <span className="text-[10px] bg-slate-100 text-slate-500 font-bold uppercase px-2 py-0.5 rounded-full mt-1">LMS student Node</span>
              </div>

              <div className="space-y-3 mt-4 text-xs border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="font-mono">{selectedStudent.email}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{selectedStudent.profile?.phone || 'No phone supplied'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <GraduationCap className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Department: <strong>{selectedStudent.profile?.department || 'General IT'}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Briefcase className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Track: <strong>{selectedStudent.profile?.specialization || 'Software Engineering'}</strong></span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mt-2">
                  <strong className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Biography</strong>
                  <p className="text-slate-600 italic leading-normal">
                    "{selectedStudent.profile?.bio || 'No profile biography shared.'}"
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-4 mt-3">
                  <strong className="block text-[10px] text-slate-400 uppercase font-bold mb-2 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-slate-500" /> Assigned Courses
                  </strong>
                  {selectedStudent.enrolledCourses && selectedStudent.enrolledCourses.length > 0 ? (
                    <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                      {selectedStudent.enrolledCourses.map((ec: any) => (
                        <div key={ec.id} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg border border-slate-100/60 text-[11px]">
                          <span className="font-bold text-slate-850 truncate pr-2">{ec.title}</span>
                          <span className="shrink-0 bg-brand-50 text-brand-700 border border-brand-100 font-extrabold px-1.5 py-0.5 rounded text-[9px] font-mono">
                            {ec.progressPercentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-dashed border-slate-150 text-center">
                      Not enrolled in any courses currently.
                    </div>
                  )}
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

      {/* --- ASSIGN COURSE MODAL --- */}
      <AnimatePresence>
        {showAssignModal && studentForAssignment && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-brand-600" />
                  <h3 className="text-base font-bold text-slate-900 font-display">Assign Courses</h3>
                </div>
                <button 
                  onClick={() => setShowAssignModal(false)} 
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-xs text-slate-600 leading-normal">
                  Assign one or multiple training courses to <strong className="text-slate-800">{studentForAssignment.name}</strong> ({studentForAssignment.email}). The student will immediately gain access to the selected courses in their dashboard.
                </p>
              </div>

              <div className="space-y-2 mb-6">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  Available Training Courses ({allCourses.length})
                </label>
                
                <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 p-1 bg-slate-50/50">
                  {allCourses.length > 0 ? (
                    allCourses.map((c) => {
                      const isSelected = selectedCoursesForAssignment.includes(c._id);
                      return (
                        <div 
                          key={c._id} 
                          onClick={() => toggleCourseSelection(c._id)}
                          className={`flex items-center justify-between p-3 cursor-pointer rounded-lg transition-colors ${
                            isSelected 
                              ? 'bg-brand-50 hover:bg-brand-100 border border-brand-100/30' 
                              : 'hover:bg-slate-100 bg-white border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 w-full font-sans">
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={() => {}} // toggled by parent div click
                              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4 shrink-0 cursor-pointer"
                            />
                            <div className="truncate pr-4 w-full">
                              <div className="font-bold text-slate-900 text-xs truncate">{c.title}</div>
                              <div className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                                Category: {c.category} • Instructor: {c.trainerName || 'Zentriya Trainer'}
                              </div>
                            </div>
                          </div>
                          
                          {isSelected && (
                            <span className="text-[9px] font-bold text-brand-700 bg-brand-100/80 px-2 py-0.5 rounded-full shrink-0">
                              Selected
                            </span>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-8 text-center text-slate-400 italic text-xs">
                      No training courses are available in the system.
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-100 text-xs">
                <span className="text-xs text-slate-500 font-medium">
                  {selectedCoursesForAssignment.length} course(s) selected
                </span>
                
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setShowAssignModal(false)} 
                    className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button" 
                    onClick={handleAssignCourses} 
                    disabled={assigning}
                    className="px-5 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 disabled:opacity-50 cursor-pointer text-xs shadow-sm flex items-center gap-1.5 transition-all"
                  >
                    {assigning ? (
                      <>
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div>
                        <span>Assigning...</span>
                      </>
                    ) : (
                      <>
                        <span>Save Assignment</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- DELETE CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showDeleteConfirm && studentToDelete && (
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
                <button onClick={() => { setShowDeleteConfirm(false); setStudentToDelete(null); }} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="py-2 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-600 mb-4 border border-rose-100">
                  <Trash2 className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">Are you sure you want to delete this student?</h4>
                <p className="text-xs text-slate-500 leading-normal">
                  You are about to delete <strong className="text-slate-800">{studentToDelete.name}</strong> ({studentToDelete.email}). 
                  This will remove their profile and safely delete related records including submissions, test results, attendance, and certificates. This action cannot be undone.
                </p>
              </div>
              <div className="flex justify-end gap-2.5 mt-6 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => { setShowDeleteConfirm(false); setStudentToDelete(null); }} 
                  className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer text-xs"
                  id="delete-cancel-btn"
                >
                  No
                </button>
                <button 
                  type="button" 
                  onClick={() => handleConfirmDelete(studentToDelete.id)} 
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
