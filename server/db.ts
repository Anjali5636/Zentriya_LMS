import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Database Collections Interfaces
export interface User {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'trainer' | 'student';
  status?: string;
  failedLoginAttempts?: number;
  lockedTime?: string;
  lockReason?: string;
  profile: {
    avatar?: string;
    bio?: string;
    phone?: string;
    specialization?: string;
    department?: string;
    skills?: string[];
    designation?: string;
    experience?: string;
  };
  createdAt: string;
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  category: string;
  trainerId: string;
  trainerIds?: string[]; // Multiple trainers support
  duration: string; // e.g., "12 Weeks"
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'published' | 'draft' | 'Completed' | 'Archived' | 'Active'; // Extend statuses
  thumbnail: string;
  enrolledStudents: string[]; // student userIds
  createdAt: string;
}

export interface CourseModule {
  _id: string;
  courseId: string;
  title: string;
  order: number;
  createdAt: string;
}

export interface Video {
  _id: string;
  courseId: string;
  moduleId?: string; // Modular organization support
  title: string;
  url: string; // YouTube/Vimeo embed or direct URL
  duration: string; // e.g., "15:24"
  order: number;
  isPreview?: boolean; // Preview video support
  createdAt: string;
}

export interface Material {
  _id: string;
  courseId: string;
  moduleId?: string; // Modular organization support
  title: string;
  fileType: 'pdf' | 'doc' | 'zip' | 'link' | 'ppt' | 'docx';
  fileUrl: string;
  description: string;
  createdAt: string;
}

export interface Assignment {
  _id: string;
  assignmentId?: string;
  courseId: string;
  trainerId?: string;
  moduleId?: string; // Modular organization support
  title: string;
  description: string;
  dueDate: string;
  maxPoints: number;
  passMarks?: number;
  attachments?: { name: string; url: string; fileType: string }[];
  externalLinks?: string[];
  status?: 'published' | 'draft';
  createdAt: string;
}

export interface Submission {
  _id: string;
  submissionId?: string;
  assignmentId: string;
  studentId: string;
  submissionText?: string;
  fileUrl?: string;
  submittedFile?: { name: string; url: string; size?: string };
  grade?: string; // e.g., "95" or "A+"
  marks?: number;
  feedback?: string;
  result?: 'Pass' | 'Fail';
  submittedAt: string;
  status: 'Not Submitted' | 'Submitted' | 'Under Review' | 'Graded' | 'pending' | 'graded';
}

export interface Test {
  _id: string;
  courseId: string;
  trainerId?: string;
  moduleId?: string; // Modular organization support
  title: string;
  description?: string;
  instructions?: string;
  status?: 'published' | 'draft';
  passingMarks?: number;
  totalMarks?: number;
  duration: number; // in minutes
  settings?: {
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    showResultImmediately: boolean;
    showCorrectAnswers: boolean;
    maxAttempts: number;
    startDate?: string;
    endDate?: string;
  };
  questions: {
    questionText: string;
    type?: 'single' | 'multiple' | 'true_false' | 'fill_in_the_blank';
    options: string[];
    correctAnswer?: any;
    correctOptionIndex: number;
    image?: string;
    marks?: number;
    explanation?: string;
  }[];
  createdAt: string;
}

export interface Result {
  _id: string;
  testId: string;
  quizId?: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  courseTitle?: string;
  quizTitle?: string;
  score: number;
  totalQuestions: number;
  percentage?: number;
  result?: 'Pass' | 'Fail';
  answers: any;
  submittedAt: string;
  timeTaken?: number;
  trainerRemarks?: string;
}

export interface Attendance {
  _id: string;
  studentId: string;
  studentName?: string;
  courseId: string;
  courseTitle?: string;
  trainerId?: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'late';
  remarks?: string;
  markedBy: string; // trainer/admin userId
  createdAt?: string;
  updatedAt?: string;
}

export interface Certificate {
  _id: string;
  studentId: string;
  courseId: string;
  workshopId?: string;
  bootcampId?: string;
  certificateId: string; // e.g., ZENTRIYA-LMS-XXXX
  issuedAt: string;
  grade: string;
  trainerId: string;
  issueDate: string;
  completionDate: string;
  certificateNumber: string;
  verificationCode: string;
  status: 'Active' | 'Revoked' | 'Pending Approval';
  pdfUrl: string;
  createdAt: string;
}

export interface Internship {
  _id: string;
  title: string;
  description: string;
  companyName: string;
  duration: string; // e.g., "6 Months"
  stipend: string; // e.g., "₹15,000/Month"
  location: string; // e.g., "Hyderabad (Hybrid)"
  status: 'open' | 'closed' | 'Published' | 'Draft' | 'Completed' | 'Active' | 'Open';
  applicants: string[]; // student userIds
  createdAt: string;
  startDate: string;
  endDate: string;
  requiredSkills: string[];
  
  // New Sprint 6 fields
  department?: string;
  technologies?: string[];
  mentorId?: string; // assigned mentor/trainer user ID
  mentorName?: string;
  mode?: 'Online' | 'Offline' | 'Hybrid';
  maxStudents?: number;
  remainingSeats?: number;
  coverImage?: string;
  descriptionPdf?: string;
}

export interface InternshipApplication {
  _id: string;
  internshipId: string;
  studentId: string;
  status: 'Pending' | 'Approved' | 'In Progress' | 'Completed' | 'Rejected' | 'Offer Accepted' | 'Offer Rejected';
  progress: number; // 0 to 100
  startDate: string;
  endDate: string;
  hasCertificate: boolean;
  certificateId?: string;
  createdAt: string;
}

