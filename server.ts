import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  adminClearDemoData,
  adminClearStockPhotos,
  adminCreateAchievement,
  adminCreateClub,
  adminCreateEvent,
  adminCreateFaculty,
  adminCreateNotice,
  adminDeleteAchievement,
  adminDeleteClub,
  adminDeleteEvent,
  adminDeleteFaculty,
  adminDeleteFeedback,
  adminDeleteNotice,
  adminDeleteRegistration,
  adminUpdateAchievement,
  adminUpdateClub,
  adminUpdateEvent,
  adminUpdateFaculty,
  adminUpdateInquiryStatus,
  adminUpdateNotice,
  adminUpdateRegistrationStatus,
  cancelRegistration,
  createContactInquiry,
  createFeedbackEntry,
  createGalleryPhoto,
  createRegistration,
  deleteGalleryPhoto,
  getAdminDashboardData,
  getCampusOverviewData,
  getUserContactInquiries,
  getUserRegistrations,
  updateGalleryPhoto,
} from './src/db/campus.ts';
import { getOrCreateUser, updateUserRole } from './src/db/users.ts';
import { buildProjectZipBuffer } from './src/lib/project-zip.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

async function resolveAuthenticatedRecord(req: AuthRequest) {
  if (!req.user) return null;
  return await getOrCreateUser(
    req.user.uid,
    req.user.email || 'student@campussphere.edu',
    req.user.name
  );
}

async function resolveAdminUser(req: AuthRequest) {
  const userRecord = await resolveAuthenticatedRecord(req);
  if (!userRecord || userRecord.role !== 'admin') return null;
  return userRecord;
}

async function resolveAdminOrFaculty(req: AuthRequest) {
  const userRecord = await resolveAuthenticatedRecord(req);
  if (
    !userRecord ||
    (userRecord.role !== 'admin' && userRecord.role !== 'faculty')
  ) {
    return null;
  }
  return userRecord;
}

function isValidCollegeImageUrl(url: string, allowEmpty: boolean): boolean {
  const trimmed = url.trim();
  if (!trimmed) return allowEmpty;
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)) {
    return true;
  }
  if (trimmed.startsWith('/src/assets/images/')) {
    return true;
  }
  return false;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/campus-overview', async (_req, res) => {
  try {
    const data = await getCampusOverviewData();
    res.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load campus overview';
    res.status(500).json({ error: message });
  }
});

app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userRecord = await resolveAuthenticatedRecord(req);
    if (!userRecord) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    res.json({ user: userRecord });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to verify user profile';
    res.status(500).json({ error: message });
  }
});

app.get('/api/registrations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userRecord = await resolveAuthenticatedRecord(req);
    if (!userRecord) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const items = await getUserRegistrations(userRecord.id);
    res.json({ registrations: items });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load registrations';
    res.status(500).json({ error: message });
  }
});

app.post('/api/registrations', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const {
      registrationType,
      eventId,
      clubId,
      studentName,
      studentEmail,
      rollNumber,
      department,
      semester,
      phone,
      notes,
    } = req.body ?? {};

    if (
      !studentName ||
      !studentEmail ||
      !rollNumber ||
      !department ||
      !semester ||
      !phone
    ) {
      return res.status(400).json({
        error: 'Please complete all required student registration fields.',
      });
    }

    if (registrationType !== 'event' && registrationType !== 'club') {
      return res.status(400).json({
        error: 'Registration type must be either event or club.',
      });
    }

    const userRecord = await getOrCreateUser(
      req.user.uid,
      req.user.email || studentEmail,
      req.user.name || studentName
    );

    const result = await createRegistration({
      userId: userRecord.id,
      registrationType,
      eventId: eventId ? Number(eventId) : null,
      clubId: clubId ? Number(clubId) : null,
      studentName: String(studentName).trim(),
      studentEmail: String(studentEmail).trim(),
      rollNumber: String(rollNumber).trim(),
      department: String(department).trim(),
      semester: String(semester).trim(),
      phone: String(phone).trim(),
      notes: notes ? String(notes).trim() : undefined,
    });

    res.status(result.duplicate ? 200 : 201).json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Registration submission failed';
    res.status(500).json({ error: message });
  }
});

