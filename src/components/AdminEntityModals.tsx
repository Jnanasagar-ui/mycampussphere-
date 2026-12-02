import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  AchievementItem,
  CampusEvent,
  Club,
  FacultyCoordinator,
  GalleryItem,
  NoticeItem,
} from '../types/campus';
import { CollegePhotoPicker } from './CollegePhotoPicker';

const EVENT_CATEGORIES = [
  'Symposium',
  'Cultural',
  'Hackathon',
  'Workshop',
  'Seminar',
];

const CLUB_CATEGORIES = [
  'Technical',
  'Cultural',
  'Design & Arts',
  'Literary',
  'Social Impact',
];

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function EventEditorModal({
  existing,
  clubs,
  facultyCoordinators,
  galleryItems,
  getToken,
  onClose,
  onSaved,
}: {
  existing: CampusEvent | null;
  clubs: Club[];
  facultyCoordinators: FacultyCoordinator[];
  galleryItems: GalleryItem[];
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [title, setTitle] = useState(existing?.title || '');
  const [category, setCategory] = useState(
    existing?.category || EVENT_CATEGORIES[0]
  );
  const [eventDate, setEventDate] = useState(
    existing?.eventDate || todayIsoDate()
  );
  const [startTime, setStartTime] = useState(existing?.startTime || '14:00');
  const [endTime, setEndTime] = useState(existing?.endTime || '17:00');
  const [venue, setVenue] = useState(existing?.venue || '');
  const [capacity, setCapacity] = useState(existing?.capacity || 120);
  const [clubId, setClubId] = useState(
    existing?.clubId ? String(existing.clubId) : clubs[0] ? String(clubs[0].id) : ''
  );
  const [facultyCoordinatorId, setFacultyCoordinatorId] = useState(
    existing?.facultyCoordinatorId
      ? String(existing.facultyCoordinatorId)
      : facultyCoordinators[0]
        ? String(facultyCoordinators[0].id)
        : ''
  );
  const [imageUrl, setImageUrl] = useState(existing?.imageUrl || '');
  const [isFeatured, setIsFeatured] = useState(Boolean(existing?.isFeatured));
  const [summary, setSummary] = useState(existing?.summary || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      const url = existing
        ? `/api/admin/events/${existing.id}`
        : '/api/admin/events';
      const method = existing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          category,
          eventDate,
          startTime,
          endTime,
          venue,
          capacity: Number(capacity),
          clubId: clubId ? Number(clubId) : null,
          facultyCoordinatorId: facultyCoordinatorId
            ? Number(facultyCoordinatorId)
            : null,
          imageUrl,
          isFeatured,
          summary,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save event');
      onSaved(
        existing
          ? 'Event updated in CampusSphere.'
          : 'New event published to CampusSphere.'
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shared-event-modal-title"
    >
      <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4 mb-5">
          <h2
            id="shared-event-modal-title"
            className="font-editorial text-2xl font-semibold text-[#1C1917]"
          >
            {existing ? 'Edit Campus Event' : 'Publish New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event editor"
            className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="ev-title"
              className="block text-xs font-semibold text-[#1C1917] mb-1"
            >
              Event Title
            </label>
            <input
              id="ev-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="ev-category"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Category
              </label>
              <select
                id="ev-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ev-date"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Event Date
              </label>
              <input
                id="ev-date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>

            <div>
              <label
                htmlFor="ev-capacity"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Seat Capacity
              </label>
              <input
                id="ev-capacity"
                type="number"
                min={1}
                max={5000}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="ev-start"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Start Time
              </label>
              <input
                id="ev-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>

            <div>
              <label
                htmlFor="ev-end"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                End Time
              </label>
              <input
                id="ev-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>

            <div>
              <label
                htmlFor="ev-venue"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Campus Venue
              </label>
              <input
                id="ev-venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ev-club"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Host Club
              </label>
              <select
                id="ev-club"
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              >
                <option value="">Student Affairs General</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ev-faculty"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Faculty Coordinator
              </label>
              <select
                id="ev-faculty"
                value={facultyCoordinatorId}
                onChange={(e) => setFacultyCoordinatorId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              >
                <option value="">Student Affairs Office</option>
                {facultyCoordinators.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <CollegePhotoPicker
            label="Event Cover Photo (Optional)"
            imageUrl={imageUrl}
            previewTitle={title || 'Event Cover Photo'}
            galleryItems={galleryItems}
            onChange={setImageUrl}
          />

          <div>
            <label
              htmlFor="ev-summary"
              className="block text-xs font-semibold text-[#1C1917] mb-1"
            >
              Short Summary
            </label>
            <input
              id="ev-summary"
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
            />
          </div>

          <div>
            <label
              htmlFor="ev-desc"
              className="block text-xs font-semibold text-[#1C1917] mb-1"
            >
              Full Event Description
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 rounded border-[#D6CEBE] text-[#1E3A8A]"
            />
            <span>Feature this event on CampusSphere Home</span>
          </label>

          <div className="pt-4 border-t border-[#E7E2D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : existing
                  ? 'Save Changes'
                  : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ClubEditorModal({
  existing,
  facultyCoordinators,
  galleryItems,
  getToken,
  onClose,
  onSaved,
}: {
  existing: Club | null;
  facultyCoordinators: FacultyCoordinator[];
  galleryItems: GalleryItem[];
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(existing?.name || '');
  const [category, setCategory] = useState(
    existing?.category || CLUB_CATEGORIES[0]
  );
  const [tagline, setTagline] = useState(existing?.tagline || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [meetingSchedule, setMeetingSchedule] = useState(
    existing?.meetingSchedule || ''
  );
  const [location, setLocation] = useState(existing?.location || '');
  const [foundedYear, setFoundedYear] = useState(existing?.foundedYear || 2024);
  const [presidentName, setPresidentName] = useState(
    existing?.presidentName || ''
  );
  const [contactEmail, setContactEmail] = useState(
    existing?.contactEmail || ''
  );
  const [imageUrl, setImageUrl] = useState(existing?.imageUrl || '');
  const [facultyCoordinatorId, setFacultyCoordinatorId] = useState(
    existing?.facultyCoordinatorId ? String(existing.facultyCoordinatorId) : ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      const url = existing
        ? `/api/admin/clubs/${existing.id}`
        : '/api/admin/clubs';
      const method = existing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          category,
          tagline,
          description,
          meetingSchedule,
          location,
          foundedYear: Number(foundedYear),
          presidentName,
          contactEmail,
          imageUrl,
          facultyCoordinatorId: facultyCoordinatorId
            ? Number(facultyCoordinatorId)
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save club');
      onSaved(existing ? 'Club details updated.' : 'New club chartered.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4 mb-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            {existing ? 'Edit Student Club' : 'Charter New Club'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close club editor"
            className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Club Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              >
                {CLUB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Tagline
            </label>
            <input
              type="text"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Meeting Schedule
              </label>
              <input
                type="text"
                required
                value={meetingSchedule}
                onChange={(e) => setMeetingSchedule(e.target.value)}
                placeholder="e.g., Thursdays, 17:30 - 19:30"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Location
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                President Name
              </label>
              <input
                type="text"
                required
                value={presidentName}
                onChange={(e) => setPresidentName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Contact Email
              </label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Founded Year
              </label>
              <input
                type="number"
                required
                value={foundedYear}
                onChange={(e) => setFoundedYear(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Faculty Coordinator
            </label>
            <select
              value={facultyCoordinatorId}
              onChange={(e) => setFacultyCoordinatorId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            >
              <option value="">Student Affairs Advisory</option>
              {facultyCoordinators.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <CollegePhotoPicker
            label="Club Cover Photo (Optional)"
            imageUrl={imageUrl}
            previewTitle={name || 'Club Cover Photo'}
            galleryItems={galleryItems}
            onChange={setImageUrl}
          />

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Full Description
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-[#E7E2D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              {saving ? 'Saving...' : existing ? 'Save Club' : 'Create Club'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NoticeEditorModal({
  existing,
  getToken,
  onClose,
  onSaved,
}: {
  existing: NoticeItem | null;
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [referenceCode, setReferenceCode] = useState(
    existing?.referenceCode || `CS-NTC-${Date.now().toString().slice(-4)}`
  );
  const [title, setTitle] = useState(existing?.title || '');
  const [category, setCategory] = useState(existing?.category || 'Events');
  const [priority, setPriority] = useState(existing?.priority || 'Important');
  const [publishedDate, setPublishedDate] = useState(
    existing?.publishedDate || todayIsoDate()
  );
  const [issuedBy, setIssuedBy] = useState(
    existing?.issuedBy || 'Office of Student Affairs'
  );
  const [attachmentLabel, setAttachmentLabel] = useState(
    existing?.attachmentLabel || ''
  );
  const [content, setContent] = useState(existing?.content || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      const url = existing
        ? `/api/admin/notices/${existing.id}`
        : '/api/admin/notices';
      const method = existing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          referenceCode,
          title,
          category,
          priority,
          publishedDate,
          issuedBy,
          attachmentLabel: attachmentLabel || null,
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save notice');
      onSaved(existing ? 'Notice updated.' : 'Official notice published.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4 mb-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            {existing ? 'Edit Official Notice' : 'Publish Official Notice'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice editor"
            className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Reference Code
              </label>
              <input
                type="text"
                required
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              >
                <option value="Urgent">Urgent</option>
                <option value="Important">Important</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              >
                <option value="Events">Events</option>
                <option value="Clubs">Clubs</option>
                <option value="Academic">Academic</option>
                <option value="Administration">Administration</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Notice Headline
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Published Date
              </label>
              <input
                type="date"
                required
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Issued By
              </label>
              <input
                type="text"
                required
                value={issuedBy}
                onChange={(e) => setIssuedBy(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Attachment Name (Optional)
              </label>
              <input
                type="text"
                value={attachmentLabel}
                onChange={(e) => setAttachmentLabel(e.target.value)}
                placeholder="Circular_Brief.pdf"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Circular Details
            </label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-[#E7E2D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              {saving ? 'Saving...' : existing ? 'Save Notice' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AchievementEditorModal({
  existing,
  getToken,
  onClose,
  onSaved,
}: {
  existing: AchievementItem | null;
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [title, setTitle] = useState(existing?.title || '');
  const [recipientName, setRecipientName] = useState(
    existing?.recipientName || ''
  );
  const [recipientRole, setRecipientRole] = useState(
    existing?.recipientRole || ''
  );
  const [department, setDepartment] = useState(
    existing?.department || 'Computer Science & AI'
  );
  const [clubName, setClubName] = useState(existing?.clubName || '');
  const [category, setCategory] = useState(existing?.category || 'Research');
  const [awardLevel, setAwardLevel] = useState(
    existing?.awardLevel || 'National'
  );
  const [achievedDate, setAchievedDate] = useState(
    existing?.achievedDate || todayIsoDate()
  );
  const [summary, setSummary] = useState(existing?.summary || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      const url = existing
        ? `/api/admin/achievements/${existing.id}`
        : '/api/admin/achievements';
      const method = existing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          recipientName,
          recipientRole,
          department,
          clubName: clubName || null,
          category,
          awardLevel,
          achievedDate,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save achievement');
      onSaved(existing ? 'Achievement updated.' : 'Achievement recorded.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4 mb-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            {existing ? 'Edit Achievement' : 'Record Student Achievement'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievement editor"
            className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Award / Honor Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Recipient Name(s)
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Recipient Role
              </label>
              <input
                type="text"
                required
                value={recipientRole}
                onChange={(e) => setRecipientRole(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Department
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Affiliated Club (Optional)
              </label>
              <input
                type="text"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              >
                <option value="Research">Research</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Cultural">Cultural</option>
                <option value="Leadership">Leadership</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Award Level
              </label>
              <select
                value={awardLevel}
                onChange={(e) => setAwardLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              >
                <option value="National">National</option>
                <option value="International">International</option>
                <option value="Inter-Collegiate">Inter-Collegiate</option>
                <option value="University Honor">University Honor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={achievedDate}
                onChange={(e) => setAchievedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Citation Summary
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-[#E7E2D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : existing
                  ? 'Save Achievement'
                  : 'Record Achievement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FacultyEditorModal({
  existing,
  getToken,
  onClose,
  onSaved,
}: {
  existing: FacultyCoordinator | null;
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(existing?.name || '');
  const [title, setTitle] = useState(existing?.title || '');
  const [department, setDepartment] = useState(existing?.department || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [officeLocation, setOfficeLocation] = useState(
    existing?.officeLocation || ''
  );
  const [officeHours, setOfficeHours] = useState(existing?.officeHours || '');
  const [specialization, setSpecialization] = useState(
    existing?.specialization || ''
  );
  const [initials, setInitials] = useState(existing?.initials || '');
  const [bio, setBio] = useState(existing?.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      const url = existing
        ? `/api/admin/faculty/${existing.id}`
        : '/api/admin/faculty';
      const method = existing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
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
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || 'Failed to save faculty coordinator');
      onSaved(
        existing
          ? 'Faculty coordinator updated.'
          : 'Faculty coordinator added.'
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4 mb-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            {existing
              ? 'Edit Faculty Coordinator'
              : 'Add Faculty Coordinator'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close faculty editor"
            className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Full Name &amp; Title Prefix
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Dr. Priya Menon"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Initials
              </label>
              <input
                type="text"
                maxLength={3}
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase())}
                placeholder="PM"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Academic Role
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Professor of Computer Science"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Department
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Coordinator Email (grants Faculty Coordinator access)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Phone
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Office Location
              </label>
              <input
                type="text"
                required
                value={officeLocation}
                onChange={(e) => setOfficeLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Office Hours
              </label>
              <input
                type="text"
                required
                value={officeHours}
                onChange={(e) => setOfficeHours(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Specialization
            </label>
            <input
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              Faculty Bio
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-[#E7E2D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              {saving ? 'Saving...' : existing ? 'Save Faculty' : 'Add Faculty'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