export interface InternshipTask {
  _id: string;
  internshipId: string;
  trainerId: string; // mentor / creator
  title: string;
  description: string;
  deadline: string; // YYYY-MM-DD
  maxMarks: number;
  attachment?: string; // URL or file details
  submissionType: 'PDF' | 'DOCX' | 'ZIP' | 'GitHub Link' | 'Live URL' | 'Notes' | string;
  taskType: 'Daily Task' | 'Weekly Task' | 'Mini Project' | 'Final Project';
  createdAt: string;
}

export interface InternshipSubmission {
  _id: string;
  taskId: string;
  internshipId: string;
  studentId: string;
  studentName?: string;
  pdfUrl?: string;
  docxUrl?: string;
  zipUrl?: string;
  githubLink?: string;
  liveUrl?: string;
  notes?: string;
  marks?: number;
  feedback?: string;
  status: 'Submitted' | 'Graded' | 'Rejected' | 'Resubmission Requested';
  submittedAt: string;
  gradedAt?: string;
}

export interface MentorFeedback {
  _id: string;
  internshipId: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  rating: number; // 1-5 stars
  remarks: string;
  createdAt: string;
}

export interface InternshipProgress {
  _id: string;
  internshipId: string;
  studentId: string;
  taskCompletionRate: number; // %
  submissionRate: number; // %
  attendanceRate: number; // %
  assignmentRate: number; // %
  quizRate: number; // %
  overallProgress: number; // %
  mentorRating: number;
  completionStatus: 'In Progress' | 'Completed';
  updatedAt: string;
}

export interface InternshipCertificate {
  _id: string;
  studentId: string;
  internshipId: string;
  studentName: string;
  internshipName: string;
  duration: string;
  mentorName: string;
  issueDate: string;
  certificateId: string;
  verificationCode: string;
  pdfUrl: string;
  createdAt: string;
}

export interface InternshipEnrollment {
  _id: string;
  internshipId: string;
  studentId: string;
  enrolledAt: string;
}

export interface Workshop {
  _id: string;
  title: string;
  category: string;
  description: string;
  trainerId: string;
  coTrainers?: string[];
  department?: string;
  techStack?: string[];
  skillLevel?: 'Beginner' | 'Intermediate' | 'Advanced';
  mode?: 'Online' | 'Offline' | 'Hybrid';
  venue?: string;
  link: string; // meeting link
  bannerImage?: string;
  thumbnail?: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  registrationDeadline?: string; // YYYY-MM-DD
  maxSeats?: number;
  duration?: string;
  prerequisites?: string;
  learningOutcomes?: string[];
  agenda?: string;
  resources?: string[];
  certificateEligible?: boolean;
  attendanceRequired?: boolean;
  status: 'Draft' | 'Published' | 'Archived';
  published?: boolean;
  isPublished?: boolean;
  visibility?: string;
  enrollmentOpen?: boolean;
  archived?: boolean;
  deleted?: boolean;
  date?: string; // Backwards compatibility YYYY-MM-DD
  time?: string; // Backwards compatibility HH:MM AM/PM
  speaker?: string; // Backwards compatibility
  createdAt: string;
}

export interface Bootcamp {
  _id: string;
  title: string;
  category: string;
  description: string;
  trainerId: string;
  instructorId?: string;
  coTrainers?: string[];
  department?: string;
  techStack?: string[];
  skillLevel?: 'Beginner' | 'Intermediate' | 'Advanced';
  mode?: 'Online' | 'Offline' | 'Hybrid';
  venue?: string;
  link: string; // meeting link
  bannerImage?: string;
  thumbnail?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  registrationDeadline?: string; // YYYY-MM-DD
  maxSeats?: number;
  duration?: string;
  prerequisites?: string;
  learningOutcomes?: string[];
  agenda?: string;
  resources?: string[];
  certificateEligible?: boolean;
  attendanceRequired?: boolean;
  status: 'Draft' | 'Published' | 'Archived';
  published?: boolean;
  isPublished?: boolean;
  visibility?: string;
  enrollmentOpen?: boolean;
  archived?: boolean;
  deleted?: boolean;
  schedule: string; // e.g., "6:00 PM - 8:00 PM IST"
  price: string; // e.g., "₹4,999" or "Free"
  createdAt: string;
}

export interface WorkshopRegistration {
  _id: string;
  itemId: string; // workshopId or bootcampId
  itemType: 'workshop' | 'bootcamp';
  studentId: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed';
  createdAt: string;
  progress?: number;
  progressPercentage?: number;
  overallProgress?: number;
}

export interface WorkshopSession {
  _id: string;
  itemId: string; // workshopId or bootcampId
  itemType: 'workshop' | 'bootcamp';
  day: number;
  title: string;
  topics: string;
  duration: string;
  recordingLink?: string;
  meetingLink?: string;
  createdAt: string;

  // Virtual Classroom Fields
  description?: string;
  date?: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  instructorId?: string;
  instructorName?: string;
  meetingPlatform?: 'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Custom URL' | string;
  meetingId?: string;
  passcode?: string;
  status?: 'Upcoming' | 'Live' | 'Completed' | 'Cancelled';
}

