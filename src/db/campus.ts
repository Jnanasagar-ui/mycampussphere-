import { and, asc, desc, eq, like, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  achievements,
  clubs,
  contactInquiries,
  events,
  facultyCoordinators,
  feedbackEntries,
  galleryItems,
  notices,
  registrations,
} from './schema.ts';
import { listAllUsers } from './users.ts';

export async function getCampusOverviewData() {
  try {
    const [
      facultyList,
      clubList,
      eventList,
      noticeList,
      achievementList,
      galleryList,
      feedbackList,
    ] = await Promise.all([
      db.select().from(facultyCoordinators).orderBy(asc(facultyCoordinators.id)),
      db.select().from(clubs).orderBy(asc(clubs.id)),
      db.select().from(events).orderBy(asc(events.eventDate)),
      db.select().from(notices).orderBy(desc(notices.publishedDate)),
      db.select().from(achievements).orderBy(desc(achievements.achievedDate)),
      db.select().from(galleryItems).orderBy(desc(galleryItems.capturedDate)),
      db.select().from(feedbackEntries).orderBy(desc(feedbackEntries.createdAt)),
    ]);

    return {
      facultyCoordinators: facultyList,
      clubs: clubList,
      events: eventList,
      notices: noticeList,
      achievements: achievementList,
      galleryItems: galleryList,
      feedbackEntries: feedbackList,
    };
  } catch (error) {
    console.error('Database overview query failed:', error);
    throw new Error('Unable to load campus directory data. Please try again later.', {
      cause: error,
    });
  }
}

export async function getUserRegistrations(userId: number) {
  try {
    return await db
      .select({
        id: registrations.id,
        registrationType: registrations.registrationType,
        eventId: registrations.eventId,
        clubId: registrations.clubId,
        studentName: registrations.studentName,
        studentEmail: registrations.studentEmail,
        rollNumber: registrations.rollNumber,
        department: registrations.department,
        semester: registrations.semester,
        phone: registrations.phone,
        notes: registrations.notes,
        status: registrations.status,
        createdAt: registrations.createdAt,
        eventTitle: events.title,
        eventDate: events.eventDate,
        eventVenue: events.venue,
        clubName: clubs.name,
        clubLocation: clubs.location,
      })
      .from(registrations)
      .leftJoin(events, eq(registrations.eventId, events.id))
      .leftJoin(clubs, eq(registrations.clubId, clubs.id))
      .where(eq(registrations.userId, userId))
      .orderBy(desc(registrations.createdAt));
  } catch (error) {
    console.error('Database registrations query failed:', error);
    throw new Error('Unable to fetch your registrations. Please try again later.', {
      cause: error,
    });
  }
}

export interface CreateRegistrationInput {
  userId: number;
  registrationType: 'event' | 'club';
  eventId?: number | null;
  clubId?: number | null;
  studentName: string;
  studentEmail: string;
  rollNumber: string;
  department: string;
  semester: string;
  phone: string;
  notes?: string;
}

export async function createRegistration(input: CreateRegistrationInput) {
  try {
    if (input.registrationType === 'event' && input.eventId) {
      const existing = await db
        .select()
        .from(registrations)
        .where(
          and(
            eq(registrations.userId, input.userId),
            eq(registrations.eventId, input.eventId)
          )
        );
      if (existing.length > 0) {
        return { duplicate: true, registration: existing[0] };
      }

      const [created] = await db
        .insert(registrations)
        .values({
          userId: input.userId,
          registrationType: 'event',
          eventId: input.eventId,
          clubId: null,
          studentName: input.studentName,
          studentEmail: input.studentEmail,
          rollNumber: input.rollNumber,
          department: input.department,
          semester: input.semester,
          phone: input.phone,
          notes: input.notes || null,
          status: 'confirmed',
        })
        .returning();

      await db
        .update(events)
        .set({
          registeredCount: sql`${events.registeredCount} + 1`,
        })
        .where(eq(events.id, input.eventId));

      return { duplicate: false, registration: created };
    }

    if (input.registrationType === 'club' && input.clubId) {
      const existing = await db
        .select()
        .from(registrations)
        .where(
          and(
            eq(registrations.userId, input.userId),
            eq(registrations.clubId, input.clubId)
          )
        );
      if (existing.length > 0) {
        return { duplicate: true, registration: existing[0] };
      }

      const [created] = await db
        .insert(registrations)
        .values({
          userId: input.userId,
          registrationType: 'club',
          eventId: null,
          clubId: input.clubId,
          studentName: input.studentName,
          studentEmail: input.studentEmail,
          rollNumber: input.rollNumber,
          department: input.department,
          semester: input.semester,
          phone: input.phone,
          notes: input.notes || null,
          status: 'confirmed',
        })
        .returning();

      await db
        .update(clubs)
        .set({
          memberCount: sql`${clubs.memberCount} + 1`,
        })
        .where(eq(clubs.id, input.clubId));

      return { duplicate: false, registration: created };
    }

    throw new Error('A valid event or club selection is required.');
  } catch (error) {
    console.error('Database registration insert failed:', error);
    throw new Error('Unable to process your registration right now. Please try again.', {
      cause: error,
    });
  }
}