app.delete(
  '/api/registrations/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const userRecord = await resolveAuthenticatedRecord(req);
      if (!userRecord) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      const registrationId = Number(req.params.id);
      if (!Number.isInteger(registrationId) || registrationId <= 0) {
        return res.status(400).json({ error: 'Invalid registration ID' });
      }

      const deleted = await cancelRegistration(registrationId, userRecord.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Registration not found' });
      }
      res.json({ cancelled: true, id: registrationId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to cancel registration';
      res.status(500).json({ error: message });
    }
  }
);

app.post('/api/feedback', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { studentName, department, moduleTopic, rating, comments } =
      req.body ?? {};
    const parsedRating = Number(rating);

    if (
      !studentName ||
      !department ||
      !moduleTopic ||
      !comments ||
      !Number.isInteger(parsedRating) ||
      parsedRating < 1 ||
      parsedRating > 5
    ) {
      return res.status(400).json({
        error:
          'Please provide your name, department, topic, rating (1-5), and comments.',
      });
    }

    const userRecord = await getOrCreateUser(
      req.user.uid,
      req.user.email || 'student@campussphere.edu',
      req.user.name || studentName
    );

    const created = await createFeedbackEntry({
      userId: userRecord.id,
      studentName: String(studentName).trim(),
      department: String(department).trim(),
      moduleTopic: String(moduleTopic).trim(),
      rating: parsedRating,
      comments: String(comments).trim(),
    });

    res.status(201).json({ feedback: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to submit feedback';
    res.status(500).json({ error: message });
  }
});

app.get('/api/contact', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userRecord = await resolveAuthenticatedRecord(req);
    if (!userRecord) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const inquiries = await getUserContactInquiries(userRecord.id);
    res.json({ inquiries });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load inquiries';
    res.status(500).json({ error: message });
  }
});

app.post('/api/contact', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { fullName, email, category, subject, message } = req.body ?? {};

    if (!fullName || !email || !category || !subject || !message) {
      return res.status(400).json({
        error: 'Please fill in all contact inquiry fields.',
      });
    }

    const userRecord = await getOrCreateUser(
      req.user.uid,
      req.user.email || email,
      req.user.name || fullName
    );

    const created = await createContactInquiry({
      userId: userRecord.id,
      fullName: String(fullName).trim(),
      email: String(email).trim(),
      category: String(category).trim(),
      subject: String(subject).trim(),
      message: String(message).trim(),
    });

    res.status(201).json({ inquiry: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to submit contact inquiry';
    res.status(500).json({ error: message });
  }
});

app.post('/api/gallery', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res.status(403).json({
        error: 'Only Admins and Faculty Coordinators can add photos to the gallery.',
      });
    }
    const {
      title,
      category,
      capturedDate,
      photographer,
      location,
      caption,
      imageUrl,
      aspectHint,
    } = req.body ?? {};

    if (!title || !category || !capturedDate || !location || !caption || !imageUrl) {
      return res.status(400).json({
        error: 'Please complete all required gallery photo details and upload a photo.',
      });
    }

    if (!isValidCollegeImageUrl(String(imageUrl), false)) {
      return res.status(400).json({
        error:
          'Outside internet photo URLs are not allowed. Please upload a college photo from your device.',
      });
    }

    const created = await createGalleryPhoto({
      title: String(title).trim(),
      category: String(category).trim(),
      capturedDate: String(capturedDate).trim(),
      photographer:
        String(photographer || '').trim() ||
        staff.displayName ||
        staff.email,
      location: String(location).trim(),
      caption: String(caption).trim(),
      imageUrl: String(imageUrl).trim(),
      aspectHint: aspectHint ? String(aspectHint).trim() : 'landscape',
    });

    res.status(201).json({ item: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to add photo';
    res.status(500).json({ error: message });
  }
});

