import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit, Trash2, Eye, X, Calendar, Clock, Video, Award, Users, 
  AlertCircle, Sparkles, BookOpen, UserCheck, DollarSign, FileText, ChevronRight, 
  Check, CheckSquare, ListTodo, HelpCircle, Star, Download, TrendingUp, Info, 
  ArrowLeft, Send, Play, User, Globe, PlayCircle, FilePlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ManageWorkshopsProps {
  token: string;
}

export default function ManageWorkshops({ token }: ManageWorkshopsProps) {
  // Current user state
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Global lists
  const [workshops, setWorkshops] = useState<any[]>([]);
  const [bootcamps, setBootcamps] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Dashboard states
  const [activeTab, setActiveTab] = useState<string>('explore'); // explore, my-registrations, planner, enrollments, reports, console
  const [searchQuery, setSearchQuery] = useState('');
  
  // Console state (active training room)
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [itemType, setItemType] = useState<'workshop' | 'bootcamp'>('workshop');
  const [consoleTab, setConsoleTab] = useState<string>('sessions'); // sessions, materials, announcements, assignments, quizzes, attendance, feedback

  // Nested console resources
  const [sessions, setSessions] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [mySubmissions, setMySubmissions] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [studentProgress, setStudentProgress] = useState<any>(null);
  const [reviewedMaterials, setReviewedMaterials] = useState<any[]>([]);

  // Forms and Modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalItemType, setModalItemType] = useState<'workshop' | 'bootcamp'>('workshop');
  const [selectedItemForEdit, setSelectedItemForEdit] = useState<any>(null);

  // General item form state
  const [itemForm, setItemForm] = useState<any>({
    title: '', category: 'General', description: '', trainerId: '', coTrainers: [],
    department: '', techStack: [], skillLevel: 'Beginner', mode: 'Online', venue: '',
    link: 'https://meet.google.com/abc-defg-hij', startDate: '', endDate: '',
    registrationDeadline: '', maxSeats: 50, duration: '2 Hours', prerequisites: '',
    learningOutcomes: [], agenda: '', resources: [], certificateEligible: true,
    attendanceRequired: true, status: 'Draft', schedule: 'Sat & Sun - 9 AM', price: 'Free'
  });

  // Resource Modals
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    day: 1,
    title: '',
    topics: '',
    duration: '2 Hours',
    recordingLink: '',
    meetingLink: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '10:00 AM',
    endTime: '12:00 PM',
    instructorId: '',
    instructorName: '',
    meetingPlatform: 'Google Meet',
    meetingId: '',
    passcode: ''
  });

  const [showRecModal, setShowRecModal] = useState(false);
  const [recSessionId, setRecSessionId] = useState('');
  const [recForm, setRecForm] = useState({ title: '', type: 'MP4', url: '' });

  const [showNotesModal, setShowNotesModal] = useState(false);
  const [notesSessionId, setNotesSessionId] = useState('');
  const [notesForm, setNotesForm] = useState({ title: '', type: 'PDF', url: '', description: '' });
  
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [materialForm, setMaterialForm] = useState({ title: '', type: 'PDF', url: '', description: '' });

  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '' });

  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({ title: '', description: '', dueDate: '', maxPoints: 100 });

  const [showQuizModal, setShowQuizModal] = useState(false);
  const [quizForm, setQuizForm] = useState<any>({
    title: '', description: '', questions: [{ questionText: '', options: ['', '', '', ''], correctAnswer: 0, points: 10 }]
  });

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedStudentForFeedback, setSelectedStudentForFeedback] = useState<any>(null);
  const [feedbackForm, setFeedbackForm] = useState({ feedbackText: '', rating: 5 });

  const [showQuizAttemptModal, setShowQuizAttemptModal] = useState(false);
  const [activeQuizForAttempt, setActiveQuizForAttempt] = useState<any>(null);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);

  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [activeAssignmentForSubmission, setActiveAssignmentForSubmission] = useState<any>(null);
  const [submissionForm, setSubmissionForm] = useState({ fileUrl: '', submissionText: '' });

  const [showGradeModal, setShowGradeModal] = useState(false);
  const [activeSubmissionForGrade, setActiveSubmissionForGrade] = useState<any>(null);
  const [gradeForm, setGradeForm] = useState({ grade: 100, feedback: '' });

  // Reporting stats state
  const [reportsData, setReportsData] = useState<any>(null);

  // In-app custom confirmation dialog and toast states to circumvent iframe limitations
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const [toast, setToast] = useState<{
    isOpen: boolean;
    message: string;
    type: 'success' | 'error';
  }>({
    isOpen: false,
    message: '',
    type: 'success'
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ isOpen: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, isOpen: false }));
    }, 4000);
  };

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    console.log(`[FRONTEND] Custom confirm modal triggered: "${title}" - "${message}"`);
    setConfirmConfig({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        console.log("Confirmation result: true");
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
        onConfirm();
      }
    });
  };

  // Headers helper
  const headers = { Authorization: `Bearer ${token}` };

  // Fetch current authenticated user info
  const fetchUserInfo = async () => {
    try {
      const res = await fetch('/api/auth/me', { headers });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
        // Default views based on roles
        if (data.role === 'student') {
          setActiveTab('explore');
        } else {
          setActiveTab('planner');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUser(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [workRes, bootRes, regsRes] = await Promise.all([
        fetch('/api/workshops', { headers }),
        fetch('/api/bootcamps', { headers }),
        fetch('/api/workshops/registrations', { headers })
      ]);

      if (workRes.ok) setWorkshops(await workRes.json());
      if (bootRes.ok) setBootcamps(await bootRes.json());
      if (regsRes.ok) setRegistrations(await regsRes.json());

      if (currentUser && currentUser.role !== 'student') {
        const repRes = await fetch('/api/workshops-reports', { headers });
        if (repRes.ok) setReportsData(await repRes.json());
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserInfo();
  }, [token]);

  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  // Handle active training console loading
  const loadConsoleResources = async (item: any, type: 'workshop' | 'bootcamp') => {
    setSelectedItem(item);
    setItemType(type);
    setActiveTab('console');
    setConsoleTab('sessions');
    
    try {
      const [sessRes, matRes, annRes, assRes, quizRes, attRes, feedRes] = await Promise.all([
        fetch(`/api/workshops/sessions/${item._id}`, { headers }),
        fetch(`/api/workshops/materials/${item._id}`, { headers }),
        fetch(`/api/workshops/announcements/${item._id}`, { headers }),
        fetch(`/api/workshops/assignments/${item._id}`, { headers }),
        fetch(`/api/workshops/quizzes/${item._id}`, { headers }),
        fetch(`/api/workshops/attendance/${item._id}`, { headers }),
        fetch(`/api/workshops/feedbacks/${item._id}`, { headers })
      ]);

      if (sessRes.ok) setSessions(await sessRes.json());
      if (matRes.ok) setMaterials(await matRes.json());
      if (annRes.ok) setAnnouncements(await annRes.json());
      if (assRes.ok) setAssignments(await assRes.json());
      if (quizRes.ok) setQuizzes(await quizRes.json());
      if (attRes.ok) setAttendance(await attRes.json());
      if (feedRes.ok) setFeedbacks(await feedRes.json());

      if (currentUser.role === 'student') {
        const [progRes, subRes, myAttemptsRes, reviewsRes] = await Promise.all([
          fetch(`/api/workshops/${item._id}/progress?itemType=${type}`, { headers }),
          fetch(`/api/workshops/my-submissions/${item._id}`, { headers }),
          fetch(`/api/workshops/my-quiz-attempts/${item._id}`, { headers }),
          fetch(`/api/workshops/materials/reviews`, { headers })
        ]);
        if (progRes.ok) setStudentProgress(await progRes.json());
        if (subRes.ok) setMySubmissions(await subRes.json());
        if (myAttemptsRes.ok) setQuizAttempts(await myAttemptsRes.json());
        if (reviewsRes.ok) setReviewedMaterials(await reviewsRes.json());
      }
    } catch (err) {
      console.error('Error loading console resources:', err);
    }
  };

  // Student Actions
  const handleRegister = async (itemId: string, type: 'workshop' | 'bootcamp') => {
    try {
      const res = await fetch('/api/workshops/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ itemId, itemType: type })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Registration request submitted successfully! Pending approvals.');
        fetchData();
      } else {
        alert(data.message || 'Failed to register.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancelRegistration = (regId: string) => {
    console.log(`[FRONTEND] Cancel Registration button clicked. Registration ID: ${regId}`);
    triggerConfirm(
      'Cancel Registration',
      'Are you sure you want to cancel this registration?',
      async () => {
        console.log(`[FRONTEND] Confirmed cancellation. Sending DELETE request...`);
        console.log(`DELETE URL: /api/workshops/registrations/${regId}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/registrations/${regId}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Registration cancelled.', 'success');
            console.log(`[FRONTEND] Removing registration from UI locally`);
            setRegistrations(prev => prev.filter(r => r._id !== regId));
            fetchData();
          } else {
            showToast('Failed to cancel registration.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error cancelling registration:', err);
        }
      }
    );
  };

  // Manager Actions
  const handleApproveReject = async (regId: string, status: 'Approved' | 'Rejected') => {
    try {
      const res = await fetch(`/api/workshops/registrations/${regId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Registration successfully ${status}!`, 'success');
        fetchData();
      } else {
        showToast(data.message || 'Operation failed.', 'error');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleRegistration = async (itemId: string, type: 'workshop' | 'bootcamp', action: 'open' | 'close') => {
    try {
      const res = await fetch('/api/workshops/toggle-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ itemId, itemType: type, action })
      });
      if (res.ok) {
        showToast(`Registrations successfully ${action}ed!`, 'success');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteItem = (itemId: string, type: 'workshop' | 'bootcamp') => {
    console.log(`[FRONTEND] Delete training button clicked. Type: ${type}, ID: ${itemId}`);
    const displayType = type === 'workshop' ? 'Workshop' : 'Bootcamp';
    triggerConfirm(
      `Delete ${displayType}`,
      `Are you sure you want to permanently delete this ${displayType}?`,
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of ${type} with ID: ${itemId}`);
        console.log(`DELETE URL: /api/${type}s/${itemId}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/${type}s/${itemId}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast(`${displayType} successfully deleted.`, 'success');
            if (selectedItem && selectedItem._id === itemId) {
              setSelectedItem(null);
            }
            console.log(`[FRONTEND] Removing ${type} from state locally`);
            if (type === 'workshop') {
              setWorkshops(prev => prev.filter(w => w._id !== itemId));
            } else {
              setBootcamps(prev => prev.filter(b => b._id !== itemId));
            }
            fetchData();
          } else {
            showToast(`Failed to delete ${displayType}.`, 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting item:', err);
        }
      }
    );
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = modalMode === 'create' 
      ? `/api/${modalItemType}s` 
      : `/api/${modalItemType}s/${selectedItemForEdit._id}`;
    
    try {
      const res = await fetch(endpoint, {
        method: modalMode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(itemForm)
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Training program successfully ${modalMode === 'create' ? 'created' : 'updated'}!`);
        setShowItemModal(false);
        fetchData();
      } else {
        alert(data.message || 'Error occurred while saving training.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditItemModal = (item: any, type: 'workshop' | 'bootcamp') => {
    setSelectedItemForEdit(item);
    setModalItemType(type);
    setModalMode('edit');
    setItemForm({ ...item });
    setShowItemModal(true);
  };

  const openCreateItemModal = (type: 'workshop' | 'bootcamp') => {
    setSelectedItemForEdit(null);
    setModalItemType(type);
    setModalMode('create');
    setItemForm({
      title: '', category: 'General', description: '', trainerId: currentUser?.id || '', coTrainers: [],
      department: '', techStack: [], skillLevel: 'Beginner', mode: 'Online', venue: '',
      link: 'https://meet.google.com/abc-defg-hij', startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0], registrationDeadline: new Date().toISOString().split('T')[0],
      maxSeats: 50, duration: '2 Hours', prerequisites: '', learningOutcomes: [], agenda: '', resources: [],
      certificateEligible: true, attendanceRequired: true, status: 'Published', schedule: 'Sat & Sun - 9 AM', price: 'Free'
    });
    setShowItemModal(true);
  };

  // Sub-resource Creators
  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ...sessionForm, itemId: selectedItem._id, itemType })
      });
      if (res.ok) {
        setShowSessionModal(false);
        setSessionForm({
          day: (sessionForm.day || 0) + 1,
          title: '',
          topics: '',
          duration: '2 Hours',
          recordingLink: '',
          meetingLink: '',
          description: '',
          date: new Date().toISOString().split('T')[0],
          startTime: '10:00 AM',
          endTime: '12:00 PM',
          instructorId: currentUser?.id || '',
          instructorName: currentUser?.name || '',
          meetingPlatform: 'Google Meet',
          meetingId: '',
          passcode: ''
        });
        showToast('Live session scheduled successfully.', 'success');
        loadConsoleResources(selectedItem, itemType);
      } else {
        showToast('Failed to schedule live session.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error scheduling session.', 'error');
    }
  };

  const handleSessionAction = async (id: string, action: 'start' | 'end' | 'cancel') => {
    try {
      const res = await fetch(`/api/workshops/sessions/${id}/${action}`, {
        method: 'POST',
        headers
      });
      if (res.ok) {
        const actionLabel = action === 'start' ? 'LIVE' : action === 'end' ? 'Completed' : 'Cancelled';
        showToast(`Session successfully updated to ${actionLabel}.`, 'success');
        loadConsoleResources(selectedItem, itemType);
      } else {
        showToast(`Failed to update session status to ${action}.`, 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error updating session.', 'error');
    }
  };

  const handleJoinSession = async (id: string, meetingLink: string) => {
    try {
      await fetch(`/api/workshops/sessions/${id}/join`, {
        method: 'POST',
        headers
      });
    } catch (err) {
      console.error('Error logging attendance on join:', err);
    }
    window.open(meetingLink, '_blank', 'noopener,noreferrer');
  };

  const handleUploadRecordingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/workshops/sessions/${recSessionId}/recording`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(recForm)
      });
      if (res.ok) {
        showToast('Recording uploaded successfully.', 'success');
        setShowRecModal(false);
        setRecForm({ title: '', type: 'MP4', url: '' });
        loadConsoleResources(selectedItem, itemType);
      } else {
        showToast('Failed to upload recording.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error uploading recording.', 'error');
    }
  };

  const handleUploadNotesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/workshops/sessions/${notesSessionId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(notesForm)
      });
      if (res.ok) {
        showToast('Notes added successfully.', 'success');
        setShowNotesModal(false);
        setNotesForm({ title: '', type: 'PDF', url: '', description: '' });
        loadConsoleResources(selectedItem, itemType);
      } else {
        showToast('Failed to add notes.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error adding notes.', 'error');
    }
  };

  const handleDeleteSession = (id: string) => {
    console.log(`[FRONTEND] Delete session button clicked. Session ID: ${id}`);
    triggerConfirm(
      'Delete Session',
      'Are you sure you want to permanently delete this session?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of session with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/sessions/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/sessions/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Session successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing session from local UI state...`);
            setSessions(prev => prev.filter(s => s._id !== id));
            loadConsoleResources(selectedItem, itemType);
          } else {
            showToast('Failed to delete session.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting session:', err);
        }
      }
    );
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ...materialForm, itemId: selectedItem._id, itemType })
      });
      if (res.ok) {
        setShowMaterialModal(false);
        setMaterialForm({ title: '', type: 'PDF', url: '', description: '' });
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMaterial = (id: string) => {
    console.log(`[FRONTEND] Delete material button clicked. Material ID: ${id}`);
    triggerConfirm(
      'Delete Material',
      'Are you sure you want to permanently delete this material?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of material with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/materials/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/materials/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Material successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing material from local UI state...`);
            setMaterials(prev => prev.filter(m => m._id !== id));
            loadConsoleResources(selectedItem, itemType);
          } else {
            showToast('Failed to delete material.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting material:', err);
        }
      }
    );
  };

  const handleMarkMaterialReviewed = async (materialId: string) => {
    try {
      const res = await fetch(`/api/workshops/materials/${materialId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ itemId: selectedItem._id, itemType })
      });
      if (res.ok) {
        showToast('Material marked as reviewed.', 'success');
        
        // Refresh reviews
        const reviewsRes = await fetch(`/api/workshops/materials/reviews`, { headers });
        if (reviewsRes.ok) setReviewedMaterials(await reviewsRes.json());
        
        // Refresh materials list (Requirement 6)
        const matRes = await fetch(`/api/workshops/materials/${selectedItem._id}`, { headers });
        if (matRes.ok) setMaterials(await matRes.json());
        
        // Refresh progress
        const progRes = await fetch(`/api/workshops/${selectedItem._id}/progress?itemType=${itemType}`, { headers });
        if (progRes.ok) setStudentProgress(await progRes.json());

        // Refresh all registrations and list views immediately
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ...announcementForm, itemId: selectedItem._id, itemType })
      });
      if (res.ok) {
        setShowAnnouncementModal(false);
        setAnnouncementForm({ title: '', content: '' });
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAnnouncement = (id: string) => {
    console.log(`[FRONTEND] Delete announcement button clicked. Announcement ID: ${id}`);
    triggerConfirm(
      'Delete Announcement',
      'Are you sure you want to permanently delete this announcement?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of announcement with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/announcements/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/announcements/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Announcement successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing announcement from local UI state...`);
            setAnnouncements(prev => prev.filter(a => a._id !== id));
            loadConsoleResources(selectedItem, itemType);
          } else {
            showToast('Failed to delete announcement.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting announcement:', err);
        }
      }
    );
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ...assignmentForm, itemId: selectedItem._id, itemType })
      });
      if (res.ok) {
        setShowAssignmentModal(false);
        setAssignmentForm({ title: '', description: '', dueDate: '', maxPoints: 100 });
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAssignment = (id: string) => {
    console.log(`[FRONTEND] Delete assignment button clicked. Assignment ID: ${id}`);
    triggerConfirm(
      'Delete Assignment',
      'Are you sure you want to permanently delete this assignment?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of assignment with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/assignments/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/assignments/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Assignment successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing assignment from local UI state...`);
            setAssignments(prev => prev.filter(a => a._id !== id));
            loadConsoleResources(selectedItem, itemType);
          } else {
            showToast('Failed to delete assignment.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting assignment:', err);
        }
      }
    );
  };

  const handleDeleteAttendance = (id: string) => {
    console.log(`[FRONTEND] Delete attendance record button clicked. Attendance ID: ${id}`);
    triggerConfirm(
      'Delete Attendance Record',
      'Are you sure you want to delete this attendance record?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of attendance record with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/attendance/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/attendance/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Attendance record successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing attendance from local state...`);
            setAttendance(prev => prev.filter(a => a._id !== id));
            // Refresh attendance list from API to ensure sync
            const attRes = await fetch(`/api/workshops/attendance/${selectedItem._id}`, { headers });
            if (attRes.ok) setAttendance(await attRes.json());
          } else {
            showToast('Failed to delete attendance record.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting attendance record:', err);
        }
      }
    );
  };

  const handleDeleteFeedback = (id: string) => {
    console.log(`[FRONTEND] Delete instructor feedback button clicked. Feedback ID: ${id}`);
    triggerConfirm(
      'Delete Feedback Evaluation',
      'Are you sure you want to delete this feedback evaluation?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of feedback with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/feedbacks/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/feedbacks/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Feedback evaluation successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing feedback from local state...`);
            setFeedbacks(prev => prev.filter(f => f._id !== id));
            // Refresh feedbacks list from API
            const feedRes = await fetch(`/api/workshops/feedbacks/${selectedItem._id}`, { headers });
            if (feedRes.ok) setFeedbacks(await feedRes.json());
          } else {
            showToast('Failed to delete feedback evaluation.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting feedback:', err);
        }
      }
    );
  };

  // Student Submits assignment
  const handleSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ...submissionForm, assignmentId: activeAssignmentForSubmission._id })
      });
      if (res.ok) {
        alert('Assignment successfully submitted!');
        setShowSubmissionModal(false);
        setSubmissionForm({ fileUrl: '', submissionText: '' });
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Trainer grades assignment
  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/workshops/submissions/${activeSubmissionForGrade._id}/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(gradeForm)
      });
      if (res.ok) {
        alert('Submission graded successfully.');
        setShowGradeModal(false);
        // Reload submissions
        loadSubmissionsForAssignment(activeSubmissionForGrade.assignmentId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadSubmissionsForAssignment = async (assId: string) => {
    try {
      const res = await fetch(`/api/workshops/submissions/${assId}`, { headers });
      if (res.ok) {
        setSubmissions(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Quizzes Creator
  const handleAddQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ...quizForm, itemId: selectedItem._id, itemType })
      });
      if (res.ok) {
        setShowQuizModal(false);
        setQuizForm({ title: '', description: '', questions: [{ questionText: '', options: ['', '', '', ''], correctAnswer: 0, points: 10 }] });
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteQuiz = (id: string) => {
    console.log(`[FRONTEND] Delete quiz button clicked. Quiz ID: ${id}`);
    triggerConfirm(
      'Delete Quiz',
      'Are you sure you want to permanently delete this quiz?',
      async () => {
        console.log(`[FRONTEND] Confirmed deletion of quiz with ID: ${id}`);
        console.log(`DELETE URL: /api/workshops/quizzes/${id}`);
        console.log(`Headers:`, headers);
        try {
          const res = await fetch(`/api/workshops/quizzes/${id}`, { method: 'DELETE', headers });
          console.log(`[FRONTEND] DELETE response status: ${res.status}`);
          if (res.ok) {
            showToast('Quiz successfully deleted.', 'success');
            console.log(`[FRONTEND] Removing quiz from local UI state...`);
            setQuizzes(prev => prev.filter(q => q._id !== id));
            loadConsoleResources(selectedItem, itemType);
          } else {
            showToast('Failed to delete quiz.', 'error');
          }
        } catch (err) {
          console.error('[FRONTEND] Error deleting quiz:', err);
        }
      }
    );
  };

  const handleStartQuiz = (quiz: any) => {
    setActiveQuizForAttempt(quiz);
    setQuizAnswers(new Array(quiz.questions.length).fill(-1));
    setShowQuizAttemptModal(true);
  };

  const handleSubmitQuiz = async () => {
    if (quizAnswers.includes(-1)) {
      alert('Please answer all questions before submitting.');
      return;
    }
    try {
      const res = await fetch(`/api/workshops/quizzes/${activeQuizForAttempt._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ answers: quizAnswers })
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Quiz submitted! Your score: ${data.score}/${data.totalPoints}`);
        setShowQuizAttemptModal(false);
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadAttemptsForQuiz = async (quizId: string) => {
    try {
      const res = await fetch(`/api/workshops/quiz-attempts/${quizId}`, { headers });
      if (res.ok) {
        setQuizAttempts(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Mark Attendance Actions
  const handleMarkAttendance = async (sessionId: string, studentAttendance: { [studentId: string]: 'Present' | 'Absent' | 'Late' | 'Excused' }) => {
    try {
      const res = await fetch('/api/workshops/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ itemId: selectedItem._id, itemType, sessionId, studentAttendance })
      });
      if (res.ok) {
        alert('Attendance records marked successfully!');
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Save Trainer Feedback Actions
  const handleAddFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/workshops/feedbacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ 
          itemId: selectedItem._id, 
          itemType, 
          studentId: selectedStudentForFeedback.studentId, 
          ...feedbackForm 
        })
      });
      if (res.ok) {
        alert('Feedback sent to student successfully!');
        setShowFeedbackModal(false);
        setFeedbackForm({ feedbackText: '', rating: 5 });
        loadConsoleResources(selectedItem, itemType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportReportsCSV = () => {
    window.open(`/api/workshops-reports/export-csv?token=${token}`, '_blank');
  };

  // Filter list helpers
  const getFilteredItems = (items: any[]) => {
    return items.filter(item => 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.speaker && item.speaker.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  const getApprovedAttendees = () => {
    return registrations.filter(r => r.itemId === selectedItem?._id && r.status === 'Approved');
  };

  if (loadingUser) {
    return (
      <div className="flex-1 flex justify-center items-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const isStudent = currentUser.role === 'student';

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50 font-sans text-slate-800">
      
      {/* Header Info */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 tracking-tight flex items-center gap-2">
            <span>Enterprise Training Room</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-bold border border-indigo-100">
              Sprint 9 Ready
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse structured guest workshops, register for technical career bootcamps, and monitor graduation credentials.
          </p>
        </div>

        {/* Action Controls */}
        {!isStudent && activeTab === 'planner' && (
          <div className="flex gap-2">
            <button
              onClick={() => openCreateItemModal('workshop')}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold bg-brand-600 text-white rounded-xl shadow hover:bg-brand-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Host Workshop</span>
            </button>
            <button
              onClick={() => openCreateItemModal('bootcamp')}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl shadow hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Launch Bootcamp</span>
            </button>
          </div>
        )}

        {/* Back to Console Button when inside sub-console */}
        {activeTab === 'console' && (
          <button
            onClick={() => {
              setSelectedItem(null);
              setActiveTab(isStudent ? 'explore' : 'planner');
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Exit Active Console</span>
          </button>
        )}
      </div>

      {/* Main Tab Controls */}
      {activeTab !== 'console' && (
        <div className="flex flex-wrap border-b border-slate-200 mb-6 text-xs font-bold font-display">
          {isStudent ? (
            <>
              <button
                onClick={() => setActiveTab('explore')}
                className={`pb-3 px-6 border-b-2 transition-all ${activeTab === 'explore' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                Explore Catalog ({workshops.length + bootcamps.length})
              </button>
              <button
                onClick={() => setActiveTab('my-registrations')}
                className={`pb-3 px-6 border-b-2 transition-all ${activeTab === 'my-registrations' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                My Enrollments ({registrations.length})
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('planner')}
                className={`pb-3 px-6 border-b-2 transition-all ${activeTab === 'planner' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                Conduction Planner
              </button>
              <button
                onClick={() => setActiveTab('enrollments')}
                className={`pb-3 px-6 border-b-2 transition-all ${activeTab === 'enrollments' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                Registrar Desk ({registrations.filter(r => r.status === 'Pending').length} pending)
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`pb-3 px-6 border-b-2 transition-all ${activeTab === 'reports' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                Analytics & Reports
              </button>
            </>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          
          {/* EXPLORE TRAINING ROOMS (STUDENT) */}
          {activeTab === 'explore' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              {/* Search */}
              <div className="relative max-w-md w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search workshops, stacks, categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 pl-10 pr-4 py-2.5 rounded-xl text-xs focus:ring-1 focus:ring-brand-500"
                />
              </div>

              {/* Workshops & Bootcamps Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...workshops, ...bootcamps].length === 0 ? (
                  <div className="col-span-full bg-white border rounded-2xl p-8 text-center text-slate-400">
                    No active training courses published at the moment.
                  </div>
                ) : (
                  getFilteredItems([...workshops, ...bootcamps]).map((item) => {
                    const isBC = item.schedule !== undefined;
                    const isRegistered = registrations.find(r => r.itemId === item._id);
                    const isApproved = isRegistered?.status === 'Approved';
                    
                    console.log(`[SYNC] Student UI renders workshop - ID: ${item._id}, Title: "${item.title}"`);
                    
                    return (
                      <div key={item._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col justify-between hover:shadow-md transition">
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md border tracking-wider flex items-center gap-1 ${
                              isBC ? 'bg-indigo-50 border-indigo-100 text-indigo-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                            }`}>
                              {isBC ? <Award className="h-3 w-3" /> : <Video className="h-3 w-3" />}
                              {isBC ? 'Intensive Bootcamp' : 'Guest Workshop'}
                            </span>
                            <span className="text-slate-400 font-mono text-[10px]">{item.startDate}</span>
                          </div>

                          <h3 className="font-bold text-slate-900 text-sm mb-1 line-clamp-1">{item.title}</h3>
                          <p className="text-xs text-slate-500 line-clamp-3 mb-4">{item.description}</p>

                          <div className="bg-slate-50 border p-3 rounded-xl text-[10px] text-slate-600 space-y-2 mb-4">
                            <div className="flex items-center gap-2">
                              <UserCheck className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                              <span>Speaker: <strong className="text-slate-800">{item.speaker || 'Trainer Instructor'}</strong></span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>Details: <strong className="text-slate-800">{isBC ? item.schedule : item.duration}</strong></span>
                            </div>
                            {item.price && (
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                <span>Fee Structure: <strong className="text-slate-800">{item.price}</strong></span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="border-t pt-3">
                          {isRegistered ? (
                            isApproved ? (
                              <button
                                onClick={() => loadConsoleResources(item, isBC ? 'bootcamp' : 'workshop')}
                                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Play className="h-3 w-3" />
                                <span>Enter Active Room Console</span>
                              </button>
                            ) : (
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-amber-600 flex items-center gap-1">
                                  <AlertCircle className="h-3.5 w-3.5" /> Pending Registrar
                                </span>
                                <button
                                  onClick={() => handleCancelRegistration(isRegistered._id)}
                                  className="text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
                                >
                                  Cancel Request
                                </button>
                              </div>
                            )
                          ) : (
                            <button
                              onClick={() => handleRegister(item._id, isBC ? 'bootcamp' : 'workshop')}
                              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                            >
                              Register Enrollment Block
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {/* MY REGISTRATIONS (STUDENT) */}
          {activeTab === 'my-registrations' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-white rounded-2xl border p-6 shadow-sm overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b text-slate-400 uppercase tracking-wider font-bold">
                    <th className="pb-3">Training Module</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Enrollment Status</th>
                    <th className="pb-3">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700 font-medium">
                  {registrations.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        You have not registered for any active training program yet.
                      </td>
                    </tr>
                  ) : (
                    registrations.map(r => {
                      const item = r.itemType === 'workshop' 
                        ? workshops.find(w => w._id === r.itemId)
                        : bootcamps.find(b => b._id === r.itemId);
                      
                      if (!item) return null;

                      return (
                        <tr key={r._id} className="hover:bg-slate-50/50">
                          <td className="py-4">
                            <span className="font-bold text-slate-950 block">{item.title}</span>
                            <span className="text-[10px] text-slate-400">{item.category}</span>
                          </td>
                          <td className="py-4 capitalize font-mono text-[11px]">{r.itemType}</td>
                          <td className="py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              r.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              r.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                              'bg-amber-50 text-amber-700 border border-amber-100'
                            }`}>
                              ● {r.status}
                            </span>
                          </td>
                          <td className="py-4 space-x-2">
                            {r.status === 'Approved' ? (
                              <button
                                onClick={() => loadConsoleResources(item, r.itemType)}
                                className="px-3 py-1.5 bg-brand-600 text-white rounded-lg font-bold text-[10px] hover:bg-brand-700 cursor-pointer"
                              >
                                Launch Room
                              </button>
                            ) : (
                              <button
                                onClick={() => handleCancelRegistration(r._id)}
                                className="px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-lg font-bold text-[10px] hover:bg-rose-100 cursor-pointer"
                              >
                                Cancel Request
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </motion.div>
          )}

          {/* MANAGER: CONNECTOR PLANNER */}
          {activeTab === 'planner' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              {/* Filter Row */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border">
                <div className="relative max-w-sm w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Search schedules..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 pl-10 pr-4 py-2 rounded-xl text-xs focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div className="text-xs font-bold text-slate-500">
                  Total Managed Modules: <span className="text-indigo-600">{workshops.length + bootcamps.length}</span>
                </div>
              </div>

              {/* Workshops & Bootcamps Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...workshops, ...bootcamps].map((item) => {
                  const isBC = item.schedule !== undefined;
                  const type = isBC ? 'bootcamp' : 'workshop';
                  const totalApproved = registrations.filter(r => r.itemId === item._id && r.status === 'Approved').length;
                  
                  return (
                    <div key={item._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col justify-between hover:shadow-md transition">
                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md border tracking-wider ${
                            isBC ? 'bg-indigo-50 border-indigo-100 text-indigo-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                          }`}>
                            {isBC ? 'Intensive Bootcamp' : 'Guest Workshop'}
                          </span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            item.status === 'Published' ? 'bg-emerald-100 text-emerald-800' :
                            item.status === 'Archived' ? 'bg-slate-100 text-slate-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.status}
                          </span>
                        </div>

                        <h3 className="font-bold text-slate-900 text-sm mb-1">{item.title}</h3>
                        <p className="text-xs text-slate-500 line-clamp-3 mb-4">{item.description}</p>

                        <div className="bg-slate-50 border p-3 rounded-xl text-[10px] text-slate-600 space-y-2 mb-4">
                          <div className="flex justify-between items-center border-b pb-1">
                            <span>Speaker:</span>
                            <strong className="text-slate-800">{item.speaker || 'Instructor'}</strong>
                          </div>
                          <div className="flex justify-between items-center border-b pb-1">
                            <span>Schedules:</span>
                            <strong className="text-slate-800">{isBC ? item.schedule : item.duration}</strong>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Attendance Required:</span>
                            <strong className="text-slate-800">{item.attendanceRequired ? 'Yes' : 'No'}</strong>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Seats Utilization:</span>
                            <strong className="text-slate-800">{totalApproved} / {item.maxSeats || 50} occupied</strong>
                          </div>
                        </div>
                      </div>

                      <div className="border-t pt-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => openEditItemModal(item, type)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] py-1.5 px-2.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Edit className="h-3 w-3" /> Edit Profile
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item._id, type)}
                            className="bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg font-bold text-[10px] py-1.5 px-2.5 flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" /> Delete Block
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleToggleRegistration(item._id, type, 'open')}
                            className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border rounded-lg font-bold text-[9px] py-1 text-center cursor-pointer"
                          >
                            Open Enrollment
                          </button>
                          <button
                            onClick={() => handleToggleRegistration(item._id, type, 'close')}
                            className="bg-rose-50 text-rose-700 hover:bg-rose-100 border rounded-lg font-bold text-[9px] py-1 text-center cursor-pointer"
                          >
                            Close Enrollment
                          </button>
                        </div>

                        <button
                          onClick={() => loadConsoleResources(item, type)}
                          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 text-brand-400" />
                          <span>Conduction Room Console</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* MANAGER: REGISTRAR DESK */}
          {activeTab === 'enrollments' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-white rounded-2xl border p-6 shadow-sm overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b text-slate-400 uppercase tracking-wider font-bold">
                    <th className="pb-3">Student Profile</th>
                    <th className="pb-3">Department</th>
                    <th className="pb-3">Target Training</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Submitting Status</th>
                    <th className="pb-3">Decision Matrix</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700 font-medium">
                  {registrations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No registrations requests available on ledger.
                      </td>
                    </tr>
                  ) : (
                    registrations.map(r => (
                      <tr key={r._id} className="hover:bg-slate-50/50">
                        <td className="py-4">
                          <span className="font-bold text-slate-950 block">{r.studentName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{r.studentEmail}</span>
                        </td>
                        <td className="py-4 text-[11px]">{r.studentDept}</td>
                        <td className="py-4 max-w-xs truncate font-semibold text-slate-900">{r.itemTitle}</td>
                        <td className="py-4 capitalize font-mono text-[10px]">{r.itemType}</td>
                        <td className="py-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            r.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                            r.status === 'Rejected' ? 'bg-rose-100 text-rose-800' :
                            'bg-amber-100 text-amber-800'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="py-4 space-x-2">
                          {r.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handleApproveReject(r._id, 'Approved')}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleApproveReject(r._id, 'Rejected')}
                                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] rounded-lg cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </motion.div>
          )}

          {/* MANAGER: ANALYTICS & REPORTS */}
          {activeTab === 'reports' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="flex justify-between items-center bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500 font-bold">Zentriya LMS Corporate Database Ledger</span>
                <button
                  onClick={handleExportReportsCSV}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Reports CSV Ledger</span>
                </button>
              </div>

              {/* Stats Panel */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border p-5">
                  <span className="text-[11px] text-slate-400 font-bold uppercase">Workshops Hosted</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{reportsData?.workshops?.length || 0}</div>
                </div>
                <div className="bg-white rounded-xl border p-5">
                  <span className="text-[11px] text-slate-400 font-bold uppercase">Bootcamps Launched</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{reportsData?.bootcamps?.length || 0}</div>
                </div>
                <div className="bg-white rounded-xl border p-5">
                  <span className="text-[11px] text-slate-400 font-bold uppercase">System Enrolments</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{registrations.length}</div>
                </div>
                <div className="bg-white rounded-xl border p-5">
                  <span className="text-[11px] text-slate-400 font-bold uppercase">Credentials Issued</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {reportsData?.workshops?.reduce((acc: number, w: any) => acc + (w.certsCount || 0), 0) + 
                     reportsData?.bootcamps?.reduce((acc: number, b: any) => acc + (b.certsCount || 0), 0) || 0}
                  </div>
                </div>
              </div>

              {/* Details table */}
              <div className="bg-white rounded-2xl border p-6 shadow-sm overflow-x-auto">
                <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider font-display">System Attendance & Progress Matrix</h3>
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b text-slate-400 uppercase tracking-wider font-bold">
                      <th className="pb-3">Training Block</th>
                      <th className="pb-3">Type</th>
                      <th className="pb-3">Registered / Approved</th>
                      <th className="pb-3">Average Completion</th>
                      <th className="pb-3">Certs Issued</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {reportsData && [...reportsData.workshops, ...reportsData.bootcamps].map((item: any, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-3 font-bold text-slate-950">{item.title}</td>
                        <td className="py-3 capitalize font-mono text-[10px]">{item.type}</td>
                        <td className="py-3">{item.registered} registrations ({item.approved} approved)</td>
                        <td className="py-3 font-mono">{item.avgCompletion}% progress</td>
                        <td className="py-3 font-bold text-indigo-600">{item.certsCount} graduates</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ACTIVE ROOM CONSOLE (MODULAR) */}
          {activeTab === 'console' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              
              {/* Target Banner Info */}
              <div className="bg-slate-900 text-white p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded border border-indigo-500/30">
                      {itemType} Conduction
                    </span>
                    <span className="text-slate-400 font-mono text-xs">ID: {selectedItem._id}</span>
                  </div>
                  <h2 className="text-lg font-bold text-white tracking-tight">{selectedItem.title}</h2>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">{selectedItem.description}</p>
                </div>

                {isStudent && studentProgress && (
                  <div className="flex gap-4 items-center shrink-0 bg-slate-800/50 p-4 rounded-xl border border-slate-750">
                    <div className="text-center">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Overall Progress</span>
                      <strong className="text-xl font-mono text-brand-400">{studentProgress.overallProgress}%</strong>
                    </div>
                    <div className="text-center border-l pl-4 border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Attendance</span>
                      <strong className="text-xl font-mono text-emerald-400">{studentProgress.attendancePct}%</strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Console Sub-Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 text-xs font-bold font-display">
                <button
                  onClick={() => setConsoleTab('sessions')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'sessions' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Sessions ({sessions.length})
                </button>
                <button
                  onClick={() => setConsoleTab('materials')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'materials' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Materials ({materials.length})
                </button>
                <button
                  onClick={() => setConsoleTab('announcements')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'announcements' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Announcements ({announcements.length})
                </button>
                <button
                  onClick={() => setConsoleTab('assignments')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'assignments' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Assignments ({assignments.length})
                </button>
                <button
                  onClick={() => setConsoleTab('quizzes')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'quizzes' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Quizzes ({quizzes.length})
                </button>
                <button
                  onClick={() => setConsoleTab('attendance')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'attendance' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Attendance
                </button>
                <button
                  onClick={() => setConsoleTab('feedback')}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${consoleTab === 'feedback' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Instructor Feedback
                </button>
              </div>

              {/* Sub-tab view area */}
              <div className="bg-white rounded-2xl border p-6 shadow-sm min-h-[300px]">
                
                {/* 1. SESSIONS SUB-TAB */}
                {consoleTab === 'sessions' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Day Schedules & Meetings</h4>
                      {!isStudent && (
                        <button
                          onClick={() => setShowSessionModal(true)}
                          className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Schedule Session
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      {sessions.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">No session days scheduled.</div>
                      ) : (
                        sessions.map((s) => {
                          const isLive = s.status === 'Live';
                          const isUpcoming = !s.status || s.status === 'Upcoming';
                          const isCompleted = s.status === 'Completed';
                          const isCancelled = s.status === 'Cancelled';

                          return (
                            <div key={s._id} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col lg:flex-row justify-between items-start gap-6 hover:shadow-md transition-all">
                              {/* Left Side: Session Details & Resources */}
                              <div className="space-y-3 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-lg border border-indigo-100">
                                    Day {s.day}
                                  </span>
                                  <span className="text-slate-500 text-[11px] font-medium">{s.duration || '2 Hours'}</span>
                                  
                                  {/* Status badge */}
                                  {isLive && (
                                    <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-emerald-200 animate-pulse flex items-center gap-1">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600"></span> Live Now
                                    </span>
                                  )}
                                  {isUpcoming && (
                                    <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-amber-200">
                                      Upcoming
                                    </span>
                                  )}
                                  {isCompleted && (
                                    <span className="bg-blue-100 text-blue-800 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-blue-200">
                                      Completed
                                    </span>
                                  )}
                                  {isCancelled && (
                                    <span className="bg-slate-200 text-slate-700 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-slate-300">
                                      Cancelled
                                    </span>
                                  )}
                                </div>

                                <div>
                                  <h5 className="font-bold text-slate-900 text-base">{s.title}</h5>
                                  <p className="text-xs text-slate-600 mt-1 font-medium">{s.description || s.topics}</p>
                                </div>

                                {/* Resource lists (Notes & Recordings) */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                                  {/* Notes list */}
                                  <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-1.5">
                                    <h6 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Session Materials & Notes</h6>
                                    {(!s.notes || s.notes.length === 0) ? (
                                      <p className="text-[10px] text-slate-400">No notes uploaded yet.</p>
                                    ) : (
                                      <div className="space-y-1">
                                        {s.notes.map((note: any, idx: number) => (
                                          <a
                                            key={idx}
                                            href={note.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center gap-1.5 text-[11px] text-indigo-600 hover:underline font-semibold"
                                          >
                                            <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <span className="truncate">{note.title}</span>
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  {/* Additional Recordings list */}
                                  <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-1.5">
                                    <h6 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Class Recordings</h6>
                                    {(!s.recordings || s.recordings.length === 0) ? (
                                      <p className="text-[10px] text-slate-400">No recordings added yet.</p>
                                    ) : (
                                      <div className="space-y-1">
                                        {s.recordings.map((rec: any, idx: number) => (
                                          <a
                                            key={idx}
                                            href={rec.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center gap-1.5 text-[11px] text-emerald-600 hover:underline font-semibold"
                                          >
                                            <PlayCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <span className="truncate">{rec.title}</span>
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Right Side: Virtual Meeting metadata & action panel */}
                              <div className="flex flex-col sm:flex-row lg:flex-col justify-between lg:justify-start items-stretch gap-4 w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l pt-4 lg:pt-0 lg:pl-5 border-slate-200">
                                <div className="space-y-1.5 text-slate-600 text-xs">
                                  <div className="flex items-center gap-2 font-semibold">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    <span>{s.date ? new Date(s.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'Flexible Date'}</span>
                                  </div>
                                  <div className="flex items-center gap-2 font-semibold">
                                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                                    <span>{s.startTime || '10:00 AM'} - {s.endTime || '12:00 PM'}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <User className="h-3.5 w-3.5 text-slate-400" />
                                    <span>Instructor: <strong className="text-slate-800">{s.instructorName || 'Unknown'}</strong></span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Globe className="h-3.5 w-3.5 text-slate-400" />
                                    <span>Platform: <strong className="text-slate-800">{s.meetingPlatform || 'Google Meet'}</strong></span>
                                  </div>
                                  {s.meetingId && (
                                    <div className="bg-slate-100 p-1.5 rounded-lg text-[10px] text-slate-500 font-mono mt-1">
                                      ID: {s.meetingId} {s.passcode && ` | Passcode: ${s.passcode}`}
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-2">
                                  {/* Student View Join Live Button */}
                                  {isStudent ? (
                                    <div>
                                      <button
                                        disabled={!isLive || !s.meetingLink}
                                        onClick={() => handleJoinSession(s._id, s.meetingLink)}
                                        className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                                          isLive 
                                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                        }`}
                                      >
                                        <Video className="h-4 w-4" />
                                        <span>Join Live Session</span>
                                      </button>
                                      {!isLive && (
                                        <p className="text-[10px] text-slate-400 text-center mt-1">
                                          {isUpcoming ? 'Button unlocks when class starts.' : isCompleted ? 'This session has ended.' : 'This session was cancelled.'}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    /* Instructor / Admin Controls Panel */
                                    <div className="space-y-2">
                                      <div className="flex flex-wrap gap-1.5">
                                        {isUpcoming && (
                                          <button
                                            onClick={() => handleSessionAction(s._id, 'start')}
                                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] py-1.5 px-2 rounded-lg cursor-pointer"
                                          >
                                            Start Live
                                          </button>
                                        )}
                                        {isLive && (
                                          <button
                                            onClick={() => handleSessionAction(s._id, 'end')}
                                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] py-1.5 px-2 rounded-lg cursor-pointer"
                                          >
                                            End Session
                                          </button>
                                        )}
                                        {(isUpcoming || isLive) && (
                                          <button
                                            onClick={() => handleSessionAction(s._id, 'cancel')}
                                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[10px] py-1.5 px-2 rounded-lg cursor-pointer"
                                          >
                                            Cancel
                                          </button>
                                        )}
                                      </div>

                                      <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                          onClick={() => { setNotesSessionId(s._id); setShowNotesModal(true); }}
                                          className="flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 rounded-lg cursor-pointer"
                                        >
                                          <FilePlus className="h-3 w-3" /> Note
                                        </button>
                                        <button
                                          onClick={() => { setRecSessionId(s._id); setShowRecModal(true); }}
                                          className="flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 rounded-lg cursor-pointer"
                                        >
                                          <Play className="h-3 w-3" /> Record
                                        </button>
                                      </div>

                                      <div className="flex justify-end gap-2 border-t pt-2 mt-2">
                                        {s.meetingLink && (
                                          <a
                                            href={s.meetingLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-[10px] text-indigo-600 hover:underline font-bold"
                                          >
                                            Go to Link
                                          </a>
                                        )}
                                        <button
                                          onClick={() => handleDeleteSession(s._id)}
                                          className="text-[10px] text-rose-600 hover:underline font-bold"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* 2. MATERIALS SUB-TAB */}
                {consoleTab === 'materials' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Curriculum Materials</h4>
                      {!isStudent && (
                        <button
                          onClick={() => setShowMaterialModal(true)}
                          className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Upload Material
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {materials.length === 0 ? (
                        <div className="col-span-full text-center py-12 text-slate-400">No study materials listed.</div>
                      ) : (
                        materials.map((m) => (
                          <div key={m._id} className="bg-slate-50 p-4 rounded-xl border flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <span className="bg-slate-100 text-slate-700 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border border-slate-200">
                                  {m.type}
                                </span>
                                {isStudent && (
                                  reviewedMaterials.some(r => r.materialId === m._id) ? (
                                    <span id={`material-status-reviewed-${m._id}`} className="bg-emerald-50 text-emerald-700 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-0.5">
                                      REVIEWED ✓
                                    </span>
                                  ) : (
                                    <span id={`material-status-unreviewed-${m._id}`} className="bg-amber-50 text-amber-700 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border border-amber-200">
                                      NOT REVIEWED
                                    </span>
                                  )
                                )}
                              </div>
                              <h5 className="font-bold text-slate-900 text-xs">{m.title}</h5>
                              <p className="text-[11px] text-slate-500 mt-1">{m.description}</p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {isStudent && !reviewedMaterials.some(r => r.materialId === m._id) && (
                                <button
                                  id={`mark-reviewed-btn-${m._id}`}
                                  onClick={() => handleMarkMaterialReviewed(m._id)}
                                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] rounded-lg cursor-pointer transition-all"
                                >
                                  Mark Reviewed
                                </button>
                              )}
                              <a
                                href={m.url}
                                target="_blank"
                                rel="noreferrer"
                                className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg cursor-pointer"
                              >
                                <Download className="h-4 w-4" />
                              </a>
                              {!isStudent && (
                                <button
                                  onClick={() => handleDeleteMaterial(m._id)}
                                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 3. ANNOUNCEMENTS SUB-TAB */}
                {consoleTab === 'announcements' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Trainer Announcements</h4>
                      {!isStudent && (
                        <button
                          onClick={() => setShowAnnouncementModal(true)}
                          className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Post Announcement
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {announcements.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">No announcements posted yet.</div>
                      ) : (
                        announcements.map((a) => (
                          <div key={a._id} className="bg-indigo-50/20 border border-indigo-100 p-5 rounded-2xl">
                            <div className="flex justify-between items-start mb-2">
                              <h5 className="font-bold text-slate-900 text-sm">{a.title}</h5>
                              <div className="flex items-center gap-2 text-slate-400">
                                <span className="font-mono text-[9px]">{new Date(a.createdAt).toLocaleString()}</span>
                                {!isStudent && (
                                  <button
                                    onClick={() => handleDeleteAnnouncement(a._id)}
                                    className="p-1 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">{a.content}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 4. ASSIGNMENTS SUB-TAB */}
                {consoleTab === 'assignments' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Project Assignments</h4>
                      {!isStudent && (
                        <button
                          onClick={() => setShowAssignmentModal(true)}
                          className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Assignment
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {assignments.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">No assignments configured yet.</div>
                      ) : (
                        assignments.map((ass) => {
                          const mySub = mySubmissions.find(s => s.assignmentId === ass._id);
                          
                          return (
                            <div key={ass._id} className="border rounded-2xl p-5 hover:shadow-sm transition">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h5 className="font-bold text-slate-900 text-sm">{ass.title}</h5>
                                  <span className="text-[10px] font-mono text-rose-500 block mt-0.5">Due: {ass.dueDate}</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-xs font-bold text-slate-400 uppercase">Max Points</span>
                                  <span className="block font-mono font-bold text-slate-900">{ass.maxPoints || 100} PTS</span>
                                </div>
                              </div>

                              <p className="text-xs text-slate-500 mb-4 whitespace-pre-wrap">{ass.description}</p>

                              <div className="border-t pt-3 flex flex-wrap justify-between items-center gap-3">
                                {isStudent ? (
                                  mySub ? (
                                    <div className="flex justify-between items-center w-full bg-slate-50 p-3 rounded-xl border">
                                      <div>
                                        <span className="text-[9px] uppercase font-extrabold text-emerald-600 flex items-center gap-1">
                                          <Check className="h-3 w-3" /> Submitted Solution
                                        </span>
                                        <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">{mySub.fileUrl}</p>
                                      </div>
                                      <div className="text-right">
                                        <span className="text-[10px] text-slate-400 uppercase block font-bold">Grade</span>
                                        <strong className="text-xs font-mono text-indigo-600">
                                          {mySub.grade !== undefined ? `${mySub.grade}/${ass.maxPoints}` : 'Pending grading'}
                                        </strong>
                                      </div>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setActiveAssignmentForSubmission(ass);
                                        setShowSubmissionModal(true);
                                      }}
                                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs cursor-pointer"
                                    >
                                      Submit Solution Link
                                    </button>
                                  )
                                ) : (
                                  <div className="w-full flex justify-between items-center">
                                    <button
                                      onClick={() => {
                                        setActiveAssignmentForSubmission(ass);
                                        loadSubmissionsForAssignment(ass._id);
                                      }}
                                      className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer"
                                    >
                                      <Eye className="h-4 w-4" /> View Submissions
                                    </button>
                                    <button
                                      onClick={() => handleDeleteAssignment(ass._id)}
                                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Active submission viewing pane for instructors */}
                              {!isStudent && activeAssignmentForSubmission?._id === ass._id && submissions.length > 0 && (
                                <div className="mt-4 border-t pt-4 space-y-3 bg-slate-50 p-4 rounded-xl">
                                  <h6 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Student Submissions</h6>
                                  {submissions.map((sub) => (
                                    <div key={sub._id} className="bg-white border rounded-lg p-3 flex justify-between items-center gap-4 text-[11px]">
                                      <div>
                                        <strong className="block text-slate-900">{sub.studentName}</strong>
                                        <span className="text-[10px] text-slate-400">{sub.studentEmail}</span>
                                        <a href={sub.fileUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline block mt-1 truncate max-w-xs">{sub.fileUrl}</a>
                                        {sub.submissionText && <p className="text-slate-500 mt-1">{sub.submissionText}</p>}
                                      </div>
                                      <div className="text-right shrink-0">
                                        {sub.grade !== undefined ? (
                                          <span className="font-bold text-emerald-600 font-mono">Graded: {sub.grade} PTS</span>
                                        ) : (
                                          <button
                                            onClick={() => {
                                              setActiveSubmissionForGrade(sub);
                                              setGradeForm({ grade: ass.maxPoints, feedback: '' });
                                              setShowGradeModal(true);
                                            }}
                                            className="px-3 py-1 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-[10px] cursor-pointer"
                                          >
                                            Evaluate Grade
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* 5. QUIZZES SUB-TAB */}
                {consoleTab === 'quizzes' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Module Interactive Quizzes</h4>
                      {!isStudent && (
                        <button
                          onClick={() => setShowQuizModal(true)}
                          className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Quiz Block
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {quizzes.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">No quizzes configured yet.</div>
                      ) : (
                        quizzes.map((quiz) => {
                          const attempt = quizAttempts.find(qa => qa.quizId === quiz._id);
                          
                          return (
                            <div key={quiz._id} className="bg-slate-50 border p-5 rounded-2xl flex justify-between items-center gap-4">
                              <div>
                                <h5 className="font-bold text-slate-900 text-sm">{quiz.title}</h5>
                                <p className="text-xs text-slate-500 mt-1">{quiz.description}</p>
                                <span className="text-[10px] font-mono font-bold text-indigo-600 block mt-1">{quiz.questions?.length || 0} Questions</span>
                              </div>

                              <div className="flex gap-2 shrink-0">
                                {isStudent ? (
                                  attempt ? (
                                    <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl px-4 py-2 text-center text-xs font-bold font-mono">
                                      Score: {attempt.score}/{attempt.totalPoints}
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => handleStartQuiz(quiz)}
                                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs cursor-pointer animate-pulse"
                                    >
                                      Take Quiz
                                    </button>
                                  )
                                ) : (
                                  <>
                                    <button
                                      onClick={() => {
                                        setActiveQuizForAttempt(quiz);
                                        loadAttemptsForQuiz(quiz._id);
                                      }}
                                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-lg cursor-pointer"
                                    >
                                      Attempts Ledger
                                    </button>
                                    <button
                                      onClick={() => handleDeleteQuiz(quiz._id)}
                                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* 6. ATTENDANCE SUB-TAB */}
                {consoleTab === 'attendance' && (
                  <div className="space-y-4">
                    <div className="border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Attendance Tracker Room</h4>
                    </div>

                    {isStudent ? (
                      <div className="space-y-4">
                        <div className="bg-slate-50 p-4 rounded-xl border flex justify-between items-center">
                          <span className="text-xs font-semibold text-slate-700">Attendance Ratio</span>
                          <strong className="text-lg font-mono text-brand-600">
                            {studentProgress?.attendancePct || 100}% attendance
                          </strong>
                        </div>
                        <div className="space-y-2">
                          {sessions.map(s => {
                            const rec = attendance.find(a => a.sessionId === s._id);
                            return (
                              <div key={s._id} className="bg-white border rounded-xl p-3 flex justify-between items-center text-xs">
                                <span className="font-semibold text-slate-800">Day {s.day} : {s.title}</span>
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                  rec?.status === 'Present' ? 'bg-emerald-100 text-emerald-800' :
                                  rec?.status === 'Absent' ? 'bg-rose-100 text-rose-800' :
                                  'bg-slate-100 text-slate-800'
                                }`}>
                                  {rec?.status || 'No record yet'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Selector for Session Day */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="block text-xs font-semibold text-slate-500 uppercase">Select Session Day</label>
                            <select
                              onChange={(e) => {
                                const found = sessions.find(s => s._id === e.target.value);
                                setConsoleTab('attendance');
                                // Trigger refresh of active session attendance markup
                                if (found) setSelectedItemForEdit(found);
                              }}
                              className="w-full bg-slate-50 border rounded-xl p-2.5 text-xs focus:ring-1 focus:ring-brand-500"
                            >
                              <option value="">-- Choose Session Day --</option>
                              {sessions.map(s => (
                                <option key={s._id} value={s._id}>Day {s.day}: {s.title}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {selectedItemForEdit && (
                          <div className="bg-slate-50 border p-5 rounded-2xl space-y-4">
                            <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                              Register Ledger for Session Day {selectedItemForEdit.day}
                            </h5>
                            <div className="space-y-3">
                              {getApprovedAttendees().length === 0 ? (
                                <p className="text-xs text-slate-400">No approved students registered in this training program.</p>
                              ) : (
                                getApprovedAttendees().map(reg => {
                                  const attRecord = attendance.find(a => a.sessionId === selectedItemForEdit._id && a.studentId === reg.studentId);
                                  const currentStatus = attRecord?.status || 'Absent';
                                  
                                  return (
                                    <div key={reg._id} className="bg-white border rounded-xl p-3 flex justify-between items-center text-xs">
                                      <div>
                                        <span className="font-bold text-slate-950 block">{reg.studentName}</span>
                                        <span className="text-[10px] text-slate-400">{reg.studentEmail}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <div className="flex gap-1.5">
                                          {(['Present', 'Absent', 'Late', 'Excused'] as const).map(st => (
                                            <button
                                              key={st}
                                              onClick={() => handleMarkAttendance(selectedItemForEdit._id, { [reg.studentId]: st })}
                                              className={`px-2.5 py-1 rounded text-[9px] font-bold tracking-wider ${
                                                currentStatus === st && attRecord ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                              }`}
                                            >
                                              {st}
                                            </button>
                                          ))}
                                        </div>
                                        {attRecord && (
                                          <button
                                            onClick={() => handleDeleteAttendance(attRecord._id)}
                                            className="text-rose-500 hover:text-rose-700 p-1.5 rounded hover:bg-rose-50 cursor-pointer"
                                            title="Delete Attendance Record"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 7. INSTRUCTOR FEEDBACK SUB-TAB */}
                {consoleTab === 'feedback' && (
                  <div className="space-y-4">
                    <div className="border-b pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Trainer Performance Evaluation Feedback</h4>
                    </div>

                    {isStudent ? (
                      <div className="space-y-4">
                        {feedbacks.length === 0 ? (
                          <div className="text-center py-12 text-slate-400">No personal evaluation feedback received yet.</div>
                        ) : (
                          feedbacks.map((f) => (
                            <div key={f._id} className="bg-indigo-50/10 border border-indigo-100 p-5 rounded-2xl">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold text-slate-900">Evaluation Score</span>
                                <div className="flex gap-0.5 text-amber-500">
                                  {Array.from({ length: f.rating || 5 }).map((_, i) => (
                                    <Star key={i} className="h-4 w-4 fill-current" />
                                  ))}
                                </div>
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{f.feedbackText}</p>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {getApprovedAttendees().length === 0 ? (
                          <p className="text-xs text-slate-400">No students available for feedback evaluation.</p>
                        ) : (
                          getApprovedAttendees().map(reg => {
                            const studFeedback = feedbacks.filter(f => f.studentId === reg.studentId);
                            
                            return (
                              <div key={reg._id} className="bg-slate-50 border p-4 rounded-xl flex justify-between items-center">
                                <div>
                                  <strong className="text-slate-900 text-xs block">{reg.studentName}</strong>
                                  <span className="text-[10px] text-slate-400">{reg.studentEmail}</span>
                                  {studFeedback.length > 0 && (
                                    <span className="text-[10px] text-indigo-600 font-semibold block mt-1">
                                      Last Rated: {studFeedback[studFeedback.length - 1].rating} Stars
                                    </span>
                                  )}
                                </div>

                                <button
                                  onClick={() => {
                                    setSelectedStudentForFeedback(reg);
                                    setShowFeedbackModal(true);
                                  }}
                                  className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 cursor-pointer"
                                >
                                  Submit Evaluation
                                </button>
                              </div>
                            );
                          })
                        )}

                        {/* List of Submitted Feedbacks with Delete Button */}
                        <div className="mt-6 space-y-3">
                          <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Submitted Evaluations</h5>
                          {feedbacks.length === 0 ? (
                            <p className="text-xs text-slate-400">No evaluations submitted yet.</p>
                          ) : (
                            <div className="space-y-2">
                              {feedbacks.map(f => {
                                const reg = registrations.find(r => r.studentId === f.studentId);
                                return (
                                  <div key={f._id} className="bg-white border rounded-xl p-3 flex justify-between items-start text-xs shadow-sm">
                                    <div>
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="font-bold text-slate-800">{reg ? reg.studentName : 'Student'}</span>
                                        <div className="flex gap-0.5 text-amber-500">
                                          {Array.from({ length: f.rating || 5 }).map((_, i) => (
                                            <Star key={i} className="h-3 w-3 fill-current" />
                                          ))}
                                        </div>
                                      </div>
                                      <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{f.feedbackText}</p>
                                    </div>
                                    <button
                                      onClick={() => handleDeleteFeedback(f._id)}
                                      className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 cursor-pointer"
                                      title="Delete Feedback"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* MODALS SECTION */}
      
      {/* 1. TRAINING ITEM CREATE/EDIT MODAL */}
      <AnimatePresence>
        {showItemModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
                  {modalMode === 'create' ? 'Host New' : 'Configure'} {modalItemType} Room
                </h3>
                <button onClick={() => setShowItemModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleSaveItem} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Training Title Topic</label>
                  <input type="text" required value={itemForm.title} onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g., Enterprise AWS Cloud Scaling" />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Brief Description Overview</label>
                  <textarea value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20 focus:outline-none" placeholder="Target stack milestones, requirements..." />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Start Date</label>
                    <input type="date" required value={itemForm.startDate} onChange={(e) => setItemForm({ ...itemForm, startDate: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">End Date</label>
                    <input type="date" value={itemForm.endDate} onChange={(e) => setItemForm({ ...itemForm, endDate: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Max Seats Capacity</label>
                    <input type="number" value={itemForm.maxSeats} onChange={(e) => setItemForm({ ...itemForm, maxSeats: Number(e.target.value) })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Registration Deadline</label>
                    <input type="date" value={itemForm.registrationDeadline} onChange={(e) => setItemForm({ ...itemForm, registrationDeadline: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>

                {modalItemType === 'bootcamp' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Tuition Price Scheme</label>
                      <input type="text" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} className="w-full border rounded-xl p-2.5" />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Sessions Schedule</label>
                      <input type="text" value={itemForm.schedule} onChange={(e) => setItemForm({ ...itemForm, schedule: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="Sat & Sun - 9 AM" />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Duration Length</label>
                      <input type="text" value={itemForm.duration} onChange={(e) => setItemForm({ ...itemForm, duration: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="2 Hours" />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Speaker Trainer Name</label>
                      <input type="text" value={itemForm.speaker} onChange={(e) => setItemForm({ ...itemForm, speaker: e.target.value })} className="w-full border rounded-xl p-2.5" />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowItemModal(false)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 cursor-pointer">Deploy Module</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. ADD SESSION MODAL */}
      <AnimatePresence>
        {showSessionModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-900 font-display uppercase">Schedule Live Virtual Classroom</h3>
                <button onClick={() => setShowSessionModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleAddSession} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Day Index</label>
                    <input type="number" required value={sessionForm.day} onChange={(e) => setSessionForm({ ...sessionForm, day: Number(e.target.value) })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Duration</label>
                    <input type="text" value={sessionForm.duration} onChange={(e) => setSessionForm({ ...sessionForm, duration: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. 2 Hours" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Session Title</label>
                  <input type="text" required value={sessionForm.title} onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. Introduction to Cloud Architecture" />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Detailed Description / Syllabus</label>
                  <textarea value={sessionForm.description} onChange={(e) => setSessionForm({ ...sessionForm, description: e.target.value, topics: e.target.value })} rows={2} className="w-full border rounded-xl p-2.5" placeholder="Brief outline of topics covered in this live session" />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1">
                    <label className="block text-slate-700 font-bold mb-1">Session Date</label>
                    <input type="date" required value={sessionForm.date} onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Start Time</label>
                    <input type="text" required value={sessionForm.startTime} onChange={(e) => setSessionForm({ ...sessionForm, startTime: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. 10:00 AM" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">End Time</label>
                    <input type="text" required value={sessionForm.endTime} onChange={(e) => setSessionForm({ ...sessionForm, endTime: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. 12:00 PM" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Instructor Name</label>
                    <input type="text" value={sessionForm.instructorName} onChange={(e) => setSessionForm({ ...sessionForm, instructorName: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="Instructor Name" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Meeting Platform</label>
                    <select value={sessionForm.meetingPlatform} onChange={(e) => setSessionForm({ ...sessionForm, meetingPlatform: e.target.value })} className="w-full border rounded-xl p-2.5">
                      <option value="Google Meet">Google Meet</option>
                      <option value="Zoom">Zoom</option>
                      <option value="Microsoft Teams">Microsoft Teams</option>
                      <option value="Custom URL">Custom URL</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Meeting Join URL</label>
                  <input type="text" required value={sessionForm.meetingLink} onChange={(e) => setSessionForm({ ...sessionForm, meetingLink: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. https://meet.google.com/abc-defg-hij" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Meeting ID (Optional)</label>
                    <input type="text" value={sessionForm.meetingId} onChange={(e) => setSessionForm({ ...sessionForm, meetingId: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. 983 2382 1222" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Passcode / PIN (Optional)</label>
                    <input type="text" value={sessionForm.passcode} onChange={(e) => setSessionForm({ ...sessionForm, passcode: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. 123456" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setShowSessionModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Schedule Classroom</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* UPLOAD SESSION RECORDING MODAL */}
        {showRecModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Upload Class Recording Link</h3>
                <button onClick={() => setShowRecModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleUploadRecordingSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Recording Title</label>
                  <input type="text" required value={recForm.title} onChange={(e) => setRecForm({ ...recForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. Day 1 Live - System Architecture Design" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Format Type</label>
                    <select value={recForm.type} onChange={(e) => setRecForm({ ...recForm, type: e.target.value })} className="w-full border rounded-xl p-2.5">
                      <option value="MP4">MP4 Video File</option>
                      <option value="YouTube">YouTube</option>
                      <option value="Vimeo">Vimeo</option>
                      <option value="Loom">Loom Video</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Recording URL</label>
                    <input type="text" required value={recForm.url} onChange={(e) => setRecForm({ ...recForm, url: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. https://youtube.com/watch?v=..." />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setShowRecModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold cursor-pointer">Save Recording</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* UPLOAD SESSION NOTES MODAL */}
        {showNotesModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Add Session Materials & Notes</h3>
                <button onClick={() => setShowNotesModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleUploadNotesSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Resource Title</label>
                  <input type="text" required value={notesForm.title} onChange={(e) => setNotesForm({ ...notesForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. Lecture Slides - Microservices Design Patterns" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Resource Type</label>
                    <select value={notesForm.type} onChange={(e) => setNotesForm({ ...notesForm, type: e.target.value })} className="w-full border rounded-xl p-2.5">
                      <option value="PDF">PDF document</option>
                      <option value="Slides">Presentation Slides</option>
                      <option value="Markdown">Markdown Notes</option>
                      <option value="Link">External Reference Link</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Resource Link / URL</label>
                    <input type="text" required value={notesForm.url} onChange={(e) => setNotesForm({ ...notesForm, url: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. https://storage.google.com/..." />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Brief Description</label>
                  <textarea value={notesForm.description} onChange={(e) => setNotesForm({ ...notesForm, description: e.target.value })} rows={2} className="w-full border rounded-xl p-2.5" placeholder="Provide extra instructions or context" />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setShowNotesModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Save Resource</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. ADD MATERIAL MODAL */}
      <AnimatePresence>
        {showMaterialModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Upload Material</h3>
                <button onClick={() => setShowMaterialModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleAddMaterial} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Material Title</label>
                  <input type="text" required value={materialForm.title} onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. AWS Setup Slides" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Type Format</label>
                    <select value={materialForm.type} onChange={(e) => setMaterialForm({ ...materialForm, type: e.target.value })} className="w-full border rounded-xl p-2.5">
                      <option value="PDF">PDF Document</option>
                      <option value="Slides">Slideshow</option>
                      <option value="Video">Video Link</option>
                      <option value="Repository">Code Repository</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">URL Reference</label>
                    <input type="text" required value={materialForm.url} onChange={(e) => setMaterialForm({ ...materialForm, url: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="https://..." />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Brief description</label>
                  <input type="text" value={materialForm.description} onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowMaterialModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Save Resource</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. ADD ANNOUNCEMENT MODAL */}
      <AnimatePresence>
        {showAnnouncementModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Post Announcement</h3>
                <button onClick={() => setShowAnnouncementModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleAddAnnouncement} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Announcement Title</label>
                  <input type="text" required value={announcementForm.title} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="e.g. Server submission deadline updated" />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Content Text</label>
                  <textarea required value={announcementForm.content} onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })} className="w-full border rounded-xl p-2.5 h-24" placeholder="Announcement details..." />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowAnnouncementModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Broadcast Post</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. ADD ASSIGNMENT MODAL */}
      <AnimatePresence>
        {showAssignmentModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Create Assignment</h3>
                <button onClick={() => setShowAssignmentModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleAddAssignment} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Assignment Title</label>
                  <input type="text" required value={assignmentForm.title} onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Criteria instructions</label>
                  <textarea value={assignmentForm.description} onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })} className="w-full border rounded-xl p-2.5 h-20" placeholder="Repository fork requirements..." />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Due Date</label>
                    <input type="date" required value={assignmentForm.dueDate} onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })} className="w-full border rounded-xl p-2.5" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Max Evaluation Points</label>
                    <input type="number" required value={assignmentForm.maxPoints} onChange={(e) => setAssignmentForm({ ...assignmentForm, maxPoints: Number(e.target.value) })} className="w-full border rounded-xl p-2.5" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowAssignmentModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Save Assignment</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. STUDENT SUBMIT ASSIGNMENT MODAL */}
      <AnimatePresence>
        {showSubmissionModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Submit Solution</h3>
                <button onClick={() => setShowSubmissionModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleSubmission} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Project Solution Link / Git Repo URL</label>
                  <input type="url" required value={submissionForm.fileUrl} onChange={(e) => setSubmissionForm({ ...submissionForm, fileUrl: e.target.value })} className="w-full border rounded-xl p-2.5 focus:outline-none" placeholder="https://github.com/..." />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Qualitative explanations / remarks</label>
                  <textarea value={submissionForm.submissionText} onChange={(e) => setSubmissionForm({ ...submissionForm, submissionText: e.target.value })} className="w-full border rounded-xl p-2.5 h-16" placeholder="Deployments coordinates..." />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowSubmissionModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Hand-in Assignment</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. GRADE SUBMISSION MODAL */}
      <AnimatePresence>
        {showGradeModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Evaluate Student Solution</h3>
                <button onClick={() => setShowGradeModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleGradeSubmission} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Score Grade (Points)</label>
                  <input type="number" required value={gradeForm.grade} onChange={(e) => setGradeForm({ ...gradeForm, grade: Number(e.target.value) })} className="w-full border rounded-xl p-2.5" />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Review qualitative feedback</label>
                  <textarea value={gradeForm.feedback} onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })} className="w-full border rounded-xl p-2.5 h-20" placeholder="Strengths, code quality parameters..." />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowGradeModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold cursor-pointer">Submit Grade Evaluation</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 8. STUDENT TAKE QUIZ ATTEMPT MODAL */}
      <AnimatePresence>
        {showQuizAttemptModal && activeQuizForAttempt && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-display uppercase">{activeQuizForAttempt.title}</h3>
                  <span className="text-[10px] text-slate-400">{activeQuizForAttempt.description}</span>
                </div>
                <button onClick={() => setShowQuizAttemptModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>

              <div className="space-y-6 text-xs mb-6">
                {activeQuizForAttempt.questions.map((q: any, qIdx: number) => (
                  <div key={qIdx} className="bg-slate-50 border p-4 rounded-xl space-y-3">
                    <strong className="block text-slate-950 font-bold">Q{qIdx + 1}: {q.questionText}</strong>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt: string, optIdx: number) => (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            const updated = [...quizAnswers];
                            updated[qIdx] = optIdx;
                            setQuizAnswers(updated);
                          }}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs font-medium transition ${
                            quizAnswers[qIdx] === optIdx 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow' 
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" onClick={() => setShowQuizAttemptModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                <button type="button" onClick={handleSubmitQuiz} className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold cursor-pointer">Submit Attempt Block</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 9. SUBMIT FEEDBACK EVALUATION MODAL */}
      <AnimatePresence>
        {showFeedbackModal && selectedStudentForFeedback && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Student evaluation feedback</h3>
                <button onClick={() => setShowFeedbackModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleAddFeedbackSubmit} className="space-y-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Recipient Student</span>
                  <strong className="text-sm text-slate-900 block font-bold mt-0.5">{selectedStudentForFeedback.studentName}</strong>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Star Performance Rating (1-5)</label>
                  <div className="flex gap-1.5 mt-1">
                    {[1, 2, 3, 4, 5].map((stars) => (
                      <button
                        key={stars}
                        type="button"
                        onClick={() => setFeedbackForm({ ...feedbackForm, rating: stars })}
                        className="text-amber-400 hover:scale-110 transition cursor-pointer"
                      >
                        <Star className={`h-6 w-6 ${feedbackForm.rating >= stars ? 'fill-current' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Qualitative evaluation details</label>
                  <textarea required value={feedbackForm.feedbackText} onChange={(e) => setFeedbackForm({ ...feedbackForm, feedbackText: e.target.value })} className="w-full border rounded-xl p-2.5 h-24" placeholder="Milestones completed, suggestions..." />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowFeedbackModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Transmit Feedback</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 10. ADD QUIZ MODAL */}
      <AnimatePresence>
        {showQuizModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-xs font-bold text-slate-900 font-display uppercase">Create Multi-Question Quiz</h3>
                <button onClick={() => setShowQuizModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleAddQuiz} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Quiz Title</label>
                  <input type="text" required value={quizForm.title} onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })} className="w-full border rounded-xl p-2.5" />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Instructions Overview</label>
                  <input type="text" value={quizForm.description} onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })} className="w-full border rounded-xl p-2.5" placeholder="Simple MCQs test" />
                </div>
                
                <div className="border-t pt-4 space-y-4">
                  <strong className="block text-xs uppercase text-slate-500 tracking-wider">Configure Questions Blocks</strong>
                  {quizForm.questions.map((q: any, qIdx: number) => (
                    <div key={qIdx} className="bg-slate-50 border p-4 rounded-xl space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase">Question {qIdx + 1} Text</label>
                        <input type="text" required value={q.questionText} onChange={(e) => {
                          const updatedQ = [...quizForm.questions];
                          updatedQ[qIdx].questionText = e.target.value;
                          setQuizForm({ ...quizForm, questions: updatedQ });
                        }} className="w-full border bg-white rounded-xl p-2.5 mt-1" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {q.options.map((opt: string, optIdx: number) => (
                          <div key={optIdx}>
                            <label className="text-[9px] text-slate-500 font-semibold uppercase">Option {optIdx + 1}</label>
                            <input type="text" required value={opt} onChange={(e) => {
                              const updatedQ = [...quizForm.questions];
                              updatedQ[qIdx].options[optIdx] = e.target.value;
                              setQuizForm({ ...quizForm, questions: updatedQ });
                            }} className="w-full border bg-white rounded-xl p-2.5 mt-0.5" />
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase">Correct Answer (Option Index)</label>
                          <select value={q.correctAnswer} onChange={(e) => {
                            const updatedQ = [...quizForm.questions];
                            updatedQ[qIdx].correctAnswer = Number(e.target.value);
                            setQuizForm({ ...quizForm, questions: updatedQ });
                          }} className="w-full border bg-white rounded-xl p-2.5 mt-1">
                            <option value={0}>Option 1</option>
                            <option value={1}>Option 2</option>
                            <option value={2}>Option 3</option>
                            <option value={3}>Option 4</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase">Evaluation Points</label>
                          <input type="number" value={q.points} onChange={(e) => {
                            const updatedQ = [...quizForm.questions];
                            updatedQ[qIdx].points = Number(e.target.value);
                            setQuizForm({ ...quizForm, questions: updatedQ });
                          }} className="w-full border bg-white rounded-xl p-2.5 mt-1" />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setQuizForm({
                        ...quizForm,
                        questions: [...quizForm.questions, { questionText: '', options: ['', '', '', ''], correctAnswer: 0, points: 10 }]
                      });
                    }}
                    className="w-full text-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold p-2 rounded-xl transition cursor-pointer"
                  >
                    + Add Question Block
                  </button>
                </div>

                <div className="flex justify-end gap-2 border-t pt-4">
                  <button type="button" onClick={() => setShowQuizModal(false)} className="px-4 py-2 border rounded-xl font-bold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer">Publish Quiz</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 11. IN-APP CONFIRMATION DIALOG OVERLAY */}
      <AnimatePresence>
        {confirmConfig.isOpen && (
          <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-[3px] flex justify-center items-center z-[100] p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100"
            >
              <h3 className="text-sm font-bold text-slate-900 mb-2 uppercase tracking-wide font-display">
                {confirmConfig.title}
              </h3>
              <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                {confirmConfig.message}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    console.log("Confirmation result: false");
                    setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmConfig.onConfirm}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-sm transition cursor-pointer"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 12. IN-APP TOAST COMPONENT */}
      <AnimatePresence>
        {toast.isOpen && (
          <div className="fixed bottom-6 right-6 z-[110]">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className={`px-5 py-3.5 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-3.5 backdrop-blur-md ${
                toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                  : 'bg-rose-50 border-rose-100 text-rose-800'
              }`}
            >
              <span className="flex-1">{toast.message}</span>
              <button
                onClick={() => setToast((prev) => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-600 font-extrabold text-sm ml-2"
              >
                &times;
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
