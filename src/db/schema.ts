import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  studentId: text('student_id'),
  department: text('department'),
  role: text('role').notNull().default('student'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const facultyCoordinators = pgTable('faculty_coordinators', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  title: text('title').notNull(),
  department: text('department').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  officeLocation: text('office_location').notNull(),
  officeHours: text('office_hours').notNull(),
  specialization: text('specialization').notNull(),
  initials: text('initials').notNull(),
  bio: text('bio').notNull(),
});

export const clubs = pgTable('clubs', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  tagline: text('tagline').notNull(),
  description: text('description').notNull(),
  meetingSchedule: text('meeting_schedule').notNull(),
  location: text('location').notNull(),
  memberCount: integer('member_count').notNull().default(0),
  foundedYear: integer('founded_year').notNull(),
  presidentName: text('president_name').notNull(),
  contactEmail: text('contact_email').notNull(),
  imageUrl: text('image_url').notNull(),
  facultyCoordinatorId: integer('faculty_coordinator_id').references(
    () => facultyCoordinators.id
  ),
  createdAt: timestamp('created_at').defaultNow(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  eventDate: text('event_date').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  venue: text('venue').notNull(),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  capacity: integer('capacity').notNull().default(100),
  registeredCount: integer('registered_count').notNull().default(0),
  isFeatured: boolean('is_featured').notNull().default(false),
  imageUrl: text('image_url').notNull(),
  clubId: integer('club_id').references(() => clubs.id),
  facultyCoordinatorId: integer('faculty_coordinator_id').references(
    () => facultyCoordinators.id
  ),
  createdAt: timestamp('created_at').defaultNow(),
});

export const registrations = pgTable('registrations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  registrationType: text('registration_type').notNull(),
  eventId: integer('event_id').references(() => events.id),
  clubId: integer('club_id').references(() => clubs.id),
  studentName: text('student_name').notNull(),
  studentEmail: text('student_email').notNull(),
  rollNumber: text('roll_number').notNull(),
  department: text('department').notNull(),
  semester: text('semester').notNull(),
  phone: text('phone').notNull(),
  notes: text('notes'),
  status: text('status').notNull().default('confirmed'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const notices = pgTable('notices', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  priority: text('priority').notNull(),
  publishedDate: text('published_date').notNull(),
  issuedBy: text('issued_by').notNull(),
  content: text('content').notNull(),
  attachmentLabel: text('attachment_label'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const achievements = pgTable('achievements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  recipientName: text('recipient_name').notNull(),
  recipientRole: text('recipient_role').notNull(),
  department: text('department').notNull(),
  clubName: text('club_name'),
  category: text('category').notNull(),
  awardLevel: text('award_level').notNull(),
  achievedDate: text('achieved_date').notNull(),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const galleryItems = pgTable('gallery_items', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  capturedDate: text('captured_date').notNull(),
  photographer: text('photographer').notNull(),
  location: text('location').notNull(),
  caption: text('caption').notNull(),
  imageUrl: text('image_url').notNull(),
  aspectHint: text('aspect_hint').notNull().default('landscape'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const feedbackEntries = pgTable('feedback_entries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  studentName: text('student_name').notNull(),
  department: text('department').notNull(),
  moduleTopic: text('module_topic').notNull(),
  rating: integer('rating').notNull(),
  comments: text('comments').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  category: text('category').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('received'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const facultyRelations = relations(facultyCoordinators, ({ many }) => ({
  clubs: many(clubs),
  events: many(events),
}));

export const clubsRelations = relations(clubs, ({ one, many }) => ({
  facultyCoordinator: one(facultyCoordinators, {
    fields: [clubs.facultyCoordinatorId],
    references: [facultyCoordinators.id],
  }),
  events: many(events),
  registrations: many(registrations),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  club: one(clubs, {
    fields: [events.clubId],
    references: [clubs.id],
  }),
  facultyCoordinator: one(facultyCoordinators, {
    fields: [events.facultyCoordinatorId],
    references: [facultyCoordinators.id],
  }),
  registrations: many(registrations),
}));

export const registrationsRelations = relations(registrations, ({ one }) => ({
  user: one(users, {
    fields: [registrations.userId],
    references: [users.id],
  }),
  event: one(events, {
    fields: [registrations.eventId],
    references: [events.id],
  }),
  club: one(clubs, {
    fields: [registrations.clubId],
    references: [clubs.id],
  }),
}));
