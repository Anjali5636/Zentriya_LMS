import React, { useState, useEffect } from 'react';
import { 
  Award, Download, ShieldCheck, Printer, Calendar, Search, 
  Share2, ChevronRight, CheckCircle, ShieldAlert, Video, 
  ClipboardCheck, CheckSquare, Clock, Copy, Linkedin, ExternalLink, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, Certificate } from '../types';
import CertificateModal from './CertificateModal';

interface StudentCertificatesProps {
  token: string;
}

export default function StudentCertificates({ token }: StudentCertificatesProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [myCertificates, setMyCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  // Active viewing/inspections
  const [selectedCertForView, setSelectedCertForView] = useState<any>(null);
  const [sharingCert, setSharingCert] = useState<any>(null);

  // Eligibility checking states
  const [selectedCourseForAudit, setSelectedCourseForAudit] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<any>(null);
  const [auditLoading, setAuditLoading] = useState(false);

  // Clipboard feedback
  const [copiedLink, setCopiedLink] = useState(false);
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
      const [coursesRes, certsRes] = await Promise.all([
        fetch('/api/enrollments/my-courses', { headers }),
        fetch('/api/certificates', { headers })
      ]);

      if (coursesRes.ok) setCourses(await coursesRes.json());
      if (certsRes.ok) setMyCertificates(await certsRes.json());
    } catch (err) {
      console.error('Error fetching student certificate info:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Handle checking eligibility for a course
  const checkCourseEligibility = async (courseId: string) => {
    setSelectedCourseForAudit(courseId);
    setAuditLoading(true);
    try {
      // Get student's own ID from profile or use me
      const meRes = await fetch('/api/auth/me', { headers });
      if (meRes.ok) {
        const me = await meRes.json();
        const res = await fetch(`/api/certificates/eligibility?studentId=${me._id}&courseId=${courseId}`, { headers });
        if (res.ok) {
          setAuditResult(await res.json());
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleCopyLink = (code: string) => {
    const link = `${window.location.origin}/verify/${code}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  // Enrolled courses that DO have an active certificate issued
  const completedCoursesWithCerts = courses.filter(course => 
    myCertificates.some(cert => cert.courseId === course._id && (cert.status || 'Active') === 'Active')
  );

  // Enrolled courses that DO NOT have an issued certificate yet
  const coursesPendingCerts = courses.filter(course => 
    !myCertificates.some(cert => cert.courseId === course._id && (cert.status || 'Active') === 'Active')
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-certificates-hub">
      
      {/* Page Header */}
      <div className="mb-6 border-b border-slate-200 pb-5">
        <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
          <span>Student Certification Hub</span>
          <span className="text-xs bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full font-sans font-semibold border border-amber-100">
            {myCertificates.length} credentials
          </span>
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Access your completed academic credentials, audit graduation requirements for active courses, and share secure verification links.
        </p>
      </div>

      <div className="space-y-8">
        
        {/* Section 1: Earned Certificates */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider flex items-center gap-1.5">
            <Award className="h-4.5 w-4.5 text-amber-500" />
            <span>Your Earned Credentials</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myCertificates.map((cert) => (
              <div 
                key={cert._id} 
                className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                      <Award className="h-5.5 w-5.5" />
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                      (cert.status || 'Active') === 'Active' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : (cert.status === 'Pending Approval'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200')
                    }`}>
                      {cert.status || 'Active'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 font-display mt-4 leading-snug">
                    {cert.courseTitle || 'Course Certificate'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-1">Credential ID: {cert.certificateId}</p>
                </div>

                <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
                  <span className="text-[9px] text-slate-400 font-semibold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Issued: {new Date(cert.issueDate || cert.issuedAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSharingCert(cert)}
                      disabled={cert.status === 'Pending Approval'}
                      title={cert.status === 'Pending Approval' ? "Awaiting admin approval" : "Share Credential"}
                      className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 border border-slate-200 cursor-pointer disabled:opacity-50"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDownload(cert.certificateId)}
                      disabled={downloadingId === cert.certificateId || cert.status === 'Pending Approval'}
                      title={cert.status === 'Pending Approval' ? "Awaiting admin approval" : "Download Certificate PDF"}
                      className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 border border-slate-200 cursor-pointer disabled:opacity-50"
                    >
                      <Download className={`h-3.5 w-3.5 ${downloadingId === cert.certificateId ? 'animate-bounce' : ''}`} />
                    </button>
                    {cert.status !== 'Pending Approval' ? (
                      <button 
                        onClick={() => setSelectedCertForView(cert)}
                        className="px-2.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-all shadow-sm"
                      >
                        Inspect
                      </button>
                    ) : (
                      <span className="text-[9px] text-amber-600 font-bold px-2 py-1 bg-amber-50 rounded border border-amber-100">
                        Awaiting Approval
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {myCertificates.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-400 font-medium bg-white rounded-2xl border border-dashed border-slate-200 p-6">
                You haven't earned any credentials yet. Check active course requirement details below.
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Active Courses & Eligibility Status */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="h-4.5 w-4.5 text-indigo-500" />
            <span>Course Graduation Progress & Auditing</span>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {coursesPendingCerts.map((course) => (
              <div 
                key={course._id} 
                className="bg-white border border-slate-150 p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all"
              >
                <div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Course In Progress</span>
                    <span className="text-[10px] bg-indigo-50 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded font-bold">
                      {course.overallProgress || 0}% Done
                    </span>
                  </div>
                  
                  <h3 className="text-sm font-bold text-slate-900 font-display mt-2 leading-snug">
                    {course.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1">Instructor: {course.instructorName || 'Zentriya Mentor'}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-[10px] text-slate-400 font-semibold">
                    Requires 75% Attendance + 100% Course Submissions
                  </span>

                  <button
                    onClick={() => checkCourseEligibility(course._id)}
                    className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200 cursor-pointer transition-all"
                  >
                    <span>Check Requirements Audit</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {coursesPendingCerts.length === 0 && (
              <div className="col-span-full py-10 text-center text-slate-400 font-medium bg-white rounded-2xl border border-slate-100 p-6">
                You have completed or are not enrolled in any pending courses.
              </div>
            )}
          </div>
        </section>

      </div>

      {/* --- AUDIT CHECKLIST MODAL --- */}
      <AnimatePresence>
        {selectedCourseForAudit && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 font-display">Graduation Checklist Eligibility</h3>
                <button 
                  onClick={() => {
                    setSelectedCourseForAudit(null);
                    setAuditResult(null);
                  }} 
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {auditLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
                </div>
              ) : auditResult ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-xs font-bold text-slate-700">Audit Qualification:</span>
                    {auditResult.eligible ? (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> Eligible for Certificate
                      </span>
                    ) : (
                      <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                        <ShieldAlert className="h-3.5 w-3.5" /> Requirement Incomplete
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 text-xs">
                    {/* 1. Videos */}
                    <div className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Video className="h-4 w-4 text-slate-400" />
                        <div>
                          <strong className="text-slate-700 block">Course Videos & Modules</strong>
                          <span className="text-[10px] text-slate-400">Complete all video materials ({auditResult.details.modules.completed}/{auditResult.details.modules.total})</span>
                        </div>
                      </div>
                      {auditResult.requirements.modulesCompleted ? (
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] text-rose-500 font-bold font-mono">Incomplete</span>
                      )}
                    </div>

                    {/* 2. Assignments */}
                    <div className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <ClipboardCheck className="h-4 w-4 text-slate-400" />
                        <div>
                          <strong className="text-slate-700 block">Mandatory Assignments</strong>
                          <span className="text-[10px] text-slate-400">Submit and pass all assignments ({auditResult.details.assignments.passed}/{auditResult.details.assignments.total})</span>
                        </div>
                      </div>
                      {auditResult.requirements.assignmentsPassed ? (
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] text-rose-500 font-bold font-mono">Incomplete</span>
                      )}
                    </div>

                    {/* 3. Quizzes */}
                    <div className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="h-4 w-4 text-slate-400" />
                        <div>
                          <strong className="text-slate-700 block">Exams & Quizzes</strong>
                          <span className="text-[10px] text-slate-400">Achieve minimum 50% score on each test ({auditResult.details.quizzes.passed}/{auditResult.details.quizzes.total})</span>
                        </div>
                      </div>
                      {auditResult.requirements.quizzesPassed ? (
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] text-rose-500 font-bold font-mono">Incomplete</span>
                      )}
                    </div>

                    {/* 4. Attendance */}
                    <div className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400" />
                        <div>
                          <strong className="text-slate-700 block">Attendance Rate</strong>
                          <span className="text-[10px] text-slate-400">Maintain at least 75% class attendance (Current: {auditResult.attendancePercentage}%)</span>
                        </div>
                      </div>
                      {auditResult.requirements.attendancePassed ? (
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] text-rose-500 font-bold font-mono">Incomplete</span>
                      )}
                    </div>

                    {/* 5. Course status */}
                    <div className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-slate-400" />
                        <div>
                          <strong className="text-slate-700 block">Course Completed Status</strong>
                          <span className="text-[10px] text-slate-400">Class status set to Completed (Status: {auditResult.details.courseStatus})</span>
                        </div>
                      </div>
                      {auditResult.requirements.courseStatusCompleted ? (
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] text-rose-500 font-bold font-mono">Incomplete</span>
                      )}
                    </div>
                  </div>

                  {!auditResult.eligible && (
                    <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-100 text-[11px] text-amber-800 leading-relaxed">
                      <strong>Pending Actions:</strong> Complete all incomplete checklist points above. Once active criteria are met, your certification will be automatically generated.
                    </div>
                  )}

                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setSelectedCourseForAudit(null);
                        setAuditResult(null);
                      }}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs cursor-pointer shadow-sm"
                    >
                      Got It
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center text-xs text-slate-500">Error loading checklists.</div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- SHARE CREDENTIAL MODAL --- */}
      <AnimatePresence>
        {sharingCert && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 text-center space-y-6"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 font-display">Share Academic Credential</h3>
                <button onClick={() => setSharingCert(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="h-5 w-5" /></button>
              </div>

              <div className="space-y-2">
                <div className="h-12 w-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                  <Share2 className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">{sharingCert.courseTitle} Certification</h4>
                <p className="text-[11px] text-slate-400 font-medium">Allow recruiters and employers to verify your Zentriya Iso credentials in real-time.</p>
              </div>

              {/* Copy verification Link Input */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block text-left">Public Verification Link</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/verify/${sharingCert.verificationCode || sharingCert.certificateId}`}
                    className="flex-1 bg-slate-50 border rounded-xl text-xs px-3 py-2 font-mono"
                  />
                  <button
                    onClick={() => handleCopyLink(sharingCert.verificationCode || sharingCert.certificateId)}
                    className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs px-3 font-semibold cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Copy className="h-4 w-4" />
                    <span>{copiedLink ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* LinkedIn Share button */}
              <div className="pt-2">
                <a
                  href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(sharingCert.courseTitle + ' Certification')}&organizationName=Zentriya%20IT%20Solutions&certId=${sharingCert.certificateId}&certUrl=${encodeURIComponent(window.location.origin + '/verify/' + (sharingCert.verificationCode || sharingCert.certificateId))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-[#0a66c2] hover:bg-[#004182] text-white rounded-xl py-2.5 text-xs font-bold transition-all"
                >
                  <Linkedin className="h-4.5 w-4.5" />
                  <span>Add to LinkedIn Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100 text-xs">
                <button
                  onClick={() => setSharingCert(null)}
                  className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Close Sharing Panel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Gold foil visual print overlay */}
      {selectedCertForView && (
        <CertificateModal
          certificate={selectedCertForView}
          onClose={() => setSelectedCertForView(null)}
        />
      )}
    </div>
  );
}