export async function cancelRegistration(registrationId: number, userId: number) {
  try {
    const [existing] = await db
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.id, registrationId),
          eq(registrations.userId, userId)
        )
      );

    if (!existing) {
      return null;
    }

    await db
      .delete(registrations)
      .where(
        and(
          eq(registrations.id, registrationId),
          eq(registrations.userId, userId)
        )
      );

    if (existing.registrationType === 'event' && existing.eventId) {
      await db
        .update(events)
        .set({
          registeredCount: sql`GREATEST(0, ${events.registeredCount} - 1)`,
        })
        .where(eq(events.id, existing.eventId));
    } else if (existing.registrationType === 'club' && existing.clubId) {
      await db
        .update(clubs)
        .set({
          memberCount: sql`GREATEST(0, ${clubs.memberCount} - 1)`,
        })
        .where(eq(clubs.id, existing.clubId));
    }

    return existing;
  } catch (error) {
    console.error('Database registration cancellation failed:', error);
    throw new Error('Unable to cancel registration. Please try again later.', {
      cause: error,
    });
  }
}

export async function createFeedbackEntry(input: {
  userId: number;
  studentName: string;
  department: string;
  moduleTopic: string;
  rating: number;
  comments: string;
}) {
  try {
    const [created] = await db
      .insert(feedbackEntries)
      .values({
        userId: input.userId,
        studentName: input.studentName,
        department: input.department,
        moduleTopic: input.moduleTopic,
        rating: input.rating,
        comments: input.comments,
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database feedback insert failed:', error);
    throw new Error('Unable to save feedback. Please try again later.', {
      cause: error,
    });
  }
}

export async function getUserContactInquiries(userId: number) {
  try {
    return await db
      .select()
      .from(contactInquiries)
      .where(eq(contactInquiries.userId, userId))
      .orderBy(desc(contactInquiries.createdAt));
  } catch (error) {
    console.error('Database contact inquiry query failed:', error);
    throw new Error('Unable to load your inquiries. Please try again later.', {
      cause: error,
    });
  }
}

export async function createContactInquiry(input: {
  userId: number;
  fullName: string;
  email: string;
  category: string;
  subject: string;
  message: string;
}) {
  try {
    const [created] = await db
      .insert(contactInquiries)
      .values({
        userId: input.userId,
        fullName: input.fullName,
        email: input.email,
        category: input.category,
        subject: input.subject,
        message: input.message,
        status: 'received',
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database contact inquiry insert failed:', error);
    throw new Error('Unable to submit contact inquiry. Please try again later.', {
      cause: error,
    });
  }
}

export async function getAdminDashboardData(role: 'admin' | 'faculty' = 'admin') {
  try {
    const isAdmin = role === 'admin';
    const [
      eventList,
      clubList,
      noticeList,
      achievementList,
      galleryList,
      facultyList,
      feedbackList,
      registrationList,
      inquiryList,
      userList,
    ] = await Promise.all([
      db.select().from(events).orderBy(asc(events.eventDate)),
      db.select().from(clubs).orderBy(asc(clubs.id)),
      db.select().from(notices).orderBy(desc(notices.publishedDate)),
      db.select().from(achievements).orderBy(desc(achievements.achievedDate)),
      db.select().from(galleryItems).orderBy(desc(galleryItems.capturedDate)),
      db.select().from(facultyCoordinators).orderBy(asc(facultyCoordinators.id)),
      isAdmin
        ? db.select().from(feedbackEntries).orderBy(desc(feedbackEntries.createdAt))
        : Promise.resolve([]),
      db
        .select({
          id: registrations.id,
          registrationType: registrations.registrationType,
          eventId: registrations.eventId,
          clubId: registrations.clubId,
          studentName: registrations.studentName,
          studentEmail: registrations.studentEmail,
          rollNumber: registrations.rollNumber,
          department: registrations.department,
          semester: registrations.semester,
          phone: registrations.phone,
          notes: registrations.notes,
          status: registrations.status,
          createdAt: registrations.createdAt,
          eventTitle: events.title,
          eventDate: events.eventDate,
          eventVenue: events.venue,
          clubName: clubs.name,
          clubLocation: clubs.location,
        })
        .from(registrations)
        .leftJoin(events, eq(registrations.eventId, events.id))
        .leftJoin(clubs, eq(registrations.clubId, clubs.id))
        .orderBy(desc(registrations.createdAt)),
      isAdmin
        ? db.select().from(contactInquiries).orderBy(desc(contactInquiries.createdAt))
        : Promise.resolve([]),
      isAdmin ? listAllUsers() : Promise.resolve([]),
    ]);

    return {
      events: eventList,
      clubs: clubList,
      notices: noticeList,
      achievements: achievementList,
      galleryItems: galleryList,
      facultyCoordinators: facultyList,
      feedbackEntries: feedbackList,
      registrations: registrationList,
      inquiries: inquiryList,
      users: userList,
    };
  } catch (error) {
    console.error('Database admin dashboard query failed:', error);
    throw new Error('Unable to load admin dashboard data.', { cause: error });
  }
}

export interface AdminEventInput {
  title: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  summary: string;
  description: string;
  capacity: number;
  isFeatured: boolean;
  imageUrl: string;
  clubId?: number | null;
  facultyCoordinatorId?: number | null;
}

export async function adminCreateEvent(input: AdminEventInput) {
  try {
    const baseSlug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const slug = `${baseSlug || 'campus-event'}-${Date.now().toString(36)}`;

    const [created] = await db
      .insert(events)
      .values({
        slug,
        title: input.title,
        category: input.category,
        eventDate: input.eventDate,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue,
        summary: input.summary,
        description: input.description,
        capacity: input.capacity,
        registeredCount: 0,
        isFeatured: input.isFeatured,
        imageUrl: input.imageUrl,
        clubId: input.clubId || null,
        facultyCoordinatorId: input.facultyCoordinatorId || null,
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database admin event insert failed:', error);
    throw new Error('Unable to create event. Please try again.', {
      cause: error,
    });
  }
}

export async function adminUpdateEvent(
  eventId: number,
  input: Partial<AdminEventInput>
) {
  try {
    const [updated] = await db
      .update(events)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
        ...(input.startTime !== undefined ? { startTime: input.startTime } : {}),
        ...(input.endTime !== undefined ? { endTime: input.endTime } : {}),
        ...(input.venue !== undefined ? { venue: input.venue } : {}),
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
        ...(input.isFeatured !== undefined
          ? { isFeatured: input.isFeatured }
          : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.clubId !== undefined ? { clubId: input.clubId } : {}),
        ...(input.facultyCoordinatorId !== undefined
          ? { facultyCoordinatorId: input.facultyCoordinatorId }
          : {}),
      })
      .where(eq(events.id, eventId))
      .returning();

    return updated || null;
  } catch (error) {
    console.error('Database admin event update failed:', error);
    throw new Error('Unable to update event. Please try again.', {
      cause: error,
    });
  }
}

export async function adminDeleteEvent(eventId: number) {
  try {
    await db.delete(registrations).where(eq(registrations.eventId, eventId));
    const [deleted] = await db
      .delete(events)
      .where(eq(events.id, eventId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database admin event delete failed:', error);
    throw new Error('Unable to delete event. Please try again.', {
      cause: error,
    });
  }
}

export interface AdminClubInput {
  name: string;
  category: string;
  tagline: string;
  description: string;
  meetingSchedule: string;
  location: string;
  foundedYear: number;
  presidentName: string;
  contactEmail: string;
  imageUrl: string;
  facultyCoordinatorId?: number | null;
}

export async function adminCreateClub(input: AdminClubInput) {
  try {
    const baseSlug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const slug = `${baseSlug || 'campus-club'}-${Date.now().toString(36)}`;

    const [created] = await db
      .insert(clubs)
      .values({
        slug,
        name: input.name,
        category: input.category,
        tagline: input.tagline,
        description: input.description,
        meetingSchedule: input.meetingSchedule,
        location: input.location,
        memberCount: 1,
        foundedYear: input.foundedYear,
        presidentName: input.presidentName,
        contactEmail: input.contactEmail,
        imageUrl: input.imageUrl,
        facultyCoordinatorId: input.facultyCoordinatorId || null,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database admin club insert failed:', error);
    throw new Error('Unable to create club. Please try again.', { cause: error });
  }
}

export async function adminUpdateClub(
  clubId: number,
  input: Partial<AdminClubInput>
) {
  try {
    const [updated] = await db
      .update(clubs)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.tagline !== undefined ? { tagline: input.tagline } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.meetingSchedule !== undefined
          ? { meetingSchedule: input.meetingSchedule }
          : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.foundedYear !== undefined
          ? { foundedYear: input.foundedYear }
          : {}),
        ...(input.presidentName !== undefined
          ? { presidentName: input.presidentName }
          : {}),
        ...(input.contactEmail !== undefined
          ? { contactEmail: input.contactEmail }
          : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.facultyCoordinatorId !== undefined
          ? { facultyCoordinatorId: input.facultyCoordinatorId }
          : {}),
      })
      .where(eq(clubs.id, clubId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database admin club update failed:', error);
    throw new Error('Unable to update club. Please try again.', { cause: error });
  }
}

export async function adminDeleteClub(clubId: number) {
  try {
    await db.delete(registrations).where(eq(registrations.clubId, clubId));
    await db
      .update(events)
      .set({ clubId: null })
      .where(eq(events.clubId, clubId));
    const [deleted] = await db
      .delete(clubs)
      .where(eq(clubs.id, clubId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database admin club delete failed:', error);
    throw new Error('Unable to delete club. Please try again.', { cause: error });
  }
}

export interface AdminNoticeInput {
  referenceCode: string;
  title: string;
  category: string;
  priority: string;
  publishedDate: string;
  issuedBy: string;
  content: string;
  attachmentLabel?: string | null;
}

export async function adminCreateNotice(input: AdminNoticeInput) {
  try {
    const [created] = await db
      .insert(notices)
      .values({
        referenceCode: input.referenceCode,
        title: input.title,
        category: input.category,
        priority: input.priority,
        publishedDate: input.publishedDate,
        issuedBy: input.issuedBy,
        content: input.content,
        attachmentLabel: input.attachmentLabel || null,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database admin notice insert failed:', error);
    throw new Error('Unable to publish notice. Ensure reference code is unique.', {
      cause: error,
    });
  }
}

export async function adminUpdateNotice(
  noticeId: number,
  input: Partial<AdminNoticeInput>
) {
  try {
    const [updated] = await db
      .update(notices)
      .set({
        ...(input.referenceCode !== undefined
          ? { referenceCode: input.referenceCode }
          : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.publishedDate !== undefined
          ? { publishedDate: input.publishedDate }
          : {}),
        ...(input.issuedBy !== undefined ? { issuedBy: input.issuedBy } : {}),
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.attachmentLabel !== undefined
          ? { attachmentLabel: input.attachmentLabel }
          : {}),
      })
      .where(eq(notices.id, noticeId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database admin notice update failed:', error);
    throw new Error('Unable to update notice.', { cause: error });
  }
}

export async function adminDeleteNotice(noticeId: number) {
  try {
    const [deleted] = await db
      .delete(notices)
      .where(eq(notices.id, noticeId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database admin notice delete failed:', error);
    throw new Error('Unable to delete notice.', { cause: error });
  }
}

export interface GalleryItemInput {
  title: string;
  category: string;
  capturedDate: string;
  photographer: string;
  location: string;
  caption: string;
  imageUrl: string;
  aspectHint?: string;
}

export async function createGalleryPhoto(input: GalleryItemInput) {
  try {
    const [created] = await db
      .insert(galleryItems)
      .values({
        title: input.title,
        category: input.category,
        capturedDate: input.capturedDate,
        photographer: input.photographer,
        location: input.location,
        caption: input.caption,
        imageUrl: input.imageUrl,
        aspectHint: input.aspectHint || 'landscape',
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database gallery insert failed:', error);
    throw new Error('Unable to add photo to gallery.', { cause: error });
  }
}

export async function updateGalleryPhoto(
  itemId: number,
  input: Partial<GalleryItemInput>
) {
  try {
    const [updated] = await db
      .update(galleryItems)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.capturedDate !== undefined
          ? { capturedDate: input.capturedDate }
          : {}),
        ...(input.photographer !== undefined
          ? { photographer: input.photographer }
          : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.caption !== undefined ? { caption: input.caption } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.aspectHint !== undefined
          ? { aspectHint: input.aspectHint }
          : {}),
      })
      .where(eq(galleryItems.id, itemId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database gallery update failed:', error);
    throw new Error('Unable to update gallery photo.', { cause: error });
  }
}

export async function deleteGalleryPhoto(itemId: number) {
  try {
    const [deleted] = await db
      .delete(galleryItems)
      .where(eq(galleryItems.id, itemId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database gallery delete failed:', error);
    throw new Error('Unable to delete gallery photo.', { cause: error });
  }
}

export interface AdminAchievementInput {
  title: string;
  recipientName: string;
  recipientRole: string;
  department: string;
  clubName?: string | null;
  category: string;
  awardLevel: string;
  achievedDate: string;
  summary: string;
}

export async function adminCreateAchievement(input: AdminAchievementInput) {
  try {
    const [created] = await db
      .insert(achievements)
      .values({
        title: input.title,
        recipientName: input.recipientName,
        recipientRole: input.recipientRole,
        department: input.department,
        clubName: input.clubName || null,
        category: input.category,
        awardLevel: input.awardLevel,
        achievedDate: input.achievedDate,
        summary: input.summary,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database achievement insert failed:', error);
    throw new Error('Unable to create achievement.', { cause: error });
  }
}

export async function adminUpdateAchievement(
  achievementId: number,
  input: Partial<AdminAchievementInput>
) {
  try {
    const [updated] = await db
      .update(achievements)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.recipientName !== undefined
          ? { recipientName: input.recipientName }
          : {}),
        ...(input.recipientRole !== undefined
          ? { recipientRole: input.recipientRole }
          : {}),
        ...(input.department !== undefined
          ? { department: input.department }
          : {}),
        ...(input.clubName !== undefined ? { clubName: input.clubName } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.awardLevel !== undefined
          ? { awardLevel: input.awardLevel }
          : {}),
        ...(input.achievedDate !== undefined
          ? { achievedDate: input.achievedDate }
          : {}),
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
      })
      .where(eq(achievements.id, achievementId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database achievement update failed:', error);
    throw new Error('Unable to update achievement.', { cause: error });
  }
}

export async function adminDeleteAchievement(achievementId: number) {
  try {
    const [deleted] = await db
      .delete(achievements)
      .where(eq(achievements.id, achievementId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database achievement delete failed:', error);
    throw new Error('Unable to delete achievement.', { cause: error });
  }
}

export interface AdminFacultyInput {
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

export async function adminCreateFaculty(input: AdminFacultyInput) {
  try {
    const [created] = await db
      .insert(facultyCoordinators)
      .values(input)
      .returning();
    return created;
  } catch (error) {
    console.error('Database faculty insert failed:', error);
    throw new Error('Unable to add faculty coordinator. Check email uniqueness.', {
      cause: error,
    });
  }
}

export async function adminUpdateFaculty(
  facultyId: number,
  input: Partial<AdminFacultyInput>
) {
  try {
    const [updated] = await db
      .update(facultyCoordinators)
      .set(input)
      .where(eq(facultyCoordinators.id, facultyId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database faculty update failed:', error);
    throw new Error('Unable to update faculty coordinator.', { cause: error });
  }
}

export async function adminDeleteFaculty(facultyId: number) {
  try {
    await db
      .update(clubs)
      .set({ facultyCoordinatorId: null })
      .where(eq(clubs.facultyCoordinatorId, facultyId));
    await db
      .update(events)
      .set({ facultyCoordinatorId: null })
      .where(eq(events.facultyCoordinatorId, facultyId));
    const [deleted] = await db
      .delete(facultyCoordinators)
      .where(eq(facultyCoordinators.id, facultyId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database faculty delete failed:', error);
    throw new Error('Unable to remove faculty coordinator.', { cause: error });
  }
}

export async function adminDeleteFeedback(feedbackId: number) {
  try {
    const [deleted] = await db
      .delete(feedbackEntries)
      .where(eq(feedbackEntries.id, feedbackId))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database feedback delete failed:', error);
    throw new Error('Unable to remove feedback entry.', { cause: error });
  }
}

export async function adminUpdateRegistrationStatus(
  registrationId: number,
  status: string
) {
  try {
    const [updated] = await db
      .update(registrations)
      .set({ status })
      .where(eq(registrations.id, registrationId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database admin registration update failed:', error);
    throw new Error('Unable to update registration status.', { cause: error });
  }
}

export async function adminDeleteRegistration(registrationId: number) {
  try {
    const [existing] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, registrationId));

    if (!existing) return null;

    await db
      .delete(registrations)
      .where(eq(registrations.id, registrationId));

    if (existing.registrationType === 'event' && existing.eventId) {
      await db
        .update(events)
        .set({
          registeredCount: sql`GREATEST(0, ${events.registeredCount} - 1)`,
        })
        .where(eq(events.id, existing.eventId));
    } else if (existing.registrationType === 'club' && existing.clubId) {
      await db
        .update(clubs)
        .set({
          memberCount: sql`GREATEST(0, ${clubs.memberCount} - 1)`,
        })
        .where(eq(clubs.id, existing.clubId));
    }
    return existing;
  } catch (error) {
    console.error('Database admin registration delete failed:', error);
    throw new Error('Unable to remove registration.', { cause: error });
  }
}

export async function adminUpdateInquiryStatus(
  inquiryId: number,
  status: string
) {
  try {
    const [updated] = await db
      .update(contactInquiries)
      .set({ status })
      .where(eq(contactInquiries.id, inquiryId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database admin inquiry update failed:', error);
    throw new Error('Unable to update inquiry status.', { cause: error });
  }
}

export async function adminClearStockPhotos() {
  try {
    await db
      .delete(galleryItems)
      .where(like(galleryItems.imageUrl, '/src/assets/images/%'));
    await db
      .update(events)
      .set({ imageUrl: '' })
      .where(like(events.imageUrl, '/src/assets/images/%'));
    await db
      .update(clubs)
      .set({ imageUrl: '' })
      .where(like(clubs.imageUrl, '/src/assets/images/%'));
    return { cleared: true };
  } catch (error) {
    console.error('Database clear stock photos failed:', error);
    throw new Error('Unable to remove sample stock photos.', { cause: error });
  }
}

export async function adminClearDemoData() {
  try {
    await db.delete(registrations);
    await db.delete(events);
    await db.delete(clubs);
    await db.delete(notices);
    await db.delete(achievements);
    await db.delete(galleryItems);
    await db.delete(feedbackEntries);
    await db.delete(contactInquiries);
    await db.delete(facultyCoordinators);
    return { cleared: true };
  } catch (error) {
    console.error('Database clear demo data failed:', error);
    throw new Error('Unable to clear sample campus data.', { cause: error });
  }
}

