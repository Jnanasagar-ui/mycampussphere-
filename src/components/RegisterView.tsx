import { CheckCircle2, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { CampusEvent, Club, RegistrationRecord } from '../types/campus';

interface RegisterViewProps {
  events: CampusEvent[];
  clubs: Club[];
  preselectedType: 'event' | 'club';
  preselectedEventId: number | null;
  preselectedClubId: number | null;
  onRegistrationChanged: () => void;
}

const DEPARTMENTS = [
  'Computer Science & AI',
  'Mechanical & Robotics Engineering',
  'Architecture & Spatial Design',
  'Humanities & Fine Arts',
  'Liberal Arts & Rhetoric',
  'Environmental Sciences',
  'Electrical & Electronics Engineering',
];

const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export function RegisterView({
  events,
  clubs,
  preselectedType,
  preselectedEventId,
  preselectedClubId,
  onRegistrationChanged,
}: RegisterViewProps) {
  const { user, signInWithGoogle, getToken } = useAuth();
  const [regType, setRegType] = useState<'event' | 'club'>(preselectedType);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    preselectedEventId
      ? String(preselectedEventId)
      : events[0]
        ? String(events[0].id)
        : ''
  );
  const [selectedClubId, setSelectedClubId] = useState<string>(
    preselectedClubId
      ? String(preselectedClubId)
      : clubs[0]
        ? String(clubs[0].id)
        : ''
  );

  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [semester, setSemester] = useState(SEMESTERS[2]);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [myRegistrations, setMyRegistrations] = useState<RegistrationRecord[]>(
    []
  );
  const [loadingMine, setLoadingMine] = useState(false);

  useEffect(() => {
    setRegType(preselectedType);
    if (preselectedEventId) {
      setSelectedEventId(String(preselectedEventId));
    } else if (!selectedEventId && events[0]) {
      setSelectedEventId(String(events[0].id));
    }
    if (preselectedClubId) {
      setSelectedClubId(String(preselectedClubId));
    } else if (!selectedClubId && clubs[0]) {
      setSelectedClubId(String(clubs[0].id));
    }
  }, [preselectedType, preselectedEventId, preselectedClubId, events, clubs, selectedEventId, selectedClubId]);

  useEffect(() => {
    if (user) {
      setStudentName((prev) => prev || user.displayName || '');
      setStudentEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const fetchMyRegistrations = useCallback(async () => {
    if (!user) {
      setMyRegistrations([]);
      return;
    }
    setLoadingMine(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/registrations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyRegistrations(data.registrations || []);
      }
    } catch {
      // Handled gracefully in UI
    } finally {
      setLoadingMine(false);
    }
  }, [user, getToken]);

  useEffect(() => {
    void fetchMyRegistrations();
  }, [fetchMyRegistrations]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!user) {
      const signedInUser = await signInWithGoogle();
      if (!signedInUser) {
        setStatusMessage({
          type: 'error',
          text: 'Please sign in with Google to save your registration.',
        });
        return;
      }
    }

    const token = await getToken();
    if (!token) {
      setStatusMessage({
        type: 'error',
        text: 'Authentication token unavailable. Please sign in again.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          registrationType: regType,
          eventId: regType === 'event' ? Number(selectedEventId) : null,
          clubId: regType === 'club' ? Number(selectedClubId) : null,
          studentName,
          studentEmail,
          rollNumber,
          department,
          semester,
          phone,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not complete registration');
      }

      setStatusMessage({
        type: 'success',
        text: data.duplicate
          ? 'You are already registered for this selection. Your existing confirmation is listed below.'
          : 'Registration confirmed and saved to CampusSphere.',
      });
      setNotes('');
      await fetchMyRegistrations();
      onRegistrationChanged();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRegistration = async (id: number) => {
    const token = await getToken();
    if (!token) return;
    try {
      const res = await fetch(`/api/registrations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await fetchMyRegistrations();
        onRegistrationChanged();
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not cancel registration. Please retry.',
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
          Student Enrollment
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
          Event &amp; Club Registration
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
          Reserve seats for upcoming symposiums and workshops or apply for
          semester club membership. All confirmations persist in your student
          record.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E7E2D8] rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setRegType('event')}
              className={`px-4 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                regType === 'event'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Event Registration
            </button>
            <button
              type="button"
              onClick={() => setRegType('club')}
              className={`px-4 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                regType === 'club'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Club Membership
            </button>
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`p-4 rounded-lg border text-sm flex items-start gap-2.5 ${
                statusMessage.type === 'success'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              }`}
            >
              {statusMessage.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="selection-target"
              className="block text-xs font-semibold text-[#1C1917] mb-1.5"
            >
              {regType === 'event'
                ? 'Select Event or Symposium'
                : 'Select Student Club'}
            </label>
            {regType === 'event' ? (
              <select
                id="selection-target"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                {events.length === 0 ? (
                  <option value="">No college events published yet</option>
                ) : (
                  events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} — {ev.eventDate} ({ev.venue})
                    </option>
                  ))
                )}
              </select>
            ) : (
              <select
                id="selection-target"
                value={selectedClubId}
                onChange={(e) => setSelectedClubId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                {clubs.length === 0 ? (
                  <option value="">No college clubs added yet</option>
                ) : (
                  clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.category} ({c.meetingSchedule})
                    </option>
                  ))
                )}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-name"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="student-name"
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g., Maya Lin"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="student-email"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                University Email
              </label>
              <input
                id="student-email"
                type="email"
                required
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="student@campussphere.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="roll-number"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Student Roll / ID Number
              </label>
              <input
                id="roll-number"
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g., CS2026-104"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="student-phone"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Contact Phone
              </label>
              <input
                id="student-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 019-2834"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="department"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Department
              </label>
              <select
                id="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="semester"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Current Semester
              </label>
              <select
                id="semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-notes"
              className="block text-xs font-semibold text-[#1C1917] mb-1.5"
            >
              Interests or Team Notes (Optional)
            </label>
            <textarea
              id="reg-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share project interests, instrument experience, or dietary requirements..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#57534E]">
              {user
                ? `Signed in as ${user.email}`
                : 'Google Sign-In verifies your student identity before saving.'}
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : user
                  ? 'Confirm Registration'
                  : 'Sign In with Google & Register'}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-5 bg-white border border-[#E7E2D8] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-3">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
                My Registrations
              </h2>
              <p className="text-xs text-[#57534E]">
                Saved student seats &amp; club memberships
              </p>
            </div>
            <span className="font-mono text-sm font-medium text-[#1C1917] tabular-nums">
              {myRegistrations.length}
            </span>
          </div>

          {!user ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-[#57534E]">
                Sign in with your Google account to view and manage your saved
                event seats and club memberships.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          ) : loadingMine ? (
            <p className="text-sm text-[#57534E] py-4">
              Loading your registrations...
            </p>
          ) : myRegistrations.length === 0 ? (
            <p className="text-sm text-[#57534E] py-4">
              You have not submitted any registrations yet. Use the form to
              reserve a seat or join a club.
            </p>
          ) : (
            <div className="divide-y divide-[#E7E2D8]">
              {myRegistrations.map((reg) => {
                const isEvent = reg.registrationType === 'event';
                return (
                  <div key={reg.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1E3A8A] mb-0.5">
                          {isEvent ? 'Event Seat' : 'Club Membership'} ·{' '}
                          <span className="font-mono tabular-nums">
                            {reg.rollNumber}
                          </span>
                        </p>
                        <h3 className="text-sm font-semibold text-[#1C1917] leading-snug">
                          {isEvent
                            ? reg.eventTitle || 'Campus Event'
                            : reg.clubName || 'Student Club'}
                        </h3>
                        <p className="text-xs text-[#57534E] mt-1">
                          {isEvent
                            ? `${reg.eventDate || ''} · ${reg.eventVenue || ''}`
                            : reg.clubLocation || ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCancelRegistration(reg.id)}
                        aria-label="Cancel registration"
                        title="Cancel registration"
                        className="p-2 text-[#57534E] hover:text-[#991B1B] rounded-lg hover:bg-[#FEF2F2] transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