export interface Session {
  _id: string;
  itemId: string; // workshopId or bootcampId
  itemType: 'workshop' | 'bootcamp';
  day: number;
  title: string;
  description: string;
  topics: string;
  duration: string;
  recordingLink?: string;
  meetingLink?: string;
  createdAt: string;

  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  instructorId: string;
  instructorName: string;
  meetingPlatform: 'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Custom URL' | string;
  meetingId: string;
  passcode?: string;
  status: 'Upcoming' | 'Live' | 'Completed' | 'Cancelled';
}

export interface SessionAttendance {
  _id: string;
  studentId: string;
  workshopId: string; // itemId
  sessionId: string;
  joinTime: string;
  leaveTime?: string;
  duration?: string;
  attendancePercentage: number;
  status: 'Present' | 'Absent';
  lateJoin: boolean;
  earlyExit: boolean;
  createdAt: string;
}

export interface SessionRecording {
  _id: string;
  sessionId: string;
  type: 'Google Drive' | 'YouTube' | 'MP4' | string;
  title: string;
  url: string;
  createdAt: string;
}

export interface SessionNote {
  _id: string;
  sessionId: string;
  title: string;
  type: 'PDF' | 'Slides' | 'Link' | 'Markdown' | string;
  url: string;
  description?: string;
  createdAt: string;
}

export interface SessionReminder {
  _id: string;
  userId: string;
  sessionId: string;
  type: '24 Hours' | '1 Hour' | '15 Minutes' | string;
  sent: boolean;
  createdAt: string;
}

export interface WorkshopMaterial {
  _id: string;
  itemId: string; // workshopId or bootcampId
  itemType: 'workshop' | 'bootcamp';
  title: string;
  type: 'slides' | 'pdf' | 'zip' | 'video' | 'link';
  url: string;
  description?: string;
  createdAt: string;
}

export interface WorkshopAnnouncement {
  _id: string;
  itemId: string;
  itemType: 'workshop' | 'bootcamp';
  title: string;
  content: string;
  createdAt: string;
}

export interface WorkshopAssignment {
  _id: string;
  itemId: string;
  itemType: 'workshop' | 'bootcamp';
  title: string;
  description: string;
  dueDate: string;
  maxPoints: number;
  createdAt: string;
}

export interface WorkshopSubmission {
  _id: string;
  assignmentId: string;
  studentId: string;
  fileUrl?: string;
  submissionText?: string;
  grade?: string;
  feedback?: string;
  createdAt: string;
}