app.put('/api/gallery/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res.status(403).json({
        error: 'Only Admins and Faculty Coordinators can edit gallery photos.',
      });
    }
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: 'Invalid gallery item ID' });
    }
    const body = req.body ?? {};
    if (
      body.imageUrl !== undefined &&
      !isValidCollegeImageUrl(String(body.imageUrl), false)
    ) {
      return res.status(400).json({
        error:
          'Outside internet photo URLs are not allowed. Please upload a college photo from your device.',
      });
    }
    const updated = await updateGalleryPhoto(itemId, {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.category !== undefined
        ? { category: String(body.category).trim() }
        : {}),
      ...(body.capturedDate !== undefined
        ? { capturedDate: String(body.capturedDate).trim() }
        : {}),
      ...(body.photographer !== undefined
        ? { photographer: String(body.photographer).trim() }
        : {}),
      ...(body.location !== undefined
        ? { location: String(body.location).trim() }
        : {}),
      ...(body.caption !== undefined
        ? { caption: String(body.caption).trim() }
        : {}),
      ...(body.imageUrl !== undefined
        ? { imageUrl: String(body.imageUrl).trim() }
        : {}),
      ...(body.aspectHint !== undefined
        ? { aspectHint: String(body.aspectHint).trim() }
        : {}),
    });
    if (!updated) {
      return res.status(404).json({ error: 'Gallery item not found' });
    }
    res.json({ item: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update gallery item';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/gallery/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res.status(403).json({
        error: 'Only Admins and Faculty Coordinators can remove gallery photos.',
      });
    }
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: 'Invalid gallery item ID' });
    }
    const deleted = await deleteGalleryPhoto(itemId);
    if (!deleted) {
      return res.status(404).json({ error: 'Gallery item not found' });
    }
    res.json({ deleted: true, id: itemId });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete gallery photo';
    res.status(500).json({ error: message });
  }
});

app.get('/api/admin/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }
    const scopedRole = staff.role === 'admin' ? 'admin' : 'faculty';
    const dashboard = await getAdminDashboardData(scopedRole);
    res.json({ role: staff.role, ...dashboard });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load admin dashboard';
    res.status(500).json({ error: message });
  }
});

