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
  assignedBy: string;
  assignedDate: string;
  status: 'Active' | 'Completed';
  progress: number;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: 'admin' | 'trainer' | 'student';
  status?: string;
  profile: {
    avatar?: string;
    bio?: string;
    phone?: string;
    specialization?: string;
    department?: string;
    skills?: string[];
  };
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  category: string;
  trainerId: string;
  trainerIds?: string[]; // Multiple trainers support
  trainerName?: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'published' | 'draft' | 'Completed' | 'Archived' | 'Active'; // Extended statuses
  thumbnail: string;
  enrolledStudents: string[];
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
  url: string;
  duration: string;
  order: number;
  isPreview?: boolean; // Preview video support
}

export interface Material {
  _id: string;
  courseId: string;
  moduleId?: string; // Modular organization support
  title: string;
  fileType: 'pdf' | 'doc' | 'zip' | 'link' | 'ppt' | 'docx';
  fileUrl: string;
  description: string;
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
  createdAt?: string;
}

export interface Submission {
  _id: string;
  submissionId?: string;
  assignmentId: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  submissionText?: string;
  fileUrl?: string;
  submittedFile?: { name: string; url: string; size?: string };
  grade?: string;
  marks?: number;
  feedback?: string;
  result?: 'Pass' | 'Fail';
  submittedAt: string;
  status: 'Not Submitted' | 'Submitted' | 'Under Review' | 'Graded' | 'pending' | 'graded';
}

export interface QuizQuestion {
  _id?: string;
  id?: string;
  questionText: string;
  type?: 'single' | 'multiple' | 'true_false' | 'fill_in_the_blank';
  options: string[];
  correctAnswer?: any; // For MCQ: option index or indices, T/F: boolean, Fill: string
  correctOptionIndex: number; // Backwards compatibility for single correct MCQ
  image?: string;
  marks: number;
  explanation: string;
}

export interface QuizSettings {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultImmediately: boolean;
  showCorrectAnswers: boolean;
  maxAttempts: number;
  startDate?: string;
  endDate?: string;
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
  settings?: QuizSettings;
  questions: QuizQuestion[];
  createdAt?: string;
}

export interface Result {
  _id: string;
  testId: string;
  quizId?: string; // duplicate reference for maximum reliability
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  courseTitle?: string;
  quizTitle?: string;
  score: number;
  totalQuestions: number;
  percentage?: number;
  result?: 'Pass' | 'Fail';
  answers: any; // dictionary or array mapping student responses
  submittedAt: string;
  timeTaken?: number; // in seconds or minutes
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
  studentName?: string;
  courseId: string;
  courseTitle?: string;
  trainerName?: string;
  certificateId: string;
  issuedAt: string;
  grade: string;
  trainerId?: string;
  issueDate?: string;
  completionDate?: string;
  certificateNumber?: string;
  verificationCode?: string;
  status?: 'Active' | 'Revoked';
  pdfUrl?: string;
  createdAt?: string;
}

export interface Internship {
  _id: string;
  title: string;
  description: string;
  companyName: string;
  duration: string;
  stipend: string;
  location: string;
  status: 'open' | 'closed' | 'Published' | 'Draft' | 'Completed' | 'Active' | 'Open';
  applicants: string[];
  createdAt: string;
  startDate: string;
  endDate: string;
  requiredSkills: string[];
  
  // New Sprint 6 fields
  department?: string;
  technologies?: string[];
  mentorId?: string;
  mentorName?: string;
  mode?: 'Online' | 'Offline' | 'Hybrid';
  maxStudents?: number;
  remainingSeats?: number;
  coverImage?: string;
  descriptionPdf?: string;
  applicantsCount?: number;
  approvedCount?: number;
}

export interface InternshipEnrollment {
  _id: string;
  internshipId: string;
  studentId: string;
  enrolledAt: string;
}

export interface InternshipApplication {
  _id: string;
  internshipId: string;
  studentId: string;
  status: 'Pending' | 'Approved' | 'In Progress' | 'Completed' | 'Rejected' | 'Offer Accepted' | 'Offer Rejected';
  progress: number;
  startDate: string;
  endDate: string;
  hasCertificate: boolean;
  certificateId?: string;
  createdAt: string;
  
  // Populated fields
  studentName?: string;
  studentEmail?: string;
  internshipTitle?: string;
  internshipCompany?: string;
  internshipMentorId?: string;
  internshipMentorName?: string;
}

export interface InternshipTask {
  _id: string;
  internshipId: string;
  trainerId: string;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  attachment?: string;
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
  studentEmail?: string;
  taskTitle?: string;
  taskType?: string;
  maxMarks?: number;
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
  rating: number;
  remarks: string;
  createdAt: string;
}

export interface InternshipProgress {
  _id: string;
  internshipId: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  taskCompletionRate: number;
  submissionRate: number;
  attendanceRate: number;
  assignmentRate: number;
  quizRate: number;
  overallProgress: number;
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
  completedVideos: string[];
  completedAssignments: string[];
  completedQuizzes: { testId: string; score: number; totalQuestions: number }[];
  attendancePercentage: number;
  internshipProgress: number;
  hasCertificate: boolean;
  overallProgress: number;
  updatedAt: string;
}

export interface Workshop {
  _id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  speaker: string;
  link: string;
}

export interface Bootcamp {
  _id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  schedule: string;
  price: string;
  trainerId?: string;
  instructorId?: string;
}

export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface DashboardAnalytics {
  role: 'admin' | 'trainer' | 'student';
  stats: {
    // Admin
    totalUsers?: number;
    totalStudents?: number;
    totalTrainers?: number;
    totalCourses?: number;
    totalInternships?: number;
    totalWorkshops?: number;
    totalBootcamps?: number;
    totalSubmissions?: number;
    
    // Trainer
    myCourses?: number;
    totalEnrolledStudents?: number;
    myAssignments?: number;
    pendingEvaluations?: number;

    // Student
    enrolledCoursesCount?: number;
    quizzesAttempted?: number;
    assignmentsSubmitted?: number;
    certificatesEarned?: number;
    attendanceRate?: number;
  };
  recentEnrolments?: {
    id: string;
    name: string;
    email: string;
    createdAt: string;
  }[];
  myCoursesList?: {
    id: string;
    title: string;
    enrolledCount: number;
  }[];
  enrolledCourses?: {
    id: string;
    title: string;
  }[];
}