export interface WorkshopQuizQuestion {
  questionText: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

export interface WorkshopQuiz {
  _id: string;
  itemId: string;
  itemType: 'workshop' | 'bootcamp';
  title: string;
  description: string;
  questions: WorkshopQuizQuestion[];
  createdAt: string;
}

export interface WorkshopQuizAttempt {
  _id: string;
  quizId: string;
  studentId: string;
  score: number;
  totalPoints: number;
  answers: number[];
  createdAt: string;
}

export interface WorkshopAttendance {
  _id: string;
  itemId: string;
  itemType: 'workshop' | 'bootcamp';
  sessionId: string;
  studentId: string;
  status: 'Present' | 'Absent';
  createdAt: string;
}

export interface WorkshopFeedback {
  _id: string;
  itemId: string;
  itemType: 'workshop' | 'bootcamp';
  studentId: string;
  trainerId: string;
  feedbackText: string;
  rating?: number;
  createdAt: string;
}

export interface Notification {
  _id: string;
  userId: string; // targeted user, or "all"
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface VideoProgress {
  _id: string;
  studentId: string;
  courseId: string;
  videoId: string;
  completed: boolean;
  createdAt: string;
}

export interface StudentProgress {
  _id: string;
  studentId: string;
  courseId: string;
  completedVideos: string[]; // videoIds
  completedAssignments: string[]; // assignmentIds
  completedQuizzes: { testId: string; score: number; totalQuestions: number }[];
  attendancePercentage: number;
  internshipProgress: number; // 0 to 100
  hasCertificate: boolean;
  overallProgress: number; // 0 to 100
  updatedAt: string;
}

export interface Enrollment {
  _id: string;
  studentId: string;
  courseId: string;
  status: 'Active' | 'Completed';
  progress: number;
  enrolledAt: string;
  completedAt: string | null;
  // legacy fallbacks for maximum compatibility
  enrollmentDate?: string;
  progressPercentage?: number;
}

export interface CourseAssignment {
  _id: string;
  studentId: string;
  courseId: string;
  assignedBy: string; // admin user ID
  assignedDate: string;
  status: 'Active' | 'Completed';
  progress: number;
}

export interface SystemSettings {
  _id: string;
  companyName: string;
  companyLogo: string;
  companyAddress: string;
  supportEmail: string;
  supportPhone: string;
  websiteUrl: string;
  timeZone: string;
  currency: string;
  language: string;
  academicYear: string;
  defaultTheme: 'light' | 'dark';
  footerCopyright: string;
  lmsLogo: string;
  loginScreenLogo: string;
  sidebarLogo: string;
  browserFavicon: string;
  homepageBannerImage: string;
  primaryColor: string;
  secondaryColor: string;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSpecial: boolean;
  passwordExpiryDays: number;
  maxLoginAttempts: number;
  sessionTimeout: number;
  autoLogout: boolean;
  rememberMeEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpSenderEmail: string;
  smtpSenderName: string;
  maxUploadSize: number;
  allowedFileTypes: string[];
  autoBackupEnabled?: boolean;
  autoBackupFrequency?: 'daily' | 'weekly' | 'monthly';
  autoBackupTime?: string;
  backupRetentionCount?: number;
  lastBackupTime?: string;
  nextBackupTime?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RolePermission {
  _id: string;
  role: 'admin' | 'trainer' | 'student';
  permissions: {
    [module: string]: {
      view: boolean;
      create: boolean;
      edit: boolean;
      delete: boolean;
      export: boolean;
      manage: boolean;
    };
  };
}

export interface AuditLog {
  _id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  module: string;
  ipAddress?: string;
  description?: string;
}

// Full Database Schema
export interface DatabaseSchema {
  users: User[];
  courses: Course[];
  course_modules: CourseModule[];
  videos: Video[];
  materials: Material[];
  assignments: Assignment[];
  submissions: Submission[];
  tests: Test[];
  results: Result[];
  attendance: Attendance[];
  certificates: Certificate[];
  internships: Internship[];
  internship_applications: InternshipApplication[];
  internship_tasks: InternshipTask[];
  internship_submissions: InternshipSubmission[];
  mentor_feedbacks: MentorFeedback[];
  internship_progresses: InternshipProgress[];
  internship_certificates: InternshipCertificate[];
  internship_enrollments: InternshipEnrollment[];
  workshops: Workshop[];
  bootcamps: Bootcamp[];
  workshop_registrations: WorkshopRegistration[];
  workshop_sessions: WorkshopSession[];
  workshop_materials: WorkshopMaterial[];
  workshop_announcements: WorkshopAnnouncement[];
  workshop_assignments: WorkshopAssignment[];
  workshop_submissions: WorkshopSubmission[];
  workshop_quizzes: WorkshopQuiz[];
  workshop_quiz_attempts: WorkshopQuizAttempt[];
  workshop_attendance: WorkshopAttendance[];
  workshop_feedbacks: WorkshopFeedback[];
  workshop_material_reviews: any[];
  notifications: Notification[];
  video_progress: VideoProgress[];
  student_progress: StudentProgress[];
  enrollments: Enrollment[];
  course_assignments: CourseAssignment[];
  system_settings: SystemSettings[];
  role_permissions: RolePermission[];
  audit_logs: AuditLog[];
  sessions: Session[];
  session_attendance: SessionAttendance[];
  session_recordings: SessionRecording[];
  session_notes: SessionNote[];
  session_reminders: SessionReminder[];
}

// Utility to generate hash
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Seed Data
const DEFAULT_TRAINER_ID = 'user_trainer_1';
const DEFAULT_STUDENT_ID = 'user_student_1';
const DEFAULT_COURSE_ID = 'course_1';

const INITIAL_DB: DatabaseSchema = {
  users: [
    {
      _id: 'user_admin_1',
      name: 'Srinivas Rao',
      email: 'admin@zentriya.com',
      passwordHash: hashPassword('admin123'),
      role: 'admin',
      profile: {
        bio: 'Principal Administrator & CEO of Zentriya IT Solutions.',
        phone: '+91 98765 43210',
        department: 'Management'
      },
      createdAt: new Date('2026-01-01').toISOString()
    },
    {
      _id: DEFAULT_TRAINER_ID,
      name: 'Rajesh Kumar',
      email: 'trainer@zentriya.com',
      passwordHash: hashPassword('trainer123'),
      role: 'trainer',
      profile: {
        bio: 'Senior Full Stack Developer & Academic Head. 10+ years of tech experience.',
        phone: '+91 98765 43211',
        department: 'Web Engineering',
        specialization: 'MERN Stack, Cloud Native DevOps',
        skills: ['React', 'Node.js', 'MongoDB', 'Docker', 'Kubernetes']
      },
      createdAt: new Date('2026-01-05').toISOString()
    },
    {
      _id: DEFAULT_STUDENT_ID,
      name: 'Anjali Gupta',
      email: 'student@zentriya.com',
      passwordHash: hashPassword('student123'),
      role: 'student',
      profile: {
        bio: 'CS Student & Intern at Zentriya IT Solutions, eager to master full-stack development.',
        phone: '+91 98765 43212',
        department: 'Information Technology',
        skills: ['HTML', 'CSS', 'JavaScript']
      },
      createdAt: new Date('2026-06-01').toISOString()
    }
  ],
  courses: [
    {
      _id: DEFAULT_COURSE_ID,
      title: 'Full Stack Web Development (MERN Stack)',
      description: 'Master frontend and backend engineering. Build complete SaaS applications with React, Express, Node, and MongoDB Atlas.',
      category: 'Web Development',
      trainerId: DEFAULT_TRAINER_ID,
      duration: '12 Weeks',
      difficulty: 'Intermediate',
      status: 'published',
      thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=500&auto=format&fit=crop&q=60',
      enrolledStudents: [DEFAULT_STUDENT_ID],
      createdAt: new Date('2026-06-01').toISOString()
    },
    {
      _id: 'course_2',
      title: 'Cloud Native DevOps & Microservices',
      description: 'Learn modern delivery pipelines with Docker, Kubernetes, Jenkins, CI/CD, and AWS infrastructure management.',
      category: 'DevOps & Cloud',
      trainerId: DEFAULT_TRAINER_ID,
      duration: '8 Weeks',
      difficulty: 'Advanced',
      status: 'published',
      thumbnail: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=500&auto=format&fit=crop&q=60',
      enrolledStudents: [],
      createdAt: new Date('2026-06-10').toISOString()
    }
  ],
  course_modules: [
    {
      _id: 'module_1_1',
      courseId: 'course_1',
      title: 'Module 1 - Introduction & Environment Setup',
      order: 1,
      createdAt: new Date('2026-06-01').toISOString()
    },
    {
      _id: 'module_1_2',
      courseId: 'course_1',
      title: 'Module 2 - React & Frontend Orchestration',
      order: 2,
      createdAt: new Date('2026-06-02').toISOString()
    }
  ],
  videos: [
    {
      _id: 'video_1',
      courseId: DEFAULT_COURSE_ID,
      moduleId: 'module_1_1',
      title: 'Course Introduction & MERN Overview',
      url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', // Placeholder video URL
      duration: '15:30',
      order: 1,
      isPreview: true,
      createdAt: new Date('2026-06-02').toISOString()
    },
    {
      _id: 'video_2',
      courseId: DEFAULT_COURSE_ID,
      moduleId: 'module_1_1',
      title: 'Node.js & Express Server Setup',
      url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      duration: '24:15',
      order: 2,
      createdAt: new Date('2026-06-03').toISOString()
    },
    {
      _id: 'video_3',
      courseId: DEFAULT_COURSE_ID,
      moduleId: 'module_1_2',
      title: 'REST APIs & Route Parameters',
      url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      duration: '18:45',
      order: 3,
      createdAt: new Date('2026-06-05').toISOString()
    }
  ],
  materials: [
    {
      _id: 'material_1',
      courseId: DEFAULT_COURSE_ID,
      title: 'MERN Bootcamp Reference Manual',
      fileType: 'pdf',
      fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      description: 'Comprehensive guide covering Node, Express, MongoDB Atlas setup, and React hooks.',
      createdAt: new Date('2026-06-02').toISOString()
    },
    {
      _id: 'material_2',
      courseId: DEFAULT_COURSE_ID,
      title: 'ExpressJS Routing Cheatsheet',
      fileType: 'pdf',
      fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      description: 'A handy checklist for setting up routers, controller actions, and error handling.',
      createdAt: new Date('2026-06-04').toISOString()
    }
  ],
  assignments: [
    {
      _id: 'assignment_1',
      courseId: DEFAULT_COURSE_ID,
      title: 'Task 1: Simple Express REST API',
      description: 'Build an Express app with endpoints to GET, POST, PUT, and DELETE notes. Save data in-memory and verify using Postman.',
      dueDate: '2026-07-05',
      maxPoints: 100,
      createdAt: new Date('2026-06-20').toISOString()
    }
  ],
  submissions: [
    {
      _id: 'sub_1',
      assignmentId: 'assignment_1',
      studentId: DEFAULT_STUDENT_ID,
      submissionText: 'GitHub Link: https://github.com/anjali-gupta/zentriya-express-api. I completed the REST endpoints and tested the custom middleware successfully.',
      fileUrl: 'https://github.com/anjali-gupta/zentriya-express-api',
      grade: undefined,
      feedback: undefined,
      submittedAt: new Date('2026-06-24T14:30:00Z').toISOString(),
      status: 'pending'
    }
  ],
  tests: [
    {
      _id: 'test_1',
      courseId: DEFAULT_COURSE_ID,
      title: 'Node.js Basics Quiz',
      duration: 10,
      questions: [
        {
          questionText: 'Which Node.js core module is used to create servers?',
          options: ['fs', 'http', 'path', 'url'],
          correctOptionIndex: 1
        },
        {
          questionText: 'What package manager is installed by default with Node.js?',
          options: ['pip', 'npm', 'gem', 'composer'],
          correctOptionIndex: 1
        },
        {
          questionText: 'Which method is used in Express to receive POST request data?',
          options: ['req.body', 'req.query', 'req.params', 'req.headers'],
          correctOptionIndex: 0
        }
      ],
      createdAt: new Date('2026-06-15').toISOString()
    }
  ],
  results: [],
  attendance: [
    {
      _id: 'att_1',
      studentId: DEFAULT_STUDENT_ID,
      courseId: DEFAULT_COURSE_ID,
      date: '2026-06-20',
      status: 'present',
      markedBy: DEFAULT_TRAINER_ID
    },
    {
      _id: 'att_2',
      studentId: DEFAULT_STUDENT_ID,
      courseId: DEFAULT_COURSE_ID,
      date: '2026-06-22',
      status: 'present',
      markedBy: DEFAULT_TRAINER_ID
    },
    {
      _id: 'att_3',
      studentId: DEFAULT_STUDENT_ID,
      courseId: DEFAULT_COURSE_ID,
      date: '2026-06-25',
      status: 'present',
      markedBy: DEFAULT_TRAINER_ID
    }
  ],
  certificates: [],
  internship_applications: [],
  internships: [
    {
      _id: 'intern_1',
      title: 'Full-Stack Developer Intern',
      description: 'Work on live commercial applications under the mentorship of senior engineers at Zentriya IT Solutions. Gain hands-on React & Node experience.',
      companyName: 'Zentriya IT Solutions',
      duration: '6 Months',
      stipend: '₹12,000 - ₹18,000/Month',
      location: 'Hyderabad (Hybrid)',
      status: 'open',
      applicants: [DEFAULT_STUDENT_ID],
      startDate: '2026-07-01',
      endDate: '2026-12-31',
      requiredSkills: ['React', 'Node.js', 'Express', 'MongoDB'],
      createdAt: new Date('2026-06-18').toISOString()
    },
    {
      _id: 'intern_2',
      title: 'DevOps & AWS Cloud Trainee',
      description: 'Configure CI/CD pipelines, monitor container deployments, and learn CloudFormation/Terraform orchestration practices.',
      companyName: 'Zentriya Tech Labs',
      duration: '3 Months',
      stipend: '₹10,000/Month',
      location: 'Bangalore (Remote)',
      status: 'open',
      applicants: [],
      startDate: '2026-07-10',
      endDate: '2026-10-10',
      requiredSkills: ['AWS', 'Docker', 'GitHub Actions', 'Linux'],
      createdAt: new Date('2026-06-22').toISOString()
    },
    {
      _id: 'intern_3',
      title: 'React Frontend Developer Intern',
      description: 'Design responsive dashboard user interfaces, integrate server-side REST APIs, and build reusable components under active design systems.',
      companyName: 'Zentriya Solutions',
      duration: '3 Months',
      stipend: '₹15,000/Month',
      location: 'Remote',
      status: 'closed',
      applicants: [DEFAULT_STUDENT_ID],
      startDate: '2026-01-05',
      endDate: '2026-04-05',
      requiredSkills: ['React', 'Tailwind CSS', 'JavaScript', 'REST APIs'],
      createdAt: new Date('2026-01-01').toISOString()
    }
  ],
  workshops: [
    {
      _id: 'workshop_1',
      title: 'Deploying React Apps on Cloud Containers',
      category: 'Cloud & DevOps',
      description: 'A 2-hour interactive session on Dockerizing React applications and deploying them on AWS ECS & Google Cloud Run.',
      trainerId: 'user_trainer_1',
      coTrainers: [],
      department: 'Engineering',
      techStack: ['Docker', 'Google Cloud Run', 'React'],
      skillLevel: 'Intermediate',
      mode: 'Online',
      venue: 'Virtual (Google Meet)',
      link: 'https://meet.google.com/abc-defg-hij',
      startDate: '2026-07-02',
      endDate: '2026-07-02',
      registrationDeadline: '2026-07-01',
      maxSeats: 50,
      duration: '2 Hours',
      prerequisites: 'Basic React knowledge',
      learningOutcomes: ['Dockerize a React app', 'Configure cloud deployments'],
      agenda: '1. Introduction to Docker\n2. Creating a container image\n3. Deploying to Google Cloud Run\n4. Q&A Session',
      resources: [],
      certificateEligible: true,
      attendanceRequired: true,
      status: 'Published',
      date: '2026-07-02',
      time: '04:00 PM',
      speaker: 'Mr. Rajesh Kumar',
      createdAt: new Date('2026-06-23').toISOString()
    }
  ],
  bootcamps: [
    {
      _id: 'bootcamp_1',
      title: '3-Day AI-Driven Coding Bootcamp',
      category: 'Artificial Intelligence',
      description: 'Master semantic code generators, model prompt engineering, and building web apps integrated with Gemini SDK.',
      trainerId: 'user_trainer_1',
      coTrainers: [],
      department: 'Engineering',
      techStack: ['TypeScript', 'Gemini SDK', 'NodeJS'],
      skillLevel: 'Advanced',
      mode: 'Online',
      venue: 'Virtual',
      link: 'https://meet.google.com/abc-defg-hij',
      startDate: '2026-07-15',
      endDate: '2026-07-17',
      registrationDeadline: '2026-07-14',
      maxSeats: 100,
      duration: '3 Days',
      prerequisites: 'JavaScript / TypeScript',
      learningOutcomes: ['Prompt design', 'Gemini SDK implementation'],
      agenda: 'Day 1: AI Prompt Design\nDay 2: Node.js & Gemini API integration\nDay 3: Building complete smart apps',
      resources: [],
      certificateEligible: true,
      attendanceRequired: true,
      status: 'Published',
      schedule: '06:00 PM - 08:30 PM IST',
      price: '₹1,499',
      createdAt: new Date('2026-06-24').toISOString()
    }
  ],
  workshop_registrations: [],
  workshop_sessions: [],
  workshop_materials: [],
  workshop_announcements: [],
  workshop_assignments: [],
  workshop_submissions: [],
  workshop_quizzes: [],
  workshop_quiz_attempts: [],
  workshop_attendance: [],
  workshop_feedbacks: [],
  notifications: [
    {
      _id: 'notif_1',
      userId: 'user_admin_1',
      title: 'LMS Platform Launched',
      message: 'Welcome to Zentriya IT Solutions Learning Management System! All student and trainer collections have been provisioned.',
      read: false,
      createdAt: new Date().toISOString()
    },
    {
      _id: 'notif_2',
      userId: DEFAULT_TRAINER_ID,
      title: 'New Course Enrolled',
      message: 'You have been assigned to instruct "Full Stack Web Development (MERN Stack)".',
      read: false,
      createdAt: new Date().toISOString()
    },
    {
      _id: 'notif_3',
      userId: DEFAULT_STUDENT_ID,
      title: 'Welcome to Zentriya IT Solutions',
      message: 'You have successfully enrolled in "Full Stack Web Development (MERN Stack)" course. Check your Dashboard to watch sessions!',
      read: false,
      createdAt: new Date().toISOString()
    }
  ],
  video_progress: [
    {
      _id: 'vp_1',
      studentId: DEFAULT_STUDENT_ID,
      courseId: DEFAULT_COURSE_ID,
      videoId: 'video_1',
      completed: true,
      createdAt: new Date('2026-06-03').toISOString()
    },
    {
      _id: 'vp_2',
      studentId: DEFAULT_STUDENT_ID,
      courseId: DEFAULT_COURSE_ID,
      videoId: 'video_2',
      completed: true,
      createdAt: new Date('2026-06-05').toISOString()
    }
  ],
  student_progress: [
    {
      _id: 'sp_1',
      studentId: DEFAULT_STUDENT_ID,
      courseId: DEFAULT_COURSE_ID,
      completedVideos: ['video_1', 'video_2'],
      completedAssignments: [],
      completedQuizzes: [],
      attendancePercentage: 100,
      internshipProgress: 65,
      hasCertificate: false,
      overallProgress: 50,
      updatedAt: new Date().toISOString()
    }
  ],
  enrollments: [
    {
      _id: 'enroll_1',
      studentId: 'user_student_1',
      courseId: 'course_1',
      status: 'Active',
      progress: 50,
      enrolledAt: new Date('2026-06-01').toISOString(),
      completedAt: null,
      enrollmentDate: new Date('2026-06-01').toISOString(),
      progressPercentage: 50
    }
  ],
  course_assignments: [
    {
      _id: 'assign_1',
      studentId: 'user_student_1',
      courseId: 'course_1',
      assignedBy: 'user_admin_1',
      assignedDate: new Date('2026-06-01').toISOString(),
      status: 'Active',
      progress: 50
    }
  ],
  internship_tasks: [],
  internship_submissions: [],
  mentor_feedbacks: [],
  internship_progresses: [],
  internship_certificates: [],
  internship_enrollments: [],
  system_settings: [
    {
      _id: 'settings_1',
      companyName: 'Zentriya IT Solutions',
      companyLogo: '',
      companyAddress: 'Zentriya Towers, Lane 4, HITEC City, Hyderabad, India',
      supportEmail: 'support@zentriya.com',
      supportPhone: '+91 88866 55544',
      websiteUrl: 'https://zentriya.com',
      timeZone: 'Asia/Kolkata',
      currency: 'INR',
      language: 'English',
      academicYear: '2026-2027',
      defaultTheme: 'light',
      footerCopyright: '© 2026 Zentriya IT Solutions. All rights reserved.',
      lmsLogo: '',
      loginScreenLogo: '',
      sidebarLogo: '',
      browserFavicon: '',
      homepageBannerImage: '',
      primaryColor: '#4f46e5',
      secondaryColor: '#4f46e5',
      passwordMinLength: 8,
      passwordRequireUppercase: true,
      passwordRequireNumbers: true,
      passwordRequireSpecial: true,
      passwordExpiryDays: 90,
      maxLoginAttempts: 5,
      sessionTimeout: 30,
      autoLogout: true,
      rememberMeEnabled: true,
      smtpHost: 'smtp.zentriya.com',
      smtpPort: 587,
      smtpUser: 'smtp_user',
      smtpPass: 'smtp_pass',
      smtpSenderEmail: 'noreply@zentriya.com',
      smtpSenderName: 'Zentriya LMS',
      maxUploadSize: 50,
      allowedFileTypes: ['pdf', 'doc', 'docx', 'zip', 'png', 'jpg', 'jpeg'],
      createdAt: new Date().toISOString()
    }
  ],
  role_permissions: [
    {
      _id: 'perm_admin',
      role: 'admin',
      permissions: {
        courses: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        assignments: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        quizzes: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        attendance: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        certificates: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        internships: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        workshops: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        settings: { view: true, create: true, edit: true, delete: true, export: true, manage: true }
      }
    },
    {
      _id: 'perm_trainer',
      role: 'trainer',
      permissions: {
        courses: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        assignments: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        quizzes: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        attendance: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        certificates: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        internships: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        workshops: { view: true, create: true, edit: true, delete: true, export: true, manage: true },
        settings: { view: true, create: false, edit: false, delete: false, export: false, manage: false }
      }
    },
    {
      _id: 'perm_student',
      role: 'student',
      permissions: {
        courses: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        assignments: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        quizzes: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        attendance: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        certificates: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        internships: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        workshops: { view: true, create: false, edit: false, delete: false, export: true, manage: false },
        settings: { view: false, create: false, edit: false, delete: false, export: false, manage: false }
      }
    }
  ],
  audit_logs: [
    {
      _id: 'log_init',
      timestamp: new Date().toISOString(),
      userId: 'user_admin_1',
      userName: 'Srinivas Rao',
      userRole: 'admin',
      action: 'System initialized and Sprint 8 Security Modules successfully loaded.',
      module: 'System Security',
      ipAddress: '127.0.0.1'
    }
  ],
  sessions: [],
  session_attendance: [],
  session_recordings: [],
  session_notes: [],
  session_reminders: [],
  workshop_material_reviews: []
};

// Database class that mimics MongoDB Atlas
export class LocalMongoDB {
  private data: DatabaseSchema;