app.get('/api/admin/export-zip', requireAuth, async (req: AuthRequest, res) => {
  try {
    const admin = await resolveAdminUser(req);
    if (!admin) {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    const zipBuffer = buildProjectZipBuffer(__dirname, 'campussphere-vscode');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="campussphere-vscode.zip"'
    );
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.send(zipBuffer);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to package project zip';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/events', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }

    const {
      title,
      category,
      eventDate,
      startTime,
      endTime,
      venue,
      summary,
      description,
      capacity,
      isFeatured,
      imageUrl,
      clubId,
      facultyCoordinatorId,
    } = req.body ?? {};

    if (
      !title ||
      !category ||
      !eventDate ||
      !startTime ||
      !endTime ||
      !venue ||
      !summary ||
      !description
    ) {
      return res
        .status(400)
        .json({ error: 'Please complete all required event details.' });
    }

    const parsedCapacity = Number(capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      return res
        .status(400)
        .json({ error: 'Event capacity must be at least 1 seat.' });
    }

    const rawImageUrl = String(imageUrl || '').trim();
    if (!isValidCollegeImageUrl(rawImageUrl, true)) {
      return res.status(400).json({
        error:
          'Outside internet photo URLs are not allowed. Please upload a college photo or pick from your College Gallery.',
      });
    }

    const created = await adminCreateEvent({
      title: String(title).trim(),
      category: String(category).trim(),
      eventDate: String(eventDate).trim(),
      startTime: String(startTime).trim(),
      endTime: String(endTime).trim(),
      venue: String(venue).trim(),
      summary: String(summary).trim(),
      description: String(description).trim(),
      capacity: parsedCapacity,
      isFeatured: Boolean(isFeatured),
      imageUrl: rawImageUrl,
      clubId: clubId ? Number(clubId) : null,
      facultyCoordinatorId: facultyCoordinatorId
        ? Number(facultyCoordinatorId)
        : null,
    });

    res.status(201).json({ event: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create event';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/events/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }

    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({ error: 'Invalid event ID' });
    }

    const body = req.body ?? {};
    if (
      body.imageUrl !== undefined &&
      !isValidCollegeImageUrl(String(body.imageUrl), true)
    ) {
      return res.status(400).json({
        error:
          'Outside internet photo URLs are not allowed. Please upload a college photo or pick from your College Gallery.',
      });
    }
    const updated = await adminUpdateEvent(eventId, {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.category !== undefined
        ? { category: String(body.category).trim() }
        : {}),
      ...(body.eventDate !== undefined
        ? { eventDate: String(body.eventDate).trim() }
        : {}),
      ...(body.startTime !== undefined
        ? { startTime: String(body.startTime).trim() }
        : {}),
      ...(body.endTime !== undefined
        ? { endTime: String(body.endTime).trim() }
        : {}),
      ...(body.venue !== undefined ? { venue: String(body.venue).trim() } : {}),
      ...(body.summary !== undefined
        ? { summary: String(body.summary).trim() }
        : {}),
      ...(body.description !== undefined
        ? { description: String(body.description).trim() }
        : {}),
      ...(body.capacity !== undefined
        ? { capacity: Math.max(1, Number(body.capacity)) }
        : {}),
      ...(body.isFeatured !== undefined
        ? { isFeatured: Boolean(body.isFeatured) }
        : {}),
      ...(body.imageUrl !== undefined
        ? { imageUrl: String(body.imageUrl).trim() }
        : {}),
      ...(body.clubId !== undefined
        ? { clubId: body.clubId ? Number(body.clubId) : null }
        : {}),
      ...(body.facultyCoordinatorId !== undefined
        ? {
            facultyCoordinatorId: body.facultyCoordinatorId
              ? Number(body.facultyCoordinatorId)
              : null,
          }
        : {}),
    });

    if (!updated) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({ event: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update event';
    res.status(500).json({ error: message });
  }
});

app.delete(
  '/api/admin/events/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }

      const eventId = Number(req.params.id);
      if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ error: 'Invalid event ID' });
      }

      const deleted = await adminDeleteEvent(eventId);
      if (!deleted) {
        return res.status(404).json({ error: 'Event not found' });
      }
      res.json({ deleted: true, id: eventId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete event';
      res.status(500).json({ error: message });
    }
  }
);

