import React, { useState, useEffect } from 'react';
import { 
  Briefcase, Building2, MapPin, DollarSign, Calendar, Search, Sparkles, Award, X, Clock, 
  CheckCircle2, AlertCircle, Printer, ChevronRight, BookmarkCheck, FileText, Send, Star, Code, ExternalLink, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Internship, InternshipApplication, InternshipTask, InternshipSubmission } from '../types';

interface StudentInternshipsProps {
  token: string;
}

type TabType = 'explore' | 'applications' | 'workspace';

export default function StudentInternships({ token }: StudentInternshipsProps) {
  const [activeTab, setActiveTab] = useState<TabType>('explore');
  const [internships, setInternships] = useState<Internship[]>([]);
  const [applications, setApplications] = useState<InternshipApplication[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Workspace states
  const [activeInternship, setActiveInternship] = useState<Internship | null>(null);
  const [tasks, setTasks] = useState<InternshipTask[]>([]);
  const [submissions, setSubmissions] = useState<InternshipSubmission[]>([]);
  const [progressRecord, setProgressRecord] = useState<any | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [selectedTask, setSelectedTask] = useState<InternshipTask | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  
  // Submission form
  const [submissionForm, setSubmissionForm] = useState({
    notes: '',
    githubLink: '',
    liveUrl: '',
    pdfUrl: '',
    docxUrl: '',
    zipUrl: ''
  });

  const [selectedInternship, setSelectedInternship] = useState<Internship | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const headers = { 
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}` 
  };

  const fetchData = async () => {
    try {
      const [internshipsRes, applicationsRes, meRes] = await Promise.all([
        fetch('/api/internships', { headers }),
        fetch('/api/internships/my-applications', { headers }),
        fetch('/api/auth/me', { headers })
      ]);

      if (meRes.ok) {
        const me = await meRes.json();
        setUserId(me.id);
      }

      if (internshipsRes.ok) {
        const rawInternships = await internshipsRes.json();
        // Filter only published ones for students
        const published = rawInternships.filter((i: any) => i.status === 'Published' || i.status === 'open' || i.status === 'Open');
        setInternships(published);
      }
      if (applicationsRes.ok) {
        const apps = await applicationsRes.json();
        setApplications(apps);
        
        // Find if there is an active internship "In Progress" or "Completed"
        const activeApp = apps.find((a: any) => a.status === 'In Progress' || a.status === 'Completed');
        if (activeApp) {
          // Find matching internship
          const res = await fetch(`/api/internships/${activeApp.internshipId}`, { headers });
          if (res.ok) {
            const job = await res.json();
            setActiveInternship(job);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching internship data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkspaceData = async () => {
    if (!activeInternship) return;
    setLoadingWorkspace(true);
    try {
      const [tasksRes, subRes, progressRes] = await Promise.all([
        fetch(`/api/internships/${activeInternship._id}/tasks`, { headers }),
        fetch(`/api/internships/${activeInternship._id}/submissions`, { headers }),
        fetch(`/api/internships/${activeInternship._id}/progress-records`, { headers })
      ]);
      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (subRes.ok) setSubmissions(await subRes.json());
      if (progressRes.ok) {
        const progData = await progressRes.json();
        setProgressRecord(progData[0] || null);
      }
    } catch (e) {
      console.error('Error fetching workspace:', e);
    } finally {
      setLoadingWorkspace(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  useEffect(() => {
    if (activeInternship) {
      fetchWorkspaceData();
    }
  }, [activeInternship]);

  const handleApply = async (id: string) => {
    console.log('Apply button clicked');
    console.log('internshipId:', id);
    console.log('studentId:', userId);
    setSubmittingId(id);
    try {
      console.log('API request started');
      const res = await fetch(`/api/internships/${id}/apply`, {
        method: 'POST',
        headers
      });

      console.log('API response status:', res.status);
      const contentType = res.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');

      if (res.ok) {
        if (isJson) {
          const successData = await res.json();
          console.log('Success: Application submitted successfully.', successData);
          await fetchData();
          alert('Application submitted successfully! The admissions board is reviewing your student record.');
          setSelectedInternship(null);
          setActiveTab('applications');
        } else {
          const text = await res.text();
          console.error('Expected JSON but received non-JSON success response:', text);
          alert('Application submitted successfully on server, but response was not JSON.');
          await fetchData();
          setSelectedInternship(null);
          setActiveTab('applications');
        }
      } else {
        if (isJson) {
          const errorData = await res.json();
          console.log('Error message from API:', errorData.message || 'Failed to submit application.');
          alert(errorData.message || 'Failed to submit application.');
        } else {
          const text = await res.text();
          console.error('Non-JSON error response from API:', text);
          alert(`Server returned error status ${res.status}.`);
        }
      }
    } catch (err) {
      console.error('Error applying for internship:', err);
    } finally {
      setSubmittingId(null);
    }
  };

  // Student accepts or declines offer
  const handleOfferDecision = async (appId: string, decision: 'Offer Accepted' | 'Offer Rejected') => {
    const app = applications.find(a => a._id === appId);
    const internshipId = app ? app.internshipId : 'unknown';
    const studentId = userId || 'unknown';

    console.log('Button clicked:', decision === 'Offer Accepted' ? 'Enroll Internship' : 'Decline Offer');
    console.log('internshipId:', internshipId);
    console.log('studentId:', studentId);

    try {
      console.log('API request started');
      const res = await fetch(`/api/internships-applications/${appId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status: decision })
      });
      console.log('API response status:', res.status);
      if (res.ok) {
        const data = await res.json();
        console.log('API response:', data);
        console.log('Enrollment created');
        console.log('Progress record created');
        console.log('UI updated');

        alert(decision === 'Offer Accepted' 
          ? 'You have successfully enrolled in the internship.' 
          : 'Offer successfully declined.'
        );
        await fetchData();
        if (decision === 'Offer Accepted') {
          setActiveTab('workspace');
        }
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to register your offer decision.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit task solution
  const handleTaskSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    try {
      const res = await fetch(`/api/internships/tasks/${selectedTask._id}/submissions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(submissionForm)
      });
      if (res.ok) {
        alert('Task solution submitted successfully! Your mentor will grade and review your code.');
        setShowSubmitModal(false);
        setSubmissionForm({
          notes: '',
          githubLink: '',
          liveUrl: '',
          pdfUrl: '',
          docxUrl: '',
          zipUrl: ''
        });
        fetchWorkspaceData();
        fetchData(); // to reload application progress %
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to submit task.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownloadCertificate = (certId: string) => {
    const url = `/api/internships/certificates/${certId}/download`;
    window.open(url, '_blank');
  };

  const filteredJobs = internships.filter(job => 
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (job.companyName && job.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (job.department && job.department.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getInternshipForApplication = (app: InternshipApplication) => {
    return internships.find(i => i._id === app.internshipId) || {
      title: app.internshipTitle || 'Internship Position',
      companyName: app.internshipCompany || 'Zentriya Partner',
      duration: '3 Months',
      location: 'Remote',
      stipend: 'Stipend details in offer'
    };
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-100 font-sans" id="student-internships-view">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 shrink-0">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-indigo-600" />
            <span>Internships & Corporate Placements</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Explore active industry job postings, submit code tasks, track mentor ratings, and download certificates.
          </p>
        </div>
      </div>

      {/* Role Sub-Tabs */}
      <div className="flex border-b border-slate-200 mb-6 gap-2 bg-white p-1 rounded-xl shadow-sm max-w-xl select-none">
        <button
          onClick={() => setActiveTab('explore')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'explore'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          <span>Explore Board</span>
        </button>
        <button
          onClick={() => setActiveTab('applications')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'applications'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <BookmarkCheck className="h-3.5 w-3.5" />
          <span>My Applications ({applications.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('workspace')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'workspace'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-indigo-600 font-extrabold hover:bg-slate-50'
          }`}
        >
          <Code className="h-3.5 w-3.5" />
          <span>Intern Workbench 🏢</span>
        </button>
      </div>

      {/* TAB CONTENT */}
      <div>
        {/* TAB 1: EXPLORE PLACEMENTS */}
        {activeTab === 'explore' && (
          <div className="space-y-6">
            {/* Search and filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search by role, company, or technologies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl w-full text-xs font-semibold outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50"
                />
              </div>
              <span className="text-xs text-slate-400 font-bold shrink-0">{filteredJobs.length} positions open</span>
            </div>

            {/* Jobs grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredJobs.map((job) => {
                const app = applications.find(a => a.internshipId === job._id);
                
                let statusText = 'Open';
                let statusColor = 'bg-sky-50 text-sky-700 border-sky-200';
                
                let btnText = 'Apply Position';
                let btnDisabled = false; let btnHidden = false;
                let btnBg = 'bg-brand-600 hover:bg-brand-700';
                let btnOnClick: () => any = () => handleApply(job._id);

                if (app) {
                  if (app.status === 'Pending') {
                    statusText = 'Pending Approval';
                    statusColor = 'bg-amber-50 text-amber-700 border-amber-200';
                    btnText = 'Applied (Pending Approval)';
                    btnDisabled = true;
                    btnBg = 'bg-emerald-600 cursor-not-allowed';
                  } else if (app.status === 'Approved') {
                    statusText = 'Approved';
                    statusColor = 'bg-blue-50 text-blue-700 border-blue-200';
                    btnText = 'Enroll Internship';
                    btnDisabled = false;
                    btnBg = 'bg-indigo-600 hover:bg-indigo-700 animate-pulse';
                    btnOnClick = () => handleOfferDecision(app._id, 'Offer Accepted');
                  } else if (app.status === 'In Progress') {
                    statusText = 'Active';
                    statusColor = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                    btnHidden = true;
                  } else if (app.status === 'Completed') {
                    statusText = 'Completed';
                    statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    btnHidden = true;
                  } else if (app.status === 'Rejected') {
                    statusText = 'Rejected';
                    statusColor = 'bg-rose-50 text-rose-700 border-rose-200';
                    btnText = 'Rejected';
                    btnDisabled = true;
                    btnBg = 'bg-rose-600 cursor-not-allowed';
                  } else if (app.status === 'Offer Rejected') {
                    statusText = 'Offer Declined';
                    statusColor = 'bg-slate-100 text-slate-500 border-slate-200';
                    btnText = 'Offer Declined';
                    btnDisabled = true;
                    btnBg = 'bg-slate-500 cursor-not-allowed';
                  } else {
                    statusText = app.status;
                    statusColor = 'bg-slate-50 text-slate-700 border-slate-200';
                    btnText = 'Applied';
                    btnDisabled = true;
                    btnBg = 'bg-emerald-600 cursor-not-allowed';
                  }
                }
                
                return (
                  <div key={job._id} className="bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <div>
                      {/* Thumbnail Banner */}
                      <div className="h-28 bg-gradient-to-r from-slate-900 to-indigo-950 p-4 relative flex items-center">
                        {job.coverImage && (
                          <img src={job.coverImage} className="absolute inset-0 w-full h-full object-cover opacity-30" alt={job.title} />
                        )}
                        <div className="z-10 flex justify-between items-center w-full">
                          <span className="bg-white/90 text-indigo-950 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md">
                            {job.department || 'Software Engineering'}
                          </span>
                          <span className={`text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded-md border shadow-sm ${statusColor}`}>
                            Status: {statusText}
                          </span>
                        </div>
                      </div>

                      <div className="p-5 space-y-3">
                        <div>
                          <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider block">{job.companyName}</span>
                          <h3 className="text-sm font-bold text-slate-950 leading-snug font-display line-clamp-1">{job.title}</h3>
                        </div>

                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 font-bold font-mono">
                          <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{job.location}</span>
                          <span className="flex items-center gap-1"><DollarSign className="h-3 w-3 shrink-0" />{job.stipend}</span>
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3 shrink-0" />{job.duration}</span>
                        </div>

                        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-3">
                          {job.description}
                        </p>

                        {/* Technologies */}
                        {job.technologies && job.technologies.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {job.technologies.slice(0, 3).map((tech, sIdx) => (
                              <span key={sIdx} className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[9px] font-bold border border-indigo-100/50">
                                {tech}
                              </span>
                            ))}
                            {job.technologies.length > 3 && (
                              <span className="text-[9px] text-slate-400 font-bold px-1.5 py-0.5">+{job.technologies.length - 3} more</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 pt-0 border-t border-slate-50 flex gap-2">
                      <button 
                        onClick={() => setSelectedInternship(job)}
                        className="flex-1 py-2 text-center border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                      >
                        Full Specs
                      </button>
                      {!btnHidden && (
                        <button 
                          onClick={btnOnClick}
                          disabled={btnDisabled || submittingId === job._id}
                          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all shadow-sm cursor-pointer text-white flex items-center justify-center gap-1 ${btnBg}`}
                        >
                          {submittingId === job._id ? (
                            <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            btnText
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredJobs.length === 0 && (
                <div className="col-span-full py-16 text-center bg-white border border-dashed border-slate-300 rounded-3xl text-slate-500 font-semibold flex flex-col items-center justify-center gap-2">
                  <Briefcase className="h-10 w-10 text-slate-300" />
                  <span>No corporate placement slots are currently open for applications.</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: APPLICATIONS STATE & ACTION OFFERS */}
        {activeTab === 'applications' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {applications.map((app) => {
              const job = getInternshipForApplication(app) as any;
              const isApproved = app.status === 'Approved';
              
              // status styles
              const statusColors = {
                'Pending': 'bg-amber-50 text-amber-700 border-amber-200',
                'Approved': 'bg-blue-100 text-blue-800 border-blue-300 animate-pulse',
                'In Progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
                'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
                'Rejected': 'bg-rose-50 text-rose-700 border-rose-200',
                'Offer Accepted': 'bg-indigo-50 text-indigo-700 border-indigo-200',
                'Offer Rejected': 'bg-slate-100 text-slate-500 border-slate-200'
              }[app.status] || 'bg-slate-50 text-slate-700 border-slate-200';

              return (
                <div key={app._id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">{job.companyName}</span>
                        <h3 className="text-sm font-extrabold text-slate-900 leading-tight font-display">{job.title}</h3>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1 shrink-0 ${statusColors}`}>
                        <Clock className="h-3 w-3" />
                        <span>{app.status}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4 py-3 bg-slate-50 border border-slate-100 rounded-xl px-4 text-[11px] text-slate-600">
                      <div>
                        <span className="text-slate-400 font-semibold block uppercase text-[9px] tracking-wide">Duration</span>
                        <span className="font-extrabold text-slate-800">{job.duration}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-semibold block uppercase text-[9px] tracking-wide">Timelines Setup</span>
                        <span className="font-extrabold text-slate-800">{app.startDate || job.startDate?.substring(0,10)} to {app.endDate || job.endDate?.substring(0,10)}</span>
                      </div>
                    </div>

                    {/* Progress slider */}
                    {(app.status === 'In Progress' || app.status === 'Completed') && (
                      <div className="mt-4">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 mb-1">
                          <span>Verified progress index</span>
                          <span className="text-indigo-600 font-mono">{app.progress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-brand-600 h-full rounded-full transition-all" style={{ width: `${app.progress}%` }}></div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PROMINENT OFFER ACCEPT / DECLINE PANEL */}
                  {isApproved && (
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/60 p-4 rounded-2xl flex flex-col gap-3">
                      <div className="flex gap-2 items-start text-xs">
                        <Sparkles className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-indigo-950 font-bold">LMS Placement Offer Letter Extended!</strong>
                          <p className="text-[11px] text-indigo-700/80 mt-1">Zentriya IT Solutions has approved your eligibility. Accept this offer to instantly set up your daily intern tasks workspace.</p>
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleOfferDecision(app._id, 'Offer Rejected')}
                          className="px-3.5 py-1.5 text-slate-600 bg-white hover:bg-slate-50 border rounded-xl font-bold text-[10px] uppercase transition-colors cursor-pointer"
                        >
                          Decline Offer
                        </button>
                        <button
                          onClick={() => handleOfferDecision(app._id, 'Offer Accepted')}
                          className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] rounded-xl uppercase shadow-sm transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                          <span>Enroll Internship</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                    <span>Applied on: {new Date(app.createdAt).toLocaleDateString()}</span>
                    {app.status === 'Completed' && app.hasCertificate && (
                      <button 
                        onClick={() => handleDownloadCertificate(app.certificateId!)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-bold transition-all shadow-sm cursor-pointer"
                      >
                        <Award className="h-4 w-4" />
                        <span>Download Certificate</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {applications.length === 0 && (
              <div className="col-span-full py-16 text-center bg-white border border-dashed border-slate-200 rounded-3xl text-slate-400 font-semibold flex flex-col items-center justify-center gap-2">
                <BookmarkCheck className="h-8 w-8 text-slate-300" />
                <span>You have no active or completed applications in your history log.</span>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ACTIVE INTERN WORKSPACE */}
        {activeTab === 'workspace' && (
          !activeInternship ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-12 text-center max-w-2xl mx-auto my-8 space-y-4 shadow-sm w-full" id="empty-workspace-state">
              <div className="h-16 w-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto border border-indigo-100/50">
                <Briefcase className="h-8 w-8 text-indigo-600" />
              </div>
              <h2 className="text-base font-bold text-slate-800">No active internship found</h2>
              <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
                No active internship found. Apply for an internship and accept the offer to start tracking your progress.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left sidebar: Workspace Stats and Certificate Claim */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm text-center space-y-4">
                <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto border border-indigo-100">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-display">{activeInternship.title}</h3>
                  <span className="text-[10px] text-indigo-600 font-bold tracking-wider uppercase block mt-1">{activeInternship.companyName}</span>
                </div>

                <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-[10px] text-slate-400 font-bold select-none">
                  <span>Mentor Assigned</span>
                  <span className="text-slate-800">{activeInternship.mentorName || 'Admin Desk'}</span>
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-bold select-none">
                    <span className="text-slate-400">Internship Progress</span>
                    <span className="text-indigo-600 font-extrabold">{progressRecord?.overallProgress || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${progressRecord?.overallProgress || 0}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] text-left">
                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <span className="text-slate-400 font-bold block text-[8px] uppercase">Task Completed</span>
                      <span className="text-slate-800 font-extrabold text-xs">{progressRecord?.taskCompletionRate || 0}%</span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <span className="text-slate-400 font-bold block text-[8px] uppercase">Attendance</span>
                      <span className="text-emerald-600 font-extrabold text-xs">{progressRecord?.attendanceRate || 100}%</span>
                    </div>
                  </div>

                  {progressRecord?.mentorRating > 0 && (
                    <div className="flex justify-between items-center bg-indigo-50/50 p-2 rounded-xl border border-indigo-100/55 text-[10px] font-bold text-indigo-900">
                      <span>Mentor Rating</span>
                      <span className="text-indigo-600 flex items-center gap-0.5"><Star className="h-3 w-3 fill-indigo-600 text-indigo-600" /> {progressRecord.mentorRating} / 5</span>
                    </div>
                  )}
                </div>

                {/* Claim Certificate Banner */}
                {applications.find(a => a.internshipId === activeInternship._id && a.status === 'Completed')?.hasCertificate && (
                  <div className="bg-emerald-50 border border-emerald-200/50 p-4 rounded-2xl text-center space-y-3">
                    <Award className="h-8 w-8 text-emerald-600 mx-auto animate-bounce" />
                    <div>
                      <strong className="text-emerald-950 font-bold text-xs block">Certificate Granted! 🎉</strong>
                      <p className="text-[10px] text-emerald-700/80 mt-1">Excellent job! You have satisfied all learning standards. Claim your official signed credential now.</p>
                    </div>
                    <button
                      onClick={() => {
                        const appObj = applications.find(a => a.internshipId === activeInternship._id && a.status === 'Completed');
                        if (appObj && appObj.certificateId) {
                          handleDownloadCertificate(appObj.certificateId);
                        }
                      }}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] uppercase rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Download PDF Certificate</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right block: Curriculum Tasks and Code submissions */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col min-h-[450px]">
              <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-display">Trainee Coursework Workspace</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Submit coding criteria, projects, and retrieve scores from your instructor.</p>
                </div>
                <button 
                  onClick={fetchWorkspaceData} 
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
                  title="Reload Tasks"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>

              {loadingWorkspace ? (
                <div className="flex-1 flex justify-center items-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                  {tasks.map((task) => {
                    const submission = submissions.find(s => s.taskId === task._id);
                    const isSubmitted = !!submission;
                    const isGraded = submission?.status === 'Graded' || (submission?.marks !== undefined && submission?.marks !== null && submission?.gradedAt);
                    const isRejected = submission?.status === 'Rejected' || submission?.status === 'Resubmission Requested';

                    // Submission Badge Config
                    const badgeStyles = !isSubmitted 
                      ? 'bg-amber-50 text-amber-700 border-amber-200' 
                      : isGraded 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : isRejected
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200';

                    return (
                      <div key={task._id} className="p-5 hover:bg-slate-50/20 transition-all space-y-4">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <span className="text-[9px] bg-slate-100 text-slate-600 font-extrabold uppercase px-2 py-0.5 rounded-md border border-slate-200/50">
                              {task.taskType || 'Daily Task'}
                            </span>
                            <h4 className="text-xs font-extrabold text-slate-900 mt-2 font-display">{task.title}</h4>
                            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{task.description}</p>
                          </div>
                          
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide border shrink-0 ${badgeStyles}`}>
                            {!isSubmitted ? 'Pending Submit' : submission.status}
                          </span>
                        </div>

                        {/* Specs bento row */}
                        <div className="grid grid-cols-3 gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[10px] font-bold text-slate-600">
                          <div>
                            <span className="text-slate-400 text-[8px] uppercase block">Submission Type</span>
                            <span className="text-slate-800">{task.submissionType || 'Notes & URLs'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[8px] uppercase block">Deadline</span>
                            <span className="text-slate-800">{new Date(task.deadline).toLocaleDateString()}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[8px] uppercase block">Max Grade</span>
                            <span className="text-indigo-600">{task.maxMarks} Points</span>
                          </div>
                        </div>

                        {/* Submission grading values */}
                        {isSubmitted && (
                          <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100/60 text-xs space-y-2">
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                              <span>My Submission Details</span>
                              <span>{new Date(submission.submittedAt).toLocaleDateString()}</span>
                            </div>
                            
                            <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-slate-600">
                              {submission.githubLink && (
                                <a href={submission.githubLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline"><Code className="h-3 w-3" /> GitHub Link</a>
                              )}
                              {submission.liveUrl && (
                                <a href={submission.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline"><ExternalLink className="h-3 w-3" /> Live URL</a>
                              )}
                              {submission.notes && (
                                <p className="text-[11px] text-slate-600 w-full italic bg-white p-2 rounded border border-slate-100">"{submission.notes}"</p>
                              )}
                            </div>

                            {/* Evaluation feedback */}
                            {isGraded && (
                              <div className="border-t border-slate-200/50 pt-2.5 space-y-1">
                                <div className="flex justify-between font-bold text-[10px]">
                                  <span className="text-slate-400 uppercase">Mentor Score Evaluation</span>
                                  <span className="text-emerald-700 font-mono font-extrabold">{submission.marks} / {task.maxMarks} Marks</span>
                                </div>
                                <p className="text-[11px] text-slate-500 bg-white p-2.5 rounded border border-slate-100">Feedback: <span className="font-bold text-slate-800">"{submission.feedback || 'Excellent execution!'}"</span></p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Submission CTA Trigger */}
                        {(!isSubmitted || isRejected) && (
                          <div className="flex justify-end">
                            <button
                              onClick={() => {
                                setSelectedTask(task);
                                setShowSubmitModal(true);
                              }}
                              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] uppercase rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Send className="h-3 w-3 stroke-[3]" /> Submit Solution
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {tasks.length === 0 && (
                    <div className="flex-1 flex flex-col justify-center items-center py-16 text-center text-slate-400 gap-2">
                      <FileText className="h-8 w-8 text-slate-300" />
                      <span>No curriculum tasks published by your mentor yet. Check back soon!</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          )
        )}
      </div>

      {/* --- TASK DETAILS / DETAILS SPEC OVERLAY --- */}
      {selectedInternship && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto"
          >
            {(() => {
              const app = applications.find(a => a.internshipId === selectedInternship._id);
              let statusText = 'Open';
              let statusColor = 'bg-sky-50 text-sky-700 border-sky-200';
              if (app) {
                if (app.status === 'Pending') {
                  statusText = 'Pending Approval';
                  statusColor = 'bg-amber-50 text-amber-700 border-amber-200';
                } else if (app.status === 'Approved') {
                  statusText = 'Approved';
                  statusColor = 'bg-blue-50 text-blue-700 border-blue-200';
                } else if (app.status === 'In Progress') {
                  statusText = 'Active';
                  statusColor = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                } else if (app.status === 'Completed') {
                  statusText = 'Completed';
                  statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                } else if (app.status === 'Rejected') {
                  statusText = 'Rejected';
                  statusColor = 'bg-rose-50 text-rose-700 border-rose-200';
                } else if (app.status === 'Offer Rejected') {
                  statusText = 'Offer Declined';
                  statusColor = 'bg-slate-100 text-slate-500 border-slate-200';
                } else {
                  statusText = app.status;
                  statusColor = 'bg-slate-50 text-slate-700 border-slate-200';
                }
              }
              return (
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-bold uppercase text-lg select-none">
                      {selectedInternship.companyName ? selectedInternship.companyName.charAt(0) : 'J'}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 font-display leading-snug">{selectedInternship.title}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-400 font-bold block">{selectedInternship.companyName} &bull; {selectedInternship.location}</span>
                        <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border shadow-sm ${statusColor}`}>
                          {statusText}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedInternship(null)} 
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })()}

            <div className="my-5 border-t border-b border-slate-100 py-4 text-xs font-semibold text-slate-700 space-y-4">
              <div>
                <strong className="block text-slate-950 mb-1 uppercase tracking-wide text-[10px] text-slate-400">About the Internship</strong>
                <p className="text-slate-600 text-xs font-medium leading-relaxed">{selectedInternship.description}</p>
              </div>

              {selectedInternship.requiredSkills && selectedInternship.requiredSkills.length > 0 && (
                <div>
                  <strong className="block text-slate-950 mb-1.5 uppercase tracking-wide text-[10px] text-slate-400">Required Skills</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedInternship.requiredSkills.map((skill, sIdx) => (
                      <span key={sIdx} className="bg-brand-50 border border-brand-100 text-brand-700 px-2.5 py-1 rounded-xl text-[10px] font-bold">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-xs">
                <div>
                  <span className="text-slate-400 block uppercase text-[9px] tracking-wide mb-0.5">Stipend Package</span>
                  <strong className="text-slate-800 text-xs font-extrabold">{selectedInternship.stipend || 'Competitive package'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[9px] tracking-wide mb-0.5">Duration</span>
                  <strong className="text-slate-800 text-xs font-extrabold">{selectedInternship.duration}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[9px] tracking-wide mb-0.5">Start Date</span>
                  <strong className="text-slate-800 text-xs font-extrabold">{selectedInternship.startDate ? selectedInternship.startDate.substring(0,10) : 'ASAP'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[9px] tracking-wide mb-0.5">End Date</span>
                  <strong className="text-slate-800 text-xs font-extrabold">{selectedInternship.endDate ? selectedInternship.endDate.substring(0,10) : 'N/A'}</strong>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button 
                onClick={() => setSelectedInternship(null)} 
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-50 cursor-pointer transition-all"
              >
                Close
              </button>
              {(() => {
                const app = applications.find(a => a.internshipId === selectedInternship._id);
                
                let btnText = 'Apply Now';
                let btnDisabled = false;
                let btnBg = 'bg-brand-600 hover:bg-brand-700';
                let btnOnClick: () => any = () => handleApply(selectedInternship._id);

                if (app) {
                  if (app.status === 'Pending') {
                    btnText = 'Applied (Pending Approval)';
                    btnDisabled = true;
                    btnBg = 'bg-emerald-600 cursor-not-allowed';
                  } else if (app.status === 'Approved') {
                    btnText = 'Enroll Internship';
                    btnDisabled = false;
                    btnBg = 'bg-indigo-600 hover:bg-indigo-700 animate-pulse';
                    btnOnClick = () => {
                      handleOfferDecision(app._id, 'Offer Accepted');
                      setSelectedInternship(null);
                    };
                  } else if (app.status === 'In Progress') {
                    return null;
                  } else if (app.status === 'Completed') {
                    return null;
                  } else if (app.status === 'Rejected') {
                    btnText = 'Rejected';
                    btnDisabled = true;
                    btnBg = 'bg-rose-600 cursor-not-allowed';
                  } else if (app.status === 'Offer Rejected') {
                    btnText = 'Offer Declined';
                    btnDisabled = true;
                    btnBg = 'bg-slate-500 cursor-not-allowed';
                  } else {
                    btnText = 'Applied';
                    btnDisabled = true;
                    btnBg = 'bg-emerald-600 cursor-not-allowed';
                  }
                }

                return (
                  <button 
                    onClick={btnOnClick} 
                    disabled={btnDisabled || submittingId === selectedInternship._id}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs cursor-pointer transition-all flex items-center gap-1 shadow-sm text-white ${btnBg}`}
                  >
                    {submittingId === selectedInternship._id ? (
                      <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      btnText
                    )}
                  </button>
                );
              })()}
            </div>
          </motion.div>
        </div>
      )}

      {/* --- SUBMIT TASK FORM MODAL --- */}
      <AnimatePresence>
        {showSubmitModal && selectedTask && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4 select-none">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">Submit Task Workspace</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Task criteria: <strong className="text-slate-700 font-bold">{selectedTask.title}</strong></p>
                </div>
                <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleTaskSubmission} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">GitHub Repository Link (URL)</label>
                  <input 
                    type="url" 
                    value={submissionForm.githubLink} 
                    onChange={(e) => setSubmissionForm({ ...submissionForm, githubLink: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50" 
                    placeholder="https://github.com/username/project" 
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Live Demo / Deployment URL</label>
                  <input 
                    type="url" 
                    value={submissionForm.liveUrl} 
                    onChange={(e) => setSubmissionForm({ ...submissionForm, liveUrl: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-slate-50" 
                    placeholder="https://my-demo-deployment.vercel.app" 
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Solution Notes / Explanatory Comments</label>
                  <textarea 
                    required
                    value={submissionForm.notes} 
                    onChange={(e) => setSubmissionForm({ ...submissionForm, notes: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 h-24 bg-slate-50 focus:outline-none" 
                    placeholder="Provide details of files updated, features built, and any technical hurdles encountered..." 
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => setShowSubmitModal(false)} className="px-4 py-2.5 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer">Submit Task</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
