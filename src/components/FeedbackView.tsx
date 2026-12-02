import { CheckCircle2, Star } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { FeedbackEntry } from '../types/campus';

interface FeedbackViewProps {
  feedbackEntries: FeedbackEntry[];
  onFeedbackSubmitted: () => void;
}

const TOPICS = [
  'Events',
  'Clubs',
  'Calendar',
  'Faculty Support',
  'Campus Facilities',
  'Portal Experience',
];

const DEPARTMENTS = [
  'Computer Science & AI',
  'Mechanical & Robotics Engineering',
  'Architecture & Spatial Design',
  'Humanities & Fine Arts',
  'Liberal Arts & Rhetoric',
  'Environmental Sciences',
];

export function FeedbackView({
  feedbackEntries,
  onFeedbackSubmitted,
}: FeedbackViewProps) {
  const { user, signInWithGoogle, getToken } = useAuth();
  const [studentName, setStudentName] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [moduleTopic, setModuleTopic] = useState(TOPICS[0]);
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (user?.displayName) {
      setStudentName((prev) => prev || user.displayName || '');
    }
  }, [user]);

  const averageRating = useMemo(() => {
    if (feedbackEntries.length === 0) return '0.0';
    const sum = feedbackEntries.reduce((acc, f) => acc + f.rating, 0);
    return (sum / feedbackEntries.length).toFixed(1);
  }, [feedbackEntries]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackNotice(null);

    if (!user) {
      const signedIn = await signInWithGoogle();
      if (!signedIn) {
        setFeedbackNotice({
          type: 'error',
          text: 'Please sign in with Google to submit student feedback.',
        });
        return;
      }
    }

    const token = await getToken();
    if (!token) {
      setFeedbackNotice({
        type: 'error',
        text: 'Authentication token missing. Please sign in again.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentName,
          department,
          moduleTopic,
          rating,
          comments,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit feedback');
      }
      setFeedbackNotice({
        type: 'success',
        text: 'Thank you — your feedback has been recorded in CampusSphere.',
      });
      setComments('');
      setRating(5);
      onFeedbackSubmitted();
    } catch (err) {
      setFeedbackNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            Student Voice
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Campus Feedback
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
            Rate events, club organization, faculty mentorship, and portal tools
            to help Student Affairs improve each semester.
          </p>
        </div>

        <div className="text-left md:text-right">
          <p className="text-xs text-[#57534E]">Average Student Rating</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {averageRating} / 5.0
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E7E2D8] rounded-xl p-6 sm:p-7 space-y-5"
        >
          <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
            Submit Feedback
          </h2>

          {feedbackNotice && (
            <div
              role="status"
              className={`p-3.5 rounded-lg border text-sm flex items-start gap-2 ${
                feedbackNotice.type === 'success'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              }`}
            >
              {feedbackNotice.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              )}
              <span>{feedbackNotice.text}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="fb-name"
              className="block text-xs font-semibold text-[#1C1917] mb-1.5"
            >
              Student Name
            </label>
            <input
              id="fb-name"
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="fb-dept"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Department
              </label>
              <select
                id="fb-dept"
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
                htmlFor="fb-topic"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Module / Topic
              </label>
              <select
                id="fb-topic"
                value={moduleTopic}
                onChange={(e) => setModuleTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#1C1917] mb-2">
              Rating ({rating} of 5)
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5`}
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                    value <= rating
                      ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                      : 'bg-[#FBF9F5] border-[#D6CEBE] text-[#78716C] hover:border-[#1E3A8A]'
                  }`}
                >
                  <Star
                    className="w-4 h-4"
                    fill={value <= rating ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="fb-comments"
              className="block text-xs font-semibold text-[#1C1917] mb-1.5"
            >
              Your Comments
            </label>
            <textarea
              id="fb-comments"
              rows={4}
              required
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Share what worked well or what we can improve..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-5 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Submitting...'
              : user
                ? 'Submit Feedback'
                : 'Sign In with Google & Submit'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-3">
            <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
              Recent Student Feedback
            </h2>
            <span className="font-mono text-xs text-[#57534E] tabular-nums">
              {feedbackEntries.length} responses
            </span>
          </div>

          <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
            {feedbackEntries.map((entry) => (
              <article key={entry.id} className="p-5 sm:p-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[#57534E]">
                    <span className="font-semibold text-[#1C1917]">
                      {entry.studentName}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{entry.department}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#1E3A8A] font-medium">
                      {entry.moduleTopic}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                    {entry.rating}.0 / 5
                  </span>
                </div>
                <p className="text-sm text-[#44403C] leading-relaxed">
                  {entry.comments}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