app.post('/api/admin/clubs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }
    const {
      name,
      category,
      tagline,
      description,
      meetingSchedule,
      location,
      foundedYear,
      presidentName,
      contactEmail,
      imageUrl,
      facultyCoordinatorId,
    } = req.body ?? {};
    if (
      !name ||
      !category ||
      !tagline ||
      !description ||
      !meetingSchedule ||
      !location ||
      !presidentName ||
      !contactEmail
    ) {
      return res
        .status(400)
        .json({ error: 'Please complete all required club details.' });
    }
    const rawClubImage = String(imageUrl || '').trim();
    if (!isValidCollegeImageUrl(rawClubImage, true)) {
      return res.status(400).json({
        error:
          'Outside internet photo URLs are not allowed. Please upload a college photo or pick from your College Gallery.',
      });
    }
    const created = await adminCreateClub({
      name: String(name).trim(),
      category: String(category).trim(),
      tagline: String(tagline).trim(),
      description: String(description).trim(),
      meetingSchedule: String(meetingSchedule).trim(),
      location: String(location).trim(),
      foundedYear: Number(foundedYear) || 2026,
      presidentName: String(presidentName).trim(),
      contactEmail: String(contactEmail).trim(),
      imageUrl: rawClubImage,
      facultyCoordinatorId: facultyCoordinatorId
        ? Number(facultyCoordinatorId)
        : null,
    });
    res.status(201).json({ club: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create club';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/clubs/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }
    const clubId = Number(req.params.id);
    if (!Number.isInteger(clubId) || clubId <= 0) {
      return res.status(400).json({ error: 'Invalid club ID' });
    }
    const b = req.body ?? {};
    if (
      b.imageUrl !== undefined &&
      !isValidCollegeImageUrl(String(b.imageUrl), true)
    ) {
      return res.status(400).json({
        error:
          'Outside internet photo URLs are not allowed. Please upload a college photo or pick from your College Gallery.',
      });
    }
    const updated = await adminUpdateClub(clubId, {
      ...(b.name !== undefined ? { name: String(b.name).trim() } : {}),
      ...(b.category !== undefined
        ? { category: String(b.category).trim() }
        : {}),
      ...(b.tagline !== undefined ? { tagline: String(b.tagline).trim() } : {}),
      ...(b.description !== undefined
        ? { description: String(b.description).trim() }
        : {}),
      ...(b.meetingSchedule !== undefined
        ? { meetingSchedule: String(b.meetingSchedule).trim() }
        : {}),
      ...(b.location !== undefined
        ? { location: String(b.location).trim() }
        : {}),
      ...(b.foundedYear !== undefined
        ? { foundedYear: Number(b.foundedYear) }
        : {}),
      ...(b.presidentName !== undefined
        ? { presidentName: String(b.presidentName).trim() }
        : {}),
      ...(b.contactEmail !== undefined
        ? { contactEmail: String(b.contactEmail).trim() }
        : {}),
      ...(b.imageUrl !== undefined
        ? { imageUrl: String(b.imageUrl).trim() }
        : {}),
      ...(b.facultyCoordinatorId !== undefined
        ? {
            facultyCoordinatorId: b.facultyCoordinatorId
              ? Number(b.facultyCoordinatorId)
              : null,
          }
        : {}),
    });
    if (!updated) {
      return res.status(404).json({ error: 'Club not found' });
    }
    res.json({ club: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update club';
    res.status(500).json({ error: message });
  }
});

app.delete(
  '/api/admin/clubs/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }
      const clubId = Number(req.params.id);
      if (!Number.isInteger(clubId) || clubId <= 0) {
        return res.status(400).json({ error: 'Invalid club ID' });
      }
      const deleted = await adminDeleteClub(clubId);
      if (!deleted) {
        return res.status(404).json({ error: 'Club not found' });
      }
      res.json({ deleted: true, id: clubId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete club';
      res.status(500).json({ error: message });
    }
  }
);

app.post('/api/admin/notices', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }
    const {
      referenceCode,
      title,
      category,
      priority,
      publishedDate,
      issuedBy,
      content,
      attachmentLabel,
    } = req.body ?? {};
    if (
      !referenceCode ||
      !title ||
      !category ||
      !priority ||
      !publishedDate ||
      !issuedBy ||
      !content
    ) {
      return res
        .status(400)
        .json({ error: 'Please complete all required notice fields.' });
    }
    const created = await adminCreateNotice({
      referenceCode: String(referenceCode).trim(),
      title: String(title).trim(),
      category: String(category).trim(),
      priority: String(priority).trim(),
      publishedDate: String(publishedDate).trim(),
      issuedBy: String(issuedBy).trim(),
      content: String(content).trim(),
      attachmentLabel: attachmentLabel ? String(attachmentLabel).trim() : null,
    });
    res.status(201).json({ notice: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to publish notice';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/notices/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const staff = await resolveAdminOrFaculty(req);
    if (!staff) {
      return res
        .status(403)
        .json({ error: 'Admin or Faculty Coordinator access required.' });
    }
    const noticeId = Number(req.params.id);
    if (!Number.isInteger(noticeId) || noticeId <= 0) {
      return res.status(400).json({ error: 'Invalid notice ID' });
    }
    const b = req.body ?? {};
    const updated = await adminUpdateNotice(noticeId, {
      ...(b.referenceCode !== undefined
        ? { referenceCode: String(b.referenceCode).trim() }
        : {}),
      ...(b.title !== undefined ? { title: String(b.title).trim() } : {}),
      ...(b.category !== undefined
        ? { category: String(b.category).trim() }
        : {}),
      ...(b.priority !== undefined
        ? { priority: String(b.priority).trim() }
        : {}),
      ...(b.publishedDate !== undefined
        ? { publishedDate: String(b.publishedDate).trim() }
        : {}),
      ...(b.issuedBy !== undefined
        ? { issuedBy: String(b.issuedBy).trim() }
        : {}),
      ...(b.content !== undefined ? { content: String(b.content).trim() } : {}),
      ...(b.attachmentLabel !== undefined
        ? {
            attachmentLabel: b.attachmentLabel
              ? String(b.attachmentLabel).trim()
              : null,
          }
        : {}),
    });
    if (!updated) {
      return res.status(404).json({ error: 'Notice not found' });
    }
    res.json({ notice: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update notice';
    res.status(500).json({ error: message });
  }
});

app.delete(
  '/api/admin/notices/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }
      const noticeId = Number(req.params.id);
      if (!Number.isInteger(noticeId) || noticeId <= 0) {
        return res.status(400).json({ error: 'Invalid notice ID' });
      }
      const deleted = await adminDeleteNotice(noticeId);
      if (!deleted) {
        return res.status(404).json({ error: 'Notice not found' });
      }
      res.json({ deleted: true, id: noticeId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete notice';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/admin/achievements',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }
      const {
        title,
        recipientName,
        recipientRole,
        department,
        clubName,
        category,
        awardLevel,
        achievedDate,
        summary,
      } = req.body ?? {};
      if (
        !title ||
        !recipientName ||
        !recipientRole ||
        !department ||
        !category ||
        !awardLevel ||
        !achievedDate ||
        !summary
      ) {
        return res
          .status(400)
          .json({ error: 'Please complete all required achievement fields.' });
      }
      const created = await adminCreateAchievement({
        title: String(title).trim(),
        recipientName: String(recipientName).trim(),
        recipientRole: String(recipientRole).trim(),
        department: String(department).trim(),
        clubName: clubName ? String(clubName).trim() : null,
        category: String(category).trim(),
        awardLevel: String(awardLevel).trim(),
        achievedDate: String(achievedDate).trim(),
        summary: String(summary).trim(),
      });
      res.status(201).json({ achievement: created });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to create achievement';
      res.status(500).json({ error: message });
    }
  }
);

app.put(
  '/api/admin/achievements/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }
      const achievementId = Number(req.params.id);
      if (!Number.isInteger(achievementId) || achievementId <= 0) {
        return res.status(400).json({ error: 'Invalid achievement ID' });
      }
      const b = req.body ?? {};
      const updated = await adminUpdateAchievement(achievementId, {
        ...(b.title !== undefined ? { title: String(b.title).trim() } : {}),
        ...(b.recipientName !== undefined
          ? { recipientName: String(b.recipientName).trim() }
          : {}),
        ...(b.recipientRole !== undefined
          ? { recipientRole: String(b.recipientRole).trim() }
          : {}),
        ...(b.department !== undefined
          ? { department: String(b.department).trim() }
          : {}),
        ...(b.clubName !== undefined
          ? { clubName: b.clubName ? String(b.clubName).trim() : null }
          : {}),
        ...(b.category !== undefined
          ? { category: String(b.category).trim() }
          : {}),
        ...(b.awardLevel !== undefined
          ? { awardLevel: String(b.awardLevel).trim() }
          : {}),
        ...(b.achievedDate !== undefined
          ? { achievedDate: String(b.achievedDate).trim() }
          : {}),
        ...(b.summary !== undefined
          ? { summary: String(b.summary).trim() }
          : {}),
      });
      if (!updated) {
        return res.status(404).json({ error: 'Achievement not found' });
      }
      res.json({ achievement: updated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update achievement';
      res.status(500).json({ error: message });
    }
  }
);

app.delete(
  '/api/admin/achievements/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }
      const achievementId = Number(req.params.id);
      if (!Number.isInteger(achievementId) || achievementId <= 0) {
        return res.status(400).json({ error: 'Invalid achievement ID' });
      }
      const deleted = await adminDeleteAchievement(achievementId);
      if (!deleted) {
        return res.status(404).json({ error: 'Achievement not found' });
      }
      res.json({ deleted: true, id: achievementId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete achievement';
      res.status(500).json({ error: message });
    }
  }
);

app.post('/api/admin/faculty', requireAuth, async (req: AuthRequest, res) => {
  try {
    const admin = await resolveAdminUser(req);
    if (!admin) {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    const {
      name,
      title,
      department,
      email,
      phone,
      officeLocation,
      officeHours,
      specialization,
      initials,
      bio,
    } = req.body ?? {};
    if (
      !name ||
      !title ||
      !department ||
      !email ||
      !phone ||
      !officeLocation ||
      !officeHours ||
      !specialization ||
      !bio
    ) {
      return res
        .status(400)
        .json({ error: 'Please complete all faculty coordinator fields.' });
    }
    const computedInitials =
      String(initials || '').trim() ||
      String(name)
        .split(' ')
        .filter((part) => /^[A-Za-z]/.test(part) && !part.endsWith('.'))
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('') ||
      'FC';

    const created = await adminCreateFaculty({
      name: String(name).trim(),
      title: String(title).trim(),
      department: String(department).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      officeLocation: String(officeLocation).trim(),
      officeHours: String(officeHours).trim(),
      specialization: String(specialization).trim(),
      initials: computedInitials,
      bio: String(bio).trim(),
    });
    res.status(201).json({ faculty: created });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to add faculty coordinator';
    res.status(500).json({ error: message });
  }
});

app.put(
  '/api/admin/faculty/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const facultyId = Number(req.params.id);
      if (!Number.isInteger(facultyId) || facultyId <= 0) {
        return res.status(400).json({ error: 'Invalid faculty ID' });
      }
      const b = req.body ?? {};
      const updated = await adminUpdateFaculty(facultyId, {
        ...(b.name !== undefined ? { name: String(b.name).trim() } : {}),
        ...(b.title !== undefined ? { title: String(b.title).trim() } : {}),
        ...(b.department !== undefined
          ? { department: String(b.department).trim() }
          : {}),
        ...(b.email !== undefined
          ? { email: String(b.email).trim().toLowerCase() }
          : {}),
        ...(b.phone !== undefined ? { phone: String(b.phone).trim() } : {}),
        ...(b.officeLocation !== undefined
          ? { officeLocation: String(b.officeLocation).trim() }
          : {}),
        ...(b.officeHours !== undefined
          ? { officeHours: String(b.officeHours).trim() }
          : {}),
        ...(b.specialization !== undefined
          ? { specialization: String(b.specialization).trim() }
          : {}),
        ...(b.initials !== undefined
          ? { initials: String(b.initials).trim() }
          : {}),
        ...(b.bio !== undefined ? { bio: String(b.bio).trim() } : {}),
      });
      if (!updated) {
        return res.status(404).json({ error: 'Faculty coordinator not found' });
      }
      res.json({ faculty: updated });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to update faculty coordinator';
      res.status(500).json({ error: message });
    }
  }
);

app.delete(
  '/api/admin/faculty/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const facultyId = Number(req.params.id);
      if (!Number.isInteger(facultyId) || facultyId <= 0) {
        return res.status(400).json({ error: 'Invalid faculty ID' });
      }
      const deleted = await adminDeleteFaculty(facultyId);
      if (!deleted) {
        return res.status(404).json({ error: 'Faculty coordinator not found' });
      }
      res.json({ deleted: true, id: facultyId });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to delete faculty coordinator';
      res.status(500).json({ error: message });
    }
  }
);

