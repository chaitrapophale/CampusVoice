export type UserRole = 'student' | 'admin' | 'super_admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  loginType: 'college' | 'personal';
  role: UserRole;
  collegeId: string;
  collegeName: string;
  educationCategory?: string;
  course?: string;
  branch: string;
  academicYear: string;
  onboardingCompleted?: boolean;
  avatarUrl?: string;
  guidelinesAccepted: boolean;
  guidelinesAcceptedAt?: string;
  blockedUserIds: string[];
  warningsCount: number;
  suspended?: boolean;
  createdAt: string;
}

export interface College {
  id: string;
  name: string;
  normalizedName: string;
  city: string;
  location: string;
  normalizedLocation: string;
  logoUrl: string;
  branches: string[];
  academicYears: string[];
  memberCount: number;
  inviteCode: string;
  createdBy: string;
  createdAt: string;
  verified: boolean;
}

export interface Invitation {
  code: string;
  collegeId: string;
  collegeName: string;
  createdBy: string;
  joinedCount: number;
  createdAt: string;
}

export interface Subcommunity {
  id: string;
  collegeId: string;
  name: string;
  description: string;
  type: 'branch_year' | 'general' | 'notes' | 'study_group' | 'exam_prep' | 'project_collab';
  branch?: string;
  academicYear?: string;
  isPrivate: boolean;
  memberIds: string[];
  memberCount: number;
}

export type PostCategory =
  | 'Ask a Question'
  | 'Share Notes'
  | 'Academic Discussion'
  | 'Project Collaboration'
  | 'General Academic Help';

export interface PostComment {
  id: string;
  postId: string;
  collegeId: string;
  authorId: string;
  authorName: string;
  authorBranch: string;
  authorYear: string;
  content: string;
  parentId?: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  collegeId: string;
  subcommunityId: string;
  authorId: string;
  authorName: string;
  authorBranch: string;
  authorYear: string;
  category: PostCategory;
  title: string;
  content: string;
  attachmentName?: string;
  attachmentUrl?: string;
  likes: string[];
  bookmarkedBy: string[];
  commentCount: number;
  createdAt: string;
}

export type ResourceCategory =
  | 'Lecture Notes'
  | 'Previous Year Question Papers'
  | 'Assignments'
  | 'Lab Manuals'
  | 'Study Materials'
  | 'Project Resources'
  | 'Reference Documents';

export interface AcademicResource {
  id: string;
  collegeId: string;
  title: string;
  description: string;
  subject: string;
  branch: string;
  academicYear: string;
  semester: string;
  category: ResourceCategory;
  fileName: string;
  fileUrl: string;
  fileSize: string;
  uploadedBy: string;
  uploadedByName: string;
  isOfficial: boolean;
  downloads: number;
  bookmarkedBy: string[];
  extractedText?: string;
  createdAt: string;
}

export interface OfficialDocument {
  id: string;
  collegeId: string;
  title: string;
  department: string;
  category: 'Policy' | 'Syllabus' | 'Exam Schedule' | 'Admissions' | 'Handbook';
  summary: string;
  fileName: string;
  fileUrl: string;
  status: 'uploaded' | 'in_review' | 'approved';
  uploadedBy: string;
  uploadedByName: string;
  approvedBy?: string;
  extractedText?: string;
  createdAt: string;
  approvedAt?: string;
}

export type NoticeCategory =
  | 'Official College Notices'
  | 'Exam Notices'
  | 'Admission Notices'
  | 'Announcements'
  | 'Department Notices';

export interface NoticeItem {
  id: string;
  collegeId: string;
  title: string;
  content: string;
  category: NoticeCategory;
  department: string;
  priority: 'high' | 'medium' | 'normal';
  publishedAt: string;
  pdfName?: string;
  pdfUrl?: string;
  publishedBy: string;
}

export type DeadlineCategory = 'exam' | 'assignment' | 'admission' | 'event';

export interface DeadlineItem {
  id: string;
  collegeId: string;
  title: string;
  description: string;
  category: DeadlineCategory;
  subject?: string;
  dueDate: string; // YYYY-MM-DD
  completedBy: string[];
  sourceTitle?: string;
}

export type PersonalItemCategory =
  | 'assignment'
  | 'exam'
  | 'project'
  | 'event'
  | 'study_task'
  | 'reminder';

export interface PersonalReminder {
  id: string;
  userId: string;
  collegeId: string;
  title: string;
  category?: PersonalItemCategory;
  subject?: string;
  dueDate: string; // YYYY-MM-DD
  notes?: string;
  completed: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TimetableEntry {
  id: string;
  userId: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string;
  endTime: string;
  subject: string;
  room?: string;
  instructor?: string;
}

export interface PersonalNote {
  id: string;
  userId: string;
  title: string;
  subject?: string;
  content: string;
  isStudyPlan?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AISourceCitation {
  id: string;
  title: string;
  sourceType: 'official_document' | 'notice' | 'deadline' | 'community_resource' | 'community_post';
  isOfficial: boolean;
  subject?: string;
  academicYear?: string;
  uploadedByName?: string;
  fileUrl?: string;
  dueDate?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: AISourceCitation[];
  timestamp: string;
}

export interface AIConversation {
  id: string;
  userId: string;
  collegeId: string;
  title: string;
  language: 'en' | 'hi';
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ReportItem {
  id: string;
  collegeId: string;
  targetType: 'post' | 'resource' | 'user';
  targetId: string;
  targetTitle: string;
  reason: string;
  reportedBy: string;
  reportedByName: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AdminActivityLog {
  id: string;
  collegeId: string;
  actorId: string;
  actorName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  link: string;
}