  constructor() {
    this.data = JSON.parse(JSON.stringify(INITIAL_DB));
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      // Initialize with an empty database template first to ensure we never default-overwrite
      const emptyDb: DatabaseSchema = {
        users: [],
        courses: [],
        course_modules: [],
        videos: [],
        materials: [],
        assignments: [],
        submissions: [],
        tests: [],
        results: [],
        attendance: [],
        certificates: [],
        internships: [],
        internship_applications: [],
        internship_tasks: [],
        internship_submissions: [],
        mentor_feedbacks: [],
        internship_progresses: [],
        internship_certificates: [],
        internship_enrollments: [],
        workshops: [],
        bootcamps: [],
        workshop_registrations: [],
        workshop_sessions: [],
        workshop_materials: [],
        workshop_announcements: [],
        workshop_assignments: [],
        workshop_submissions: [],
        workshop_quizzes: [],
        workshop_quiz_attempts: [],
        workshop_attendance: [],
        workshop_feedbacks: [],
        workshop_material_reviews: [],
        notifications: [],
        video_progress: [],
        student_progress: [],
        enrollments: [],
        course_assignments: [],
        system_settings: [],
        role_permissions: [],
        audit_logs: [],
        sessions: [],
        session_attendance: [],
        session_recordings: [],
        session_notes: [],
        session_reminders: []
      };

      this.data = emptyDb;

      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        try {
          const parsed = JSON.parse(fileContent);
          if (parsed && typeof parsed === 'object') {
            // Load all collections stored in db.json
            for (const key of Object.keys(emptyDb) as Array<keyof DatabaseSchema>) {
              if (parsed[key] !== undefined && Array.isArray(parsed[key])) {
                this.data[key] = parsed[key];
              }
            }
          }
        } catch (parseError) {
          console.error('[DB] Failed to parse db.json, resetting to INITIAL_DB:', parseError);
          this.data = JSON.parse(JSON.stringify(INITIAL_DB));
          this.save();
          return;
        }

        // If the loaded users collection is completely empty, only then seed default users
        if (!this.data.users || this.data.users.length === 0) {
          this.data.users = JSON.parse(JSON.stringify(INITIAL_DB.users));
        }

        // Fill any other empty collections with INITIAL_DB seeds if they don't exist/are empty
        for (const key of Object.keys(INITIAL_DB) as Array<keyof DatabaseSchema>) {
          if (!this.data[key] || this.data[key].length === 0) {
            this.data[key] = JSON.parse(JSON.stringify(INITIAL_DB[key]));
          }
        }
        
        let needsSave = false;

        // Custom validation of settings and permissions
        if (!this.data.system_settings || this.data.system_settings.length === 0) {
          this.data.system_settings = JSON.parse(JSON.stringify(INITIAL_DB.system_settings));
          needsSave = true;
        }
        if (!this.data.role_permissions || this.data.role_permissions.length === 0) {
          this.data.role_permissions = JSON.parse(JSON.stringify(INITIAL_DB.role_permissions));
          needsSave = true;
        }

        if (needsSave) {
          this.save();
        }
      } else {
        // First-time boot: Initialize with INITIAL_DB seeds
        this.data = JSON.parse(JSON.stringify(INITIAL_DB));
        this.save();
      }
    } catch (e) {
      console.error('Error loading LocalMongoDB:', e);
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving LocalMongoDB:', e);
    }
  }