app.delete(
  '/api/admin/feedback/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const feedbackId = Number(req.params.id);
      if (!Number.isInteger(feedbackId) || feedbackId <= 0) {
        return res.status(400).json({ error: 'Invalid feedback ID' });
      }
      const deleted = await adminDeleteFeedback(feedbackId);
      if (!deleted) {
        return res.status(404).json({ error: 'Feedback entry not found' });
      }
      res.json({ deleted: true, id: feedbackId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete feedback';
      res.status(500).json({ error: message });
    }
  }
);

app.patch(
  '/api/admin/registrations/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const staff = await resolveAdminOrFaculty(req);
      if (!staff) {
        return res
          .status(403)
          .json({ error: 'Admin or Faculty Coordinator access required.' });
      }
      const registrationId = Number(req.params.id);
      const { status } = req.body ?? {};
      const nextStatus = String(status || '').trim();
      if (
        !Number.isInteger(registrationId) ||
        registrationId <= 0 ||
        !['confirmed', 'waitlisted', 'cancelled'].includes(nextStatus)
      ) {
        return res.status(400).json({ error: 'Invalid status update request.' });
      }
      const updated = await adminUpdateRegistrationStatus(
        registrationId,
        nextStatus
      );
      if (!updated) {
        return res.status(404).json({ error: 'Registration not found' });
      }
      res.json({ registration: updated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update registration';
      res.status(500).json({ error: message });
    }
  }
);

