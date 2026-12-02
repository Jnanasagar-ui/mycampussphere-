export interface FacultyCoordinator {
  id: number;
  name: string;
  title: string;
  department: string;
  email: string;
  phone: string;
  officeLocation: string;
  officeHours: string;
  specialization: string;
  initials: string;
  bio: string;
}

export interface Club {
  id: number;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  meetingSchedule: string;
  location: string;
  memberCount: number;
  foundedYear: number;
  presidentName: string;
  contactEmail: string;
  imageUrl: string;
  facultyCoordinatorId: number | null;
}

export interface CampusEvent {
  id: number;
  slug: string;
  title: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  summary: string;
  description: string;
  capacity: number;
  registeredCount: number;
  isFeatured: boolean;
  imageUrl: string;
  clubId: number | null;
  facultyCoordinatorId: number | null;
}

export interface NoticeItem {
  id: number;
  referenceCode: string;
  title: string;
  category: string;
  priority: string;
  publishedDate: string;
  issuedBy: string;
  content: string;
  attachmentLabel: string | null;
}

export interface AchievementItem {
  id: number;
  title: string;
  recipientName: string;
  recipientRole: string;
  department: string;
  clubName: string | null;
  category: string;
  awardLevel: string;
  achievedDate: string;
  summary: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  capturedDate: string;
  photographer: string;
  location: string;
  caption: string;
  imageUrl: string;
  aspectHint: string;
}

export interface FeedbackEntry {
  id: number;
  userId: number | null;
  studentName: string;
  department: string;
  moduleTopic: string;
  rating: number;
  comments: string;
  createdAt: string | null;
}

export interface RegistrationRecord {
  id: number;
  registrationType: string;
  eventId: number | null;
  clubId: number | null;
  studentName: string;
  studentEmail: string;
  rollNumber: string;
  department: string;
  semester: string;
  phone: string;
  notes: string | null;
  status: string;
  createdAt: string | null;
  eventTitle: string | null;
  eventDate: string | null;
  eventVenue: string | null;
  clubName: string | null;
  clubLocation: string | null;
}

export interface ContactInquiryRecord {
  id: number;
  fullName: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string | null;
}

export interface CampusOverviewResponse {
  facultyCoordinators: FacultyCoordinator[];
  clubs: Club[];
  events: CampusEvent[];
  notices: NoticeItem[];
  achievements: AchievementItem[];
  galleryItems: GalleryItem[];
  feedbackEntries: FeedbackEntry[];
}

export type UserRole = 'admin' | 'faculty' | 'student';

export interface UserAccountRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: UserRole;
  createdAt: string | null;
}

export interface AdminDashboardData {
  role?: UserRole;
  events: CampusEvent[];
  clubs: Club[];
  notices: NoticeItem[];
  achievements: AchievementItem[];
  galleryItems: GalleryItem[];
  facultyCoordinators: FacultyCoordinator[];
  feedbackEntries: FeedbackEntry[];
  registrations: RegistrationRecord[];
  inquiries: ContactInquiryRecord[];
  users?: UserAccountRecord[];
}

export type ModuleKey =
  | 'about'
  | 'home'
  | 'admin'
  | 'events'
  | 'clubs'
  | 'register'
  | 'calendar'
  | 'achievements'
  | 'gallery'
  | 'faculty'
  | 'feedback'
  | 'contact';