  // Generic and specific Query Helpers mimicking MongoDB methods
  public getCollection<K extends keyof DatabaseSchema>(collectionName: K): DatabaseSchema[K] {
    return this.data[collectionName];
  }

  public find<K extends keyof DatabaseSchema>(
    collection: K,
    predicate: (item: any) => boolean
  ): Array<any> {
    return this.data[collection].filter(predicate);
  }

  public findOne<K extends keyof DatabaseSchema>(
    collection: K,
    predicate: (item: any) => boolean
  ): any | undefined {
    return this.data[collection].find(predicate);
  }

  public insertOne<K extends keyof DatabaseSchema>(
    collection: K,
    doc: Omit<DatabaseSchema[K][number], '_id' | 'createdAt'> & { _id?: string; createdAt?: string }
  ): any {
    const _id = doc._id || `${collection.slice(0, -1)}_${crypto.randomBytes(8).toString('hex')}`;
    const createdAt = doc.createdAt || new Date().toISOString();
    const newDoc = { ...doc, _id, createdAt } as any;
    
    // Type coercion
    (this.data[collection] as any[]).push(newDoc);
    this.save();
    return newDoc;
  }

  public updateOne<K extends keyof DatabaseSchema>(
    collection: K,
    filterPredicate: (item: any) => boolean,
    updateObj: Partial<DatabaseSchema[K][number]>
  ): any | null {
    const idx = (this.data[collection] as any[]).findIndex(filterPredicate);
    if (idx === -1) return null;
    
    const existing = this.data[collection][idx];
    const updated = { ...existing, ...updateObj };
    this.data[collection][idx] = updated;
    this.save();
    return updated;
  }

  public updateMany<K extends keyof DatabaseSchema>(
    collection: K,
    filterPredicate: (item: any) => boolean,
    updateObj: Partial<DatabaseSchema[K][number]>
  ): number {
    let count = 0;
    (this.data[collection] as any[]).forEach((item, idx) => {
      if (filterPredicate(item)) {
        this.data[collection][idx] = { ...item, ...updateObj };
        count++;
      }
    });
    if (count > 0) this.save();
    return count;
  }

  public deleteOne<K extends keyof DatabaseSchema>(
    collection: K,
    filterPredicate: (item: any) => boolean
  ): boolean {
    const idx = (this.data[collection] as any[]).findIndex(filterPredicate);
    if (idx === -1) return false;
    
    this.data[collection].splice(idx, 1);
    this.save();
    return true;
  }

  public deleteMany<K extends keyof DatabaseSchema>(
    collection: K,
    filterPredicate: (item: any) => boolean
  ): number {
    const originalLength = this.data[collection].length;
    this.data[collection] = (this.data[collection] as any[]).filter(item => !filterPredicate(item)) as any;
    const deletedCount = originalLength - this.data[collection].length;
    if (deletedCount > 0) this.save();
    return deletedCount;
  }
}

export const db = new LocalMongoDB();