app.delete(
  '/api/admin/registrations/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const registrationId = Number(req.params.id);
      if (!Number.isInteger(registrationId) || registrationId <= 0) {
        return res.status(400).json({ error: 'Invalid registration ID' });
      }
      const deleted = await adminDeleteRegistration(registrationId);
      if (!deleted) {
        return res.status(404).json({ error: 'Registration not found' });
      }
      res.json({ deleted: true, id: registrationId });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to remove registration';
      res.status(500).json({ error: message });
    }
  }
);

app.patch(
  '/api/admin/inquiries/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const inquiryId = Number(req.params.id);
      const { status } = req.body ?? {};
      const nextStatus = String(status || '').trim();
      if (
        !Number.isInteger(inquiryId) ||
        inquiryId <= 0 ||
        !['received', 'in_progress', 'resolved'].includes(nextStatus)
      ) {
        return res.status(400).json({ error: 'Invalid inquiry status update.' });
      }
      const updated = await adminUpdateInquiryStatus(inquiryId, nextStatus);
      if (!updated) {
        return res.status(404).json({ error: 'Inquiry not found' });
      }
      res.json({ inquiry: updated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update inquiry';
      res.status(500).json({ error: message });
    }
  }
);

app.patch(
  '/api/admin/users/:id/role',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const targetUserId = Number(req.params.id);
      const nextRole = String(req.body?.role || '').trim();
      if (
        !Number.isInteger(targetUserId) ||
        targetUserId <= 0 ||
        (nextRole !== 'admin' && nextRole !== 'faculty' && nextRole !== 'student')
      ) {
        return res.status(400).json({ error: 'Invalid user role update request.' });
      }
      if (targetUserId === admin.id && nextRole !== 'admin') {
        return res
          .status(400)
          .json({ error: 'You cannot demote your own active administrator account.' });
      }
      const updated = await updateUserRole(targetUserId, nextRole);
      if (!updated) {
        return res.status(404).json({ error: 'User account not found.' });
      }
      res.json({ user: updated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update user role';
      res.status(400).json({ error: message });
    }
  }
);

app.post(
  '/api/admin/clear-stock-photos',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const result = await adminClearStockPhotos();
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to remove sample stock photos';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/admin/clear-demo-data',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const admin = await resolveAdminUser(req);
      if (!admin) {
        return res.status(403).json({ error: 'Admin access required.' });
      }
      const result = await adminClearDemoData();
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to clear sample campus data';
      res.status(500).json({ error: message });
    }
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusSphere server listening on port ${PORT}`);
  });
}

startServer();
