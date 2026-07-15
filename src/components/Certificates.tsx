import React, { useState, useEffect } from 'react';
import { 
  Award, Search, Plus, Eye, CheckCircle, FileBadge, Calendar, X, Mail, 
  GraduationCap, ShieldCheck, ShieldAlert, FileDown, RefreshCw, Trash2, 
  CheckSquare, Video, ClipboardCheck, Clock, Users, ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CertificateModal from './CertificateModal';

interface CertificatesProps {
  token: string;
}

export default function Certificates({ token }: CertificatesProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Tabs: 'issued' | 'audit'
  const [activeSubTab, setActiveSubTab] = useState<'issued' | 'audit'>('issued');

  // Search & Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStudentId, setFilterStudentId] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Modals / Overlays
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [selectedCertForView, setSelectedCertForView] = useState<any>(null);

  // Issue Certificate Form State
  const [formData, setFormData] = useState({
    studentId: '',
    courseId: '',
    grade: 'A'
  });

  // Delete confirmation modal states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [certificateToDelete, setCertificateToDelete] = useState<any | null>(null);

  // Eligibility Audit States (for interactive auditing tab)
  const [auditCourseId, setAuditCourseId] = useState('');
  const [auditStudentId, setAuditStudentId] = useState('');
  const [auditResult, setAuditResult] = useState<any>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = async (certificateId: string) => {
    setDownloadingId(certificateId);
    try {
      const response = await fetch(`/api/certificates/${certificateId}/download`);
      if (!response.ok) {
        throw new Error('Failed to download certificate');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Zentriya_Certificate_${certificateId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading certificate:', err);
    } finally {
      setDownloadingId(null);
    }
  };

  const headers = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [userRes, certsRes, coursesRes, usersRes] = await Promise.all([
        fetch('/api/auth/me', { headers }),
        fetch('/api/certificates', { headers }),
        fetch('/api/courses', { headers }),
        fetch('/api/users', { headers })
      ]);

      if (userRes.ok) setCurrentUser(await userRes.json());
      if (certsRes.ok) setCertificates(await certsRes.json());
      if (coursesRes.ok) setCourses(await coursesRes.json());
      if (usersRes.ok) {
        const list = await usersRes.json();
        setStudents(list.filter((u: any) => u.role === 'student'));
      }
    } catch (err) {
      console.error('Error fetching certificates data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Run student eligibility check for the audit tab
  const handleCheckEligibility = async () => {
    if (!auditStudentId || !auditCourseId) return;
    setAuditLoading(true);
    try {
      const res = await fetch(`/api/certificates/eligibility?studentId=${auditStudentId}&courseId=${auditCourseId}`, { headers });
      if (res.ok) {
        setAuditResult(await res.json());
      } else {
        const err = await res.json();
        alert(err.message || 'Error checking eligibility');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    if (auditStudentId && auditCourseId) {
      handleCheckEligibility();
    } else {
      setAuditResult(null);
    }
  }, [auditStudentId, auditCourseId]);

  // Handle Certificate manual Issuance
  const handleIssueCertificate = async (e?: React.FormEvent, customData?: any) => {
    if (e) e.preventDefault();
    const dataToSend = customData || formData;

    if (!dataToSend.studentId || !dataToSend.courseId || !dataToSend.grade) {
      alert('Please fill out all required parameters.');
      return;
    }

    try {
      const res = await fetch('/api/certificates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(dataToSend)
      });

      if (res.ok) {
        setShowIssueModal(false);
        setFormData({ studentId: '', courseId: '', grade: 'A' });
        // Reset audit selection if we used it
        if (customData) {
          setAuditCourseId('');
          setAuditStudentId('');
          setAuditResult(null);
        }
        await fetchData();
        alert('Academic certificate has been successfully compiled, sealed, and generated!');
      } else {
        const errData = await res.json();
        alert(errData.message || 'Error compiling certificate');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Revoke certificate (Admin only)
  const handleRevoke = async (certId: string) => {
    if (!window.confirm('CRITICAL ACTION REQUIRED: Are you absolutely sure you want to revoke this certificate? This action is irreversible and will invalidate the public verification lookup.')) {
      return;
    }

    try {
      const res = await fetch(`/api/certificates/${certId}/revoke`, {
        method: 'POST',
        headers
      });

      if (res.ok) {
        fetchData();
        alert('Certificate status successfully updated to REVOKED.');
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to revoke certificate');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete certificate trigger (Admin only)
  const handleDeleteClick = (cert: any) => {
    console.log('Delete button clicked');
    console.log('Certificate ID:', cert._id);
    setCertificateToDelete(cert);
    setShowDeleteConfirm(true);
    console.log('Confirmation dialog opened');
  };

  const handleDeleteConfirm = async (confirmed: boolean) => {
    console.log('User clicked', confirmed ? 'Yes' : 'No');
    console.log('Confirmation value:', confirmed);
    
    if (!confirmed) {
      setShowDeleteConfirm(false);
      setCertificateToDelete(null);
      return;
    }

    if (!certificateToDelete) return;

    const certId = certificateToDelete._id;
    console.log('DELETE API called');
    try {
      const res = await fetch(`/api/certificates/${certId}`, {
        method: 'DELETE',
        headers
      });
      console.log('DELETE API response');

      if (res.ok) {
        setCertificates(prev => prev.filter(c => c._id !== certId && c.certificateId !== certId));
        alert('Certificate deleted successfully.');
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete certificate');
      }
    } catch (err) {
      console.error('Error deleting certificate:', err);
    } finally {
      setShowDeleteConfirm(false);
      setCertificateToDelete(null);
    }
  };

  // Regenerate certificate (Admin or Course Trainer)
  const handleRegenerate = async (certId: string) => {
    if (!window.confirm('Are you sure you want to regenerate this certificate? This will seal it with today\'s timestamp and reset its status to Active.')) {
      return;
    }

    try {
      const res = await fetch(`/api/certificates/${certId}/regenerate`, {
        method: 'POST',
        headers
      });

      if (res.ok) {
        fetchData();
        alert('Certificate successfully regenerated with updated security seal!');
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to regenerate certificate');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveCertificate = async (id: string) => {
    try {
      const res = await fetch(`/api/certificates/${id}/approve`, {
        method: 'POST',
        headers
      });
      if (res.ok) {
        alert('Certificate successfully approved and made available to the student!');
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to approve certificate');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Export CSV Action
  const handleExportCSV = async () => {
    try {
      const res = await fetch('/api/certificates/export', { headers });
      if (!res.ok) {
        let errMsg = 'Failed to export CSV report';
        try {
          const errData = await res.json();
          errMsg = errData.message || errMsg;
        } catch {}
        alert(errMsg);
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'certificates_report.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('An unexpected error occurred while exporting the CSV.');
    }
  };

  // Filter certificates
  const filteredCerts = certificates.filter(c => {
    const matchesSearch = 
      c.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.courseTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.certificateId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.verificationCode?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStudent = filterStudentId ? c.studentId === filterStudentId : true;
    const matchesCourse = filterCourseId ? c.courseId === filterCourseId : true;
    const matchesStatus = filterStatus ? (c.status || 'Active') === filterStatus : true;
    const matchesDate = filterDate ? (c.issueDate || c.issuedAt).startsWith(filterDate) : true;

    return matchesSearch && matchesStudent && matchesCourse && matchesStatus && matchesDate;
  });

  // Calculate statistics
  const activeCerts = certificates.filter(c => (c.status || 'Active') === 'Active');
  const revokedCerts = certificates.filter(c => c.status === 'Revoked');
  const issuedToday = certificates.filter(c => {
    const today = new Date().toISOString().split('T')[0];
    return (c.issueDate || c.issuedAt).startsWith(today);
  }).length;

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="certificates-management-view">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Enterprise Certificate Management</span>
            <span className="text-xs bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-brand-100">
              ISO Certified Registry
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor eligibility guidelines, verify academic compliance requirements, and issue cryptographic certifications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowIssueModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-brand-600 text-white rounded-xl shadow-md hover:bg-brand-700 transition-colors cursor-pointer"
          >
            <Award className="h-4 w-4" />
            <span>Manually Issue Certificate</span>
          </button>
        </div>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Certificates</span>
            <strong className="text-2xl font-bold text-slate-900 mt-1 block">{certificates.length}</strong>
            <span className="text-[10px] text-emerald-600 font-bold block mt-1">✓ {activeCerts.length} active credentials</span>
          </div>
          <div className="bg-brand-50 p-3 rounded-xl border border-brand-100 text-brand-600 shrink-0">
            <Award className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Generated Today</span>
            <strong className="text-2xl font-bold text-slate-900 mt-1 block">{issuedToday}</strong>
            <span className="text-[10px] text-indigo-600 font-bold block mt-1">Live synchronizations</span>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100 text-indigo-600 shrink-0">
            <CheckCircle className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Revoked Records</span>
            <strong className="text-2xl font-bold text-slate-900 mt-1 block">{revokedCerts.length}</strong>
            <span className="text-[10px] text-rose-500 font-bold block mt-1">✗ Compliance invalidations</span>
          </div>
          <div className="bg-rose-50 p-3 rounded-xl border border-rose-100 text-rose-600 shrink-0">
            <ShieldAlert className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Verification Node</span>
            <strong className="text-sm font-bold text-slate-900 mt-1 block">ZENTRIYA-LIVE</strong>
            <span className="text-[10px] text-slate-500 font-bold block mt-1">● Secure SSL verification</span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 text-emerald-600 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Sub tabs */}
      <div className="flex border-b border-slate-250 mb-6">
        <button
          onClick={() => setActiveSubTab('issued')}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-all cursor-pointer ${
            activeSubTab === 'issued'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Issued Credentials Registry ({filteredCerts.length})
        </button>
        <button
          onClick={() => setActiveSubTab('audit')}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-all cursor-pointer ${
            activeSubTab === 'audit'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          🔍 Graduate Eligibility Audit Tool
        </button>
        {currentUser?.role === 'admin' && (
          <button
            onClick={() => setActiveSubTab('approvals')}
            className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-all cursor-pointer ${
              activeSubTab === 'approvals'
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            📋 Workshop Approvals ({certificates.filter(c => c.status === 'Pending Approval').length})
          </button>
        )}
      </div>

      {activeSubTab === 'issued' && (
        <div className="space-y-4">
          {/* Filtering Controls */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-150 grid grid-cols-1 md:grid-cols-5 gap-3">
            {/* Search */}
            <div className="relative rounded-xl col-span-1 md:col-span-2">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="Search by student, course, ID or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs text-slate-900 border border-slate-200 pl-9 pr-4 py-2 rounded-xl bg-slate-50"
              />
            </div>

            {/* Student selection filter */}
            <select
              value={filterStudentId}
              onChange={(e) => setFilterStudentId(e.target.value)}
              className="border border-slate-200 text-xs rounded-xl p-2 bg-slate-50 font-medium"
            >
              <option value="">All Students</option>
              {students.map(s => (
                <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
              ))}
            </select>

            {/* Course selection filter */}
            <select
              value={filterCourseId}
              onChange={(e) => setFilterCourseId(e.target.value)}
              className="border border-slate-200 text-xs rounded-xl p-2 bg-slate-50 font-medium"
            >
              <option value="">All Courses</option>
              {courses.map(c => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>

            {/* Status selection filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-200 text-xs rounded-xl p-2 bg-slate-50 font-medium"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Revoked">Revoked</option>
            </select>
          </div>

          {/* Roster table */}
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
                      <th className="px-6 py-4">Certificate ID</th>
                      <th className="px-6 py-4">Student Name</th>
                      <th className="px-6 py-4">Course</th>
                      <th className="px-6 py-4">Verification Code</th>
                      <th className="px-6 py-4 text-center">Grade</th>
                      <th className="px-6 py-4">Issued At</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCerts.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-brand-600">{c.certificateId}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-display text-[10px] font-bold uppercase shrink-0">
                              {c.studentName?.charAt(0)}
                            </div>
                            <div>
                              <span>{c.studentName}</span>
                              <span className="block text-[9px] text-slate-400 font-mono mt-0.5">{c.studentEmail}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-700 font-semibold">{c.courseTitle}</td>
                        <td className="px-6 py-4 font-mono text-slate-500 font-bold">{c.verificationCode || 'N/A'}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-amber-50 border border-amber-200 text-amber-700 font-bold px-2 py-0.5 rounded-md font-mono">
                            {c.grade}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-400">
                          {new Date(c.issueDate || c.issuedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            (c.status || 'Active') === 'Active' 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {c.status || 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedCertForView(c)}
                              title="Preview gold credential"
                              className="text-brand-600 hover:text-brand-800 hover:bg-brand-50 p-1.5 rounded-lg border border-brand-100/40 cursor-pointer transition-all"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDownload(c.certificateId)}
                              disabled={downloadingId === c.certificateId}
                              title="Download certificate PDF"
                              className="text-slate-600 hover:text-slate-800 hover:bg-slate-100 p-1.5 rounded-lg border border-slate-200 cursor-pointer transition-all disabled:opacity-50"
                            >
                              <FileDown className={`h-4 w-4 ${downloadingId === c.certificateId ? 'animate-bounce' : ''}`} />
                            </button>
                            <button
                              onClick={() => handleRegenerate(c._id)}
                              title="Regenerate Certificate"
                              className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 p-1.5 rounded-lg border border-indigo-100/40 cursor-pointer transition-all"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  onClick={() => handleRevoke(c._id)}
                                  disabled={(c.status || 'Active') === 'Revoked'}
                                  title="Revoke Certificate"
                                  className={`p-1.5 rounded-lg border transition-all ${(c.status || 'Active') === 'Revoked' ? 'text-slate-300 border-slate-100 cursor-not-allowed' : 'text-amber-600 hover:text-amber-800 hover:bg-amber-50 border-amber-100/40 cursor-pointer'}`}
                                >
                                  <ShieldAlert className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(c)}
                                  title="Delete Certificate"
                                  className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 p-1.5 rounded-lg border border-rose-100/40 cursor-pointer transition-all"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredCerts.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400 font-semibold">No certificate credentials issued matching filters.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeSubTab === 'audit' && (
        <div className="space-y-6">
          {/* Audit Selection Header */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
              Step 1: Select Student Cohort and Course
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1 text-xs">Course Name</label>
                <select
                  value={auditCourseId}
                  onChange={(e) => setAuditCourseId(e.target.value)}
                  className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold text-xs"
                >
                  <option value="">-- Choose Syllabus Course --</option>
                  {courses.map(c => (
                    <option key={c._id} value={c._id}>{c.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 text-xs">Enrolled Student</label>
                <select
                  value={auditStudentId}
                  onChange={(e) => setAuditStudentId(e.target.value)}
                  className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold text-xs"
                >
                  <option value="">-- Choose Roster Student --</option>
                  {students.map(s => (
                    <option key={s._id || s.id} value={s._id || s.id}>{s.name} ({s.email})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Audit Results */}
          {auditLoading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
            </div>
          )}

          {!auditLoading && auditResult && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
                    Step 2: Graduation Requirement Checklist Audit
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Automated evaluation against corporate compliance policy.</p>
                </div>
                <div>
                  {auditResult.eligible ? (
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1">
                      <CheckCircle className="h-4 w-4" /> Eligible
                    </span>
                  ) : (
                    <span className="bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1">
                      <ShieldAlert className="h-4 w-4" /> Ineligible
                    </span>
                  )
                }
                </div>
              </div>

              {/* Requirement Check Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 1. Enrollment */}
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${auditResult.requirements.enrolled ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-xs text-slate-800 block">1. Student Enrollment</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">Is active on course roster list.</p>
                    </div>
                    {auditResult.requirements.enrolled ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] font-bold font-mono text-slate-500">
                    Status: {auditResult.details.enrollmentStatus.toUpperCase()}
                  </div>
                </div>

                {/* 2. Videos / Modules */}
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${auditResult.requirements.modulesCompleted ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-xs text-slate-800 block">2. Course Videos</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">Complete 100% of curriculum videos.</p>
                    </div>
                    {auditResult.requirements.modulesCompleted ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] font-bold font-mono text-slate-500 flex items-center gap-1">
                    <Video className="h-3.5 w-3.5 text-slate-400" />
                    <span>Completed {auditResult.details.modules.completed} / {auditResult.details.modules.total} videos</span>
                  </div>
                </div>

                {/* 3. Assignments */}
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${auditResult.requirements.assignmentsPassed ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-xs text-slate-800 block">3. Assignments Passed</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">Submit and pass all mandatory tasks.</p>
                    </div>
                    {auditResult.requirements.assignmentsPassed ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] font-bold font-mono text-slate-500 flex items-center gap-1">
                    <ClipboardCheck className="h-3.5 w-3.5 text-slate-400" />
                    <span>Passed {auditResult.details.assignments.passed} / {auditResult.details.assignments.total} assignments</span>
                  </div>
                </div>

                {/* 4. Quizzes */}
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${auditResult.requirements.quizzesPassed ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-xs text-slate-800 block">4. Quizzes & Tests</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">Pass all exams with at least 50% score.</p>
                    </div>
                    {auditResult.requirements.quizzesPassed ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] font-bold font-mono text-slate-500 flex items-center gap-1">
                    <CheckSquare className="h-3.5 w-3.5 text-slate-400" />
                    <span>Passed {auditResult.details.quizzes.passed} / {auditResult.details.quizzes.total} quizzes</span>
                  </div>
                </div>

                {/* 5. Attendance */}
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${auditResult.requirements.attendancePassed ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-xs text-slate-800 block">5. Attendance Percentage</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">Maintain minimum 75% class attendance rate.</p>
                    </div>
                    {auditResult.requirements.attendancePassed ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] font-bold font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>Achieved {auditResult.attendancePercentage}% (Required: 75%+)</span>
                  </div>
                </div>

                {/* 6. Course status */}
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${auditResult.requirements.courseStatusCompleted ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-xs text-slate-800 block">6. Completed Status</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">Course or enrollment status is Completed.</p>
                    </div>
                    {auditResult.requirements.courseStatusCompleted ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] font-bold font-mono text-slate-500 flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                    <span>Status: {auditResult.details.courseStatus.toUpperCase()}</span>
                  </div>
                </div>
              </div>

              {/* Warnings and Action Trigger */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-150 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="text-xs">
                  {auditResult.eligible ? (
                    <div>
                      <strong className="text-emerald-800 font-bold block">✓ Student has achieved full academic eligibility!</strong>
                      <span className="text-slate-500 text-[11px]">All criteria met. Ready to compile and seal cryptographic graduation credential.</span>
                    </div>
                  ) : (
                    <div>
                      <strong className="text-rose-800 font-bold block">✗ Student is NOT yet eligible for certificate generation.</strong>
                      <span className="text-slate-500 text-[11px]">You must complete all pending red items above before a certificate can be generated.</span>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => handleIssueCertificate(undefined, { studentId: auditStudentId, courseId: auditCourseId, grade: 'A' })}
                  disabled={!auditResult.eligible}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    auditResult.eligible
                      ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-md cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  }`}
                >
                  <Award className="h-4 w-4" />
                  <span>Compile & Seal Certificate</span>
                </button>
              </div>
            </div>
          )}

          {!auditResult && !auditLoading && (
            <div className="bg-white py-12 text-center text-slate-400 border border-dashed rounded-2xl p-6 font-medium">
              Select a Course and Student above to perform a live requirement compliance checklist audit.
            </div>
          )}
        </div>
      )}

      {activeSubTab === 'approvals' && currentUser?.role === 'admin' && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider mb-2">
              Pending Workshop Certificate Approvals
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Review and approve completed workshop and bootcamp certificates below. Students who meet all the criteria (attendance, reviewed materials, assignments, quizzes, and trainer feedback) are automatically listed here.
            </p>

            {certificates.filter(c => c.status === 'Pending Approval').length === 0 ? (
              <div className="text-center py-12 text-slate-400 border border-dashed rounded-xl" id="no-approvals-view">
                No pending workshop certificate approvals found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs" id="approvals-table">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="p-3 border-b">Certificate ID</th>
                      <th className="p-3 border-b">Student</th>
                      <th className="p-3 border-b">Workshop / Bootcamp</th>
                      <th className="p-3 border-b">Grade</th>
                      <th className="p-3 border-b">Completion Date</th>
                      <th className="p-3 border-b text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {certificates.filter(c => c.status === 'Pending Approval').map((cert) => (
                      <tr key={cert._id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono text-slate-600 font-medium">{cert.certificateId}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-800">{cert.studentName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{cert.studentEmail}</div>
                        </td>
                        <td className="p-3 font-semibold text-slate-700">
                          {cert.courseTitle}
                        </td>
                        <td className="p-3">
                          <span className="font-mono bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded text-[10px]">
                            {cert.grade || 'A'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 font-mono">
                          {new Date(cert.completionDate || cert.issuedAt).toLocaleDateString()}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleApproveCertificate(cert._id)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-sm transition-all text-[11px]"
                              id={`approve-btn-${cert._id}`}
                            >
                              <CheckCircle className="h-3.5 w-3.5" /> Approve
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- ISSUE CREDENTIAL MODAL --- */}
      <AnimatePresence>
        {showIssueModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                  <Award className="h-5 w-5 text-brand-600" />
                  <span>Compile Graduation Credential</span>
                </h3>
                <button onClick={() => setShowIssueModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleIssueCertificate} className="space-y-4 text-xs font-medium">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Select Graduate Student</label>
                  <select required value={formData.studentId} onChange={(e) => setFormData({ ...formData, studentId: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold text-xs">
                    <option value="">-- Choose Roster Student --</option>
                    {students.map(s => (
                      <option key={s._id || s.id} value={s._id || s.id}>{s.name} ({s.email})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Select Completed Course</label>
                  <select required value={formData.courseId} onChange={(e) => setFormData({ ...formData, courseId: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold text-xs">
                    <option value="">-- Choose Syllabus Course --</option>
                    {courses.map(c => (
                      <option key={c._id} value={c._id}>{c.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Syllabus Grade Metric</label>
                  <select required value={formData.grade} onChange={(e) => setFormData({ ...formData, grade: e.target.value })} className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono font-bold text-xs">
                    <option value="A">A (Outstanding Portfolio)</option>
                    <option value="B+">B+ (Highly Capable)</option>
                    <option value="B">B (Satisfactory Accomplishment)</option>
                    <option value="C">C (Pass Record)</option>
                  </select>
                </div>

                <div className="bg-amber-50 text-amber-800 p-3.5 rounded-xl border border-amber-100 text-[11px] leading-relaxed">
                  <strong>⚠️ STRICT ELIGIBILITY ENFORCEMENT:</strong> The Zentriya registry node will validate student video completions, assignment submissions, passing quiz grades, and attendance metrics before compiling the certificate. Invalid manual submissions will be rejected.
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setShowIssueModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 cursor-pointer shadow-md">Compile & Seal Registry</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- DELETE CREDENTIAL CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showDeleteConfirm && certificateToDelete && (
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
                  onClick={() => handleDeleteConfirm(false)} 
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="py-2 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-600 mb-4 border border-rose-100">
                  <Trash2 className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">Are you sure you want to delete this certificate?</h4>
                <p className="text-xs text-slate-500 leading-normal">
                  You are about to delete the certificate for <strong className="text-slate-800">{certificateToDelete.studentName}</strong> in course <strong className="text-slate-800">{certificateToDelete.courseTitle}</strong>. 
                  This will safely delete this certificate from the database. This action cannot be undone.
                </p>
              </div>
              <div className="flex justify-end gap-2.5 mt-6 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => handleDeleteConfirm(false)} 
                  className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer text-xs"
                  id="delete-cancel-btn"
                >
                  No
                </button>
                <button 
                  type="button" 
                  onClick={() => handleDeleteConfirm(true)} 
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

      {/* Gold foil visual preview overlay */}
      {selectedCertForView && (
        <CertificateModal
          certificate={selectedCertForView}
          onClose={() => setSelectedCertForView(null)}
        />
      )}
    </div>
  );
}
