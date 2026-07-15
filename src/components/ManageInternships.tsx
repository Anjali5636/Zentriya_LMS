import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit, Trash2, Eye, X, Briefcase, MapPin, DollarSign, Calendar, Users, 
  CheckCircle2, AlertCircle, Clock, FileSpreadsheet, Star, FileText, Globe, Award, Check, Play, BookOpen, Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ManageInternshipsProps {
  token: string;
}

type SubTab = 'postings' | 'applications' | 'cohort' | 'export';

export default function ManageInternships({ token }: ManageInternshipsProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('postings');
  const [internships, setInternships] = useState<any[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Progress tracking state
  const [selectedCohortId, setSelectedCohortId] = useState<string>('');
  const [cohortProgress, setCohortProgress] = useState<any[]>([]);
  const [loadingCohort, setLoadingCohort] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedInternship, setSelectedInternship] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [internshipToDelete, setInternshipToDelete] = useState<any>(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    companyName: '',
    duration: '3 Months',
    stipend: '₹15,000 / month',
    location: 'Remote',
    status: 'Draft',
    startDate: '',
    endDate: '',
    requiredSkills: '',
    department: 'Software Engineering',
    technologies: '',
    mentorId: '',
    mode: 'Online' as 'Online' | 'Offline' | 'Hybrid',
    maxStudents: 10,
    coverImage: '',
    descriptionPdf: ''
  });

  const headers = { 
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}` 
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [internRes, usersRes, appRes] = await Promise.all([
        fetch('/api/internships', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/internships-applications', { headers })
      ]);

      if (internRes.ok) {
        const list = await internRes.json();
        setInternships(list);
        if (list.length > 0 && !selectedCohortId) {
          setSelectedCohortId(list[0]._id);
        }
      }
      if (usersRes.ok) {
        const usersList = await usersRes.json();
        setTrainers(usersList.filter((u: any) => u.role === 'trainer'));
        setStudents(usersList.filter((u: any) => u.role === 'student'));
      }
      if (appRes.ok) {
        setApplications(await appRes.json());
      }
    } catch (err) {
      console.error('Error fetching internships:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCohortProgress = async (cohortId: string) => {
    if (!cohortId) return;
    setLoadingCohort(true);
    try {
      const res = await fetch(`/api/internships/${cohortId}/progress-records`, { headers });
      if (res.ok) {
        setCohortProgress(await res.json());
      }
    } catch (e) {
      console.error('Error fetching cohort progress:', e);
    } finally {
      setLoadingCohort(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  useEffect(() => {
    if (selectedCohortId) {
      fetchCohortProgress(selectedCohortId);
    }
  }, [selectedCohortId]);

  // Create Internship
  const handleCreateInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        requiredSkills: formData.requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
        technologies: formData.technologies.split(',').map(t => t.trim()).filter(Boolean),
        maxStudents: Number(formData.maxStudents)
      };

      const res = await fetch('/api/internships', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowAddModal(false);
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || 'Error creating internship posting.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Edit Internship
  const handleEditInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInternship) return;
    try {
      const payload = {
        ...formData,
        requiredSkills: formData.requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
        technologies: formData.technologies.split(',').map(t => t.trim()).filter(Boolean),
        maxStudents: Number(formData.maxStudents)
      };

      const res = await fetch(`/api/internships/${selectedInternship._id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowEditModal(false);
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || 'Error updating internship.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Internship Trigger
  const handleDeleteInternship = (internship: any) => {
    setInternshipToDelete(internship);
    setShowDeleteConfirm(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/internships/${id}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        alert('Internship deleted successfully!');
        setShowDeleteConfirm(false);
        setInternshipToDelete(null);
        // Reset selectedCohortId if we deleted the selected cohort
        if (selectedCohortId === id) {
          setSelectedCohortId('');
        }
        fetchData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || 'Error deleting internship.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error occurred while deleting internship.');
    }
  };

  // Toggle publish/draft
  const handleTogglePublish = async (id: string) => {
    try {
      const res = await fetch(`/api/internships/${id}/publish`, {
        method: 'POST',
        headers
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Process student application status
  const handleApplicationStatus = async (appId: string, status: 'Approved' | 'Rejected') => {
    try {
      const res = await fetch(`/api/internships-applications/${appId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        alert(`Application successfully ${status === 'Approved' ? 'approved (offer letter generated)' : 'rejected'}. Student notified.`);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update application.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Issue Completion Certificate
  const handleIssueCertificate = async (internshipId: string, studentId: string) => {
    if (!confirm('Are you sure you want to issue the completion certificate? This will mark the internship as completed and lock progress.')) return;
    try {
      const res = await fetch(`/api/internships/${internshipId}/students/${studentId}/certificate`, {
        method: 'POST',
        headers
      });
      if (res.ok) {
        alert('Certificate issued successfully! The student can now download the certificate as a PDF.');
        fetchData();
        if (selectedCohortId) {
          fetchCohortProgress(selectedCohortId);
        }
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to issue certificate.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditModal = (intern: any) => {
    setSelectedInternship(intern);
    setFormData({
      title: intern.title || '',
      description: intern.description || '',
      companyName: intern.companyName || '',
      duration: intern.duration || '3 Months',
      stipend: intern.stipend || '₹15,000 / month',
      location: intern.location || 'Remote',
      status: intern.status || 'Draft',
      startDate: intern.startDate ? intern.startDate.substring(0, 10) : '',
      endDate: intern.endDate ? intern.endDate.substring(0, 10) : '',
      requiredSkills: Array.isArray(intern.requiredSkills) ? intern.requiredSkills.join(', ') : '',
      department: intern.department || 'Software Engineering',
      technologies: Array.isArray(intern.technologies) ? intern.technologies.join(', ') : '',
      mentorId: intern.mentorId || '',
      mode: intern.mode || 'Online',
      maxStudents: intern.maxStudents || 10,
      coverImage: intern.coverImage || '',
      descriptionPdf: intern.descriptionPdf || ''
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      companyName: '',
      duration: '3 Months',
      stipend: '₹15,000 / month',
      location: 'Remote',
      status: 'Draft',
      startDate: '',
      endDate: '',
      requiredSkills: '',
      department: 'Software Engineering',
      technologies: '',
      mentorId: '',
      mode: 'Online',
      maxStudents: 10,
      coverImage: '',
      descriptionPdf: ''
    });
    setSelectedInternship(null);
  };

  const handleExportCSV = async () => {
    try {
      const res = await fetch('/api/internships-reports/export', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || 'Error exporting CSV.');
        return;
      }
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', 'Zentriya_Internship_Report.csv');
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading CSV:', err);
      alert('Network error occurred during export.');
    }
  };

  const filteredInternships = internships.filter(i => 
    i.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.department && i.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-100 font-sans" id="admin-internships-view">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2 font-display">
            <Briefcase className="h-6 w-6 text-indigo-600" />
            <span>Enterprise Internship Matrix</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-indigo-100">
              Sprint 6 Active
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Post placement cohorts, select mentors, approve trainees, monitor technical progress logs, and award professional credentials.
          </p>
        </div>

        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Post Internship Offer</span>
        </button>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 mb-6 gap-2 bg-white p-1 rounded-xl shadow-sm max-w-2xl select-none">
        <button
          onClick={() => setActiveSubTab('postings')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'postings'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" />
          <span>Posting Board ({internships.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('applications')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'applications'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Review Desk ({applications.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('cohort')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'cohort'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Cohort Progress Hub</span>
        </button>
        <button
          onClick={() => setActiveSubTab('export')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'export'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Data Export</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white rounded-3xl shadow-sm border border-slate-100">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <div>
          {/* TAB 1: POSTINGS BOARD */}
          {activeSubTab === 'postings' && (
            <div className="space-y-6">
              {/* Filter and Search */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                <div className="relative rounded-xl max-w-md w-full">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search postings by role, partner, department..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50"
                  />
                </div>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredInternships.map((intern) => {
                  const applicantCount = intern.applicants?.length || 0;
                  const isDraft = intern.status === 'Draft';
                  
                  return (
                    <div key={intern._id} className="bg-white rounded-3xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow relative">
                      {/* Cover Image Banner */}
                      <div className="h-32 w-full relative bg-slate-900">
                        <img 
                          src={intern.coverImage || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=500&auto=format&fit=crop&q=60'} 
                          alt={intern.title}
                          className="w-full h-full object-cover opacity-60"
                        />
                        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-[10px] px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-slate-900 shadow-sm">
                          {intern.department || 'General IT'}
                        </div>
                        <div className="absolute top-3 right-3 flex gap-1">
                          <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full shadow-sm text-white ${
                            isDraft ? 'bg-slate-500' : 'bg-emerald-600'
                          }`}>
                            {intern.status}
                          </span>
                          <span className="text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full shadow-sm bg-indigo-600 text-white">
                            {intern.mode || 'Online'}
                          </span>
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-brand-600 text-[10px] font-extrabold uppercase tracking-wide block mb-1">
                            {intern.companyName}
                          </span>
                          <h3 className="font-extrabold text-slate-900 text-sm mb-1.5 leading-snug line-clamp-1">{intern.title}</h3>
                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed mb-4">{intern.description}</p>

                          {/* Technologies */}
                          {intern.technologies && intern.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-4">
                              {intern.technologies.map((tech: string, sIdx: number) => (
                                <span key={sIdx} className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[9px] font-semibold border border-slate-200/50">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Detail bento row */}
                          <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-4">
                            <span className="flex items-center gap-1 truncate"><MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {intern.location}</span>
                            <span className="flex items-center gap-1 truncate"><DollarSign className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {intern.stipend}</span>
                            <span className="flex items-center gap-1 truncate"><Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {intern.duration}</span>
                            <span className="flex items-center gap-1 text-brand-600 font-bold"><Users className="h-3.5 w-3.5 shrink-0" /> {applicantCount} Applicants</span>
                          </div>

                          {/* Mentor Assignment */}
                          <div className="text-[10px] text-slate-500 font-medium mb-4 flex items-center gap-1 bg-indigo-50/50 p-2 rounded-lg border border-indigo-100/30">
                            <span className="font-bold text-slate-700">Assigned Mentor:</span>
                            <span className="text-indigo-700 font-bold">{intern.mentorName || 'No Mentor Assigned'}</span>
                          </div>
                        </div>

                        {/* Actions block */}
                        <div className="flex justify-between items-center border-t border-slate-100 pt-3 mt-auto">
                          <button
                            onClick={() => handleTogglePublish(intern._id)}
                            className={`text-[10px] font-extrabold uppercase px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                              isDraft 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100' 
                                : 'bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100'
                            }`}
                          >
                            <Play className="h-3 w-3" />
                            <span>{isDraft ? 'Publish Posting' : 'Revert to Draft'}</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button onClick={() => openEditModal(intern)} className="text-amber-600 hover:text-amber-800 p-2 rounded-xl hover:bg-amber-50 cursor-pointer transition-colors" title="Edit Posting"><Edit className="h-4 w-4" /></button>
                            <button onClick={() => handleDeleteInternship(intern)} className="text-rose-600 hover:text-rose-800 p-2 rounded-xl hover:bg-rose-50 cursor-pointer transition-colors" title="Delete Posting"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredInternships.length === 0 && (
                  <div className="col-span-full py-16 bg-white rounded-3xl border border-dashed border-slate-300 text-center text-slate-500 font-semibold flex flex-col items-center justify-center gap-2">
                    <Briefcase className="h-10 w-10 text-slate-300" />
                    <span>No internship postings matching your filters.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: APPLICATIONS REVIEW DESK */}
          {activeSubTab === 'applications' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-900 font-display">Trainee Application Registrar</h3>
                <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full">
                  {applications.length} Candidates Submitted
                </span>
              </div>

              <div className="divide-y divide-slate-100 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="text-[10px] uppercase font-bold text-slate-400 bg-slate-50 select-none">
                      <th className="px-6 py-4">Trainee Profile</th>
                      <th className="px-6 py-4">Opportunity</th>
                      <th className="px-6 py-4">Timeline Details</th>
                      <th className="px-6 py-4">Current Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {applications.map((app) => {
                      const isPending = app.status === 'Pending';
                      
                      return (
                        <tr key={app._id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <strong className="text-slate-900 font-bold text-sm">{app.studentName || 'Trainee Student'}</strong>
                              <span className="text-[10px] text-slate-400 font-mono mt-0.5">{app.studentEmail}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-800">{app.internshipTitle}</span>
                              <span className="text-[10px] text-indigo-600 font-semibold">{app.internshipCompany}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-medium text-slate-600 block">{app.startDate} to {app.endDate}</span>
                            <span className="text-[10px] text-slate-400">Seats setup: {app.internshipMentorName ? `Mentor: ${app.internshipMentorName}` : 'No Mentor'}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase border inline-flex items-center gap-1 ${
                              app.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                              app.status === 'Approved' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                              app.status === 'In Progress' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                              app.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                              'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                              <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
                              <span>{app.status}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {isPending ? (
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => handleApplicationStatus(app._id, 'Approved')}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] rounded-lg uppercase transition-colors cursor-pointer flex items-center gap-0.5 shadow-sm"
                                >
                                  <Check className="h-3 w-3 stroke-[3]" /> Approve
                                </button>
                                <button
                                  onClick={() => handleApplicationStatus(app._id, 'Rejected')}
                                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 font-bold text-[10px] rounded-lg uppercase transition-all cursor-pointer"
                                >
                                  Decline
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">Processed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {applications.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400 font-semibold bg-slate-50/20">
                          No cohort applications logged in system database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: COHORT PROGRESS HUB */}
          {activeSubTab === 'cohort' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Cohort Selector Panel */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 lg:col-span-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 font-display">
                  Select active cohort
                </h3>
                <div className="space-y-2">
                  {internships.map((intern) => {
                    const isSelected = selectedCohortId === intern._id;
                    return (
                      <button
                        key={intern._id}
                        onClick={() => setSelectedCohortId(intern._id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex justify-between items-center ${
                          isSelected
                            ? 'bg-brand-50/50 border-brand-300 shadow-sm text-slate-900'
                            : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <strong className="block text-xs font-extrabold font-display leading-tight">{intern.title}</strong>
                          <span className="text-[10px] text-slate-400 block mt-0.5">{intern.companyName} &bull; {intern.duration}</span>
                        </div>
                        <span className="h-5 w-5 bg-indigo-50 text-indigo-700 rounded-full flex items-center justify-center text-[10px] font-bold">
                          {intern.applicants?.length || 0}
                        </span>
                      </button>
                    );
                  })}
                  {internships.length === 0 && (
                    <div className="text-center py-12 text-slate-400 text-xs font-medium">
                      No active internship courses logged.
                    </div>
                  )}
                </div>
              </div>

              {/* Progress Detail Monitor */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 lg:col-span-2 overflow-hidden flex flex-col min-h-[450px]">
                <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 font-display">Trainee Progress Tracker</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">Performance index calculated using real-time task submissions, feedback rating, and completion rules.</p>
                  </div>
                </div>

                {loadingCohort ? (
                  <div className="flex-1 flex justify-center items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {cohortProgress.map((record) => {
                      const completed = record.completionStatus === 'Completed';
                      return (
                        <div key={record._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/30">
                          <div className="flex-1 space-y-3.5">
                            <div className="flex justify-between items-start">
                              <div>
                                <strong className="text-slate-900 block font-bold text-sm leading-none">{record.studentName}</strong>
                                <span className="text-[10px] text-slate-400 font-mono block mt-1">{record.studentEmail}</span>
                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold border border-indigo-100/50">
                                    {record.internshipName}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-semibold">
                                    Mentor: <span className="text-slate-700 font-bold">{record.mentorName}</span>
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                                  completed ? 'bg-emerald-100 text-emerald-800' : 'bg-brand-50 text-brand-700'
                                }`}>
                                  {record.completionStatus}
                                </span>
                                {record.lastUpdatedTime && (
                                  <span className="text-[8px] text-slate-400 flex items-center gap-1 font-semibold">
                                    <Clock className="h-2.5 w-2.5 shrink-0" />
                                    <span>Last Updated: {new Date(record.lastUpdatedTime).toLocaleString()}</span>
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Metrics indicators (Total Assigned, Completed, Pending, Avg Marks, Rating, Certificate) */}
                            <div className="grid grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center text-[10px]">
                              <div>
                                <span className="text-slate-400 font-semibold uppercase text-[8px] block">Assigned Tasks</span>
                                <strong className="text-slate-700 font-bold">{record.totalTasks || 0}</strong>
                              </div>
                              <div>
                                <span className="text-slate-400 font-semibold uppercase text-[8px] block">Tasks Done / Pending</span>
                                <strong className="text-slate-700 font-bold">{record.completedTasks || 0}</strong>
                                <span className="text-[9px] text-slate-400 font-medium block">({record.pendingTasks || 0} left)</span>
                              </div>
                              <div>
                                <span className="text-slate-400 font-semibold uppercase text-[8px] block">Average Marks</span>
                                <strong className="text-slate-700 font-bold">{record.averageMarks !== undefined ? record.averageMarks : 0}</strong>
                              </div>
                              <div>
                                <span className="text-slate-400 font-semibold uppercase text-[8px] block">Mentor Rating / Cert</span>
                                <strong className="text-slate-700 font-bold flex items-center justify-center gap-0.5 mt-0.5">
                                  <Star className="h-3 w-3 text-amber-500 fill-amber-500" /> {record.mentorRating || 0}/5
                                </strong>
                                <span className={`inline-block text-[8px] font-bold px-1 rounded mt-0.5 ${
                                  record.certificateStatus === 'Issued' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  Cert: {record.certificateStatus || 'Pending'}
                                </span>
                              </div>
                            </div>

                            {/* Overall Progress state bar */}
                            <div>
                              <div className="flex justify-between items-center text-[10px] font-semibold text-slate-500 mb-1">
                                <span>Overall Progress</span>
                                <span className="text-slate-800 font-bold">{record.overallProgress}%</span>
                              </div>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div 
                                  className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                                  style={{ width: `${record.overallProgress}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 flex md:flex-col items-end gap-2 justify-between border-t border-slate-50 pt-3 md:border-none md:pt-0">
                            {completed ? (
                              <div className="bg-slate-100 text-slate-600 font-bold px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1.5 select-none border border-slate-200">
                                <Award className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Certificate Issued</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleIssueCertificate(record.internshipId, record.studentId)}
                                className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold px-4 py-2 rounded-xl text-[10px] uppercase cursor-pointer flex items-center gap-1 shadow-sm transition-colors"
                              >
                                <Award className="h-3.5 w-3.5 stroke-[2.5]" /> Issue Certificate
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {cohortProgress.length === 0 && (
                      <div className="flex-1 flex flex-col justify-center items-center text-slate-400 p-8 text-center py-20 gap-2">
                        <Users className="h-8 w-8 text-slate-300" />
                        <span>No active cohort progress available.</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: DATA EXPORT */}
          {activeSubTab === 'export' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8 text-center max-w-2xl mx-auto my-6 space-y-6">
              <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
                <FileSpreadsheet className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-display">Trainee Database Export Service</h3>
                <p className="text-xs text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
                  Export complete student records, active internship slots, company listings, work timelines, and credential IDs to an offline spreadsheet format (CSV).
                </p>
              </div>
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Export Application Logs (CSV)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* --- ADD MODAL --- */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">Post New Placement Opportunity</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Create a new corporate cohort placement for trainees</p>
                </div>
                <button onClick={() => { setShowAddModal(false); resetForm(); }} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleCreateInternship} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Company Partner</label>
                    <input type="text" required value={formData.companyName} onChange={(e) => setFormData({ ...formData, companyName: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50" placeholder="e.g., Tech Mahindra" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Placement Title</label>
                    <input type="text" required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50" placeholder="e.g., Junior React Developer" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Detailed Description & Criteria</label>
                  <textarea required value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 bg-slate-50" placeholder="Scope of internship, required skill benchmarks, shift timings..." />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Department</label>
                    <select value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Software Engineering">Software Engineering</option>
                      <option value="QA Testing & Automation">QA Testing & Automation</option>
                      <option value="Data Science & ML">Data Science & ML</option>
                      <option value="Cloud DevOps">Cloud DevOps</option>
                      <option value="Cyber Security">Cyber Security</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Technologies (Comma separated)</label>
                    <input type="text" value={formData.technologies} onChange={(e) => setFormData({ ...formData, technologies: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" placeholder="e.g., React, TypeScript, Tailwind" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Working Mode</label>
                    <select value={formData.mode} onChange={(e) => setFormData({ ...formData, mode: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Online">Online / Remote</option>
                      <option value="Offline">Offline / In-Office</option>
                      <option value="Hybrid">Hybrid Mode</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Location</label>
                    <input type="text" required value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" placeholder="e.g., Remote / Hyderabad" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Stipend Details</label>
                    <input type="text" value={formData.stipend} onChange={(e) => setFormData({ ...formData, stipend: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" placeholder="e.g., ₹20,000 / Month" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Duration</label>
                    <input type="text" required value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" placeholder="e.g., 6 Months" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Start Date</label>
                    <input type="date" required value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">End Date</label>
                    <input type="date" required value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Max Intake Seats</label>
                    <input type="number" required value={formData.maxStudents} onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Assign Mentor / Trainer</label>
                    <select value={formData.mentorId} onChange={(e) => setFormData({ ...formData, mentorId: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="">Select Mentor</option>
                      {trainers.map((tr) => (
                        <option key={tr.id} value={tr.id}>{tr.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Initial Status</label>
                    <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Draft">Draft Mode</option>
                      <option value="Published">Published Active</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Required Skills (Comma separated)</label>
                    <input type="text" value={formData.requiredSkills} onChange={(e) => setFormData({ ...formData, requiredSkills: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" placeholder="e.g., CSS3, JavaScript, Git" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Cover Image URL (Optional)</label>
                    <input type="text" value={formData.coverImage} onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" placeholder="https://unsplash..." />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => { setShowAddModal(false); resetForm(); }} className="px-4 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold cursor-pointer">Post Offer</button>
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
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">Edit Internship Posting</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Update placement cohort details</p>
                </div>
                <button onClick={() => { setShowEditModal(false); resetForm(); }} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleEditInternship} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Company Partner</label>
                    <input type="text" required value={formData.companyName} onChange={(e) => setFormData({ ...formData, companyName: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Placement Title</label>
                    <input type="text" required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Detailed Description & Criteria</label>
                  <textarea required value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 bg-slate-50" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Department</label>
                    <select value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Software Engineering">Software Engineering</option>
                      <option value="QA Testing & Automation">QA Testing & Automation</option>
                      <option value="Data Science & ML">Data Science & ML</option>
                      <option value="Cloud DevOps">Cloud DevOps</option>
                      <option value="Cyber Security">Cyber Security</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Technologies (Comma separated)</label>
                    <input type="text" value={formData.technologies} onChange={(e) => setFormData({ ...formData, technologies: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Working Mode</label>
                    <select value={formData.mode} onChange={(e) => setFormData({ ...formData, mode: e.target.value as any })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Online">Online / Remote</option>
                      <option value="Offline">Offline / In-Office</option>
                      <option value="Hybrid">Hybrid Mode</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Location</label>
                    <input type="text" required value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Stipend Details</label>
                    <input type="text" value={formData.stipend} onChange={(e) => setFormData({ ...formData, stipend: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Duration</label>
                    <input type="text" required value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Start Date</label>
                    <input type="date" required value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">End Date</label>
                    <input type="date" required value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Max Intake Seats</label>
                    <input type="number" required value={formData.maxStudents} onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Assign Mentor / Trainer</label>
                    <select value={formData.mentorId} onChange={(e) => setFormData({ ...formData, mentorId: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="">Select Mentor</option>
                      {trainers.map((tr) => (
                        <option key={tr.id} value={tr.id}>{tr.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Hiring Status</label>
                    <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50">
                      <option value="Draft">Draft Mode</option>
                      <option value="Published">Published Active</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Required Skills (Comma separated)</label>
                    <input type="text" value={formData.requiredSkills} onChange={(e) => setFormData({ ...formData, requiredSkills: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Cover Image URL (Optional)</label>
                    <input type="text" value={formData.coverImage} onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => { setShowEditModal(false); resetForm(); }} className="px-4 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold cursor-pointer">Save Changes</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- DELETE CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showDeleteConfirm && internshipToDelete && (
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
                <button onClick={() => { setShowDeleteConfirm(false); setInternshipToDelete(null); }} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="py-2 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-600 mb-4 border border-rose-100">
                  <Trash2 className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">Are you sure you want to delete this internship?</h4>
                <p className="text-xs text-slate-500 leading-normal">
                  You are about to delete <strong className="text-slate-800">{internshipToDelete.title}</strong> by <strong className="text-slate-800">{internshipToDelete.companyName}</strong>. 
                  This will clean up all associated tasks, submissions, progresses, and applications permanently. This action cannot be undone.
                </p>
              </div>
              <div className="flex justify-end gap-2.5 mt-6 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => { setShowDeleteConfirm(false); setInternshipToDelete(null); }} 
                  className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer text-xs"
                  id="delete-cancel-btn"
                >
                  No
                </button>
                <button 
                  type="button" 
                  onClick={() => handleConfirmDelete(internshipToDelete._id)} 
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
