import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { ContactInquiryRecord, FacultyCoordinator } from '../types/campus';

interface ContactViewProps {
  preselectedFaculty: FacultyCoordinator | null;
}

const CATEGORIES = [
  'Event Inquiry',
  'New Club Proposal',
  'Faculty Coordination',
  'General Support',
];

export function ContactView({ preselectedFaculty }: ContactViewProps) {
  const { user, signInWithGoogle, getToken } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);

  useEffect(() => {
    if (preselectedFaculty) {
      setCategory('Faculty Coordination');
      setSubject(`Inquiry for ${preselectedFaculty.name} (${preselectedFaculty.department})`);
    }
  }, [preselectedFaculty]);

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const fetchInquiries = useCallback(async () => {
    if (!user) {
      setInquiries([]);
      return;
    }
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/contact', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setInquiries(data.inquiries || []);
      }
    } catch {
      // Handled silently
    }
  }, [user, getToken]);

  useEffect(() => {
    void fetchInquiries();
  }, [fetchInquiries]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!user) {
      const signedIn = await signInWithGoogle();
      if (!signedIn) {
        setStatusMessage({
          type: 'error',
          text: 'Please sign in with Google to submit your inquiry.',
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
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName,
          email,
          category,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send inquiry');
      }
      setStatusMessage({
        type: 'success',
        text: 'Your inquiry has been logged with the Student Affairs Desk.',
      });
      setSubject('');
      setMessage('');
      await fetchInquiries();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
          Campus Helpdesk
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
          Contact &amp; Inquiries
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
          Reach the Office of Student Affairs, submit proposals for new student
          clubs, or send coordination inquiries directly to faculty advisors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E7E2D8] rounded-xl p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
            Send a Campus Inquiry
          </h2>

          {statusMessage && (
            <div
              role="status"
              className={`p-3.5 rounded-lg border text-sm flex items-start gap-2 ${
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campussphere.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-category"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Inquiry Category
              </label>
              <select
                id="contact-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief topic summary"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-semibold text-[#1C1917] mb-1.5"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include event dates, club details, or coordination questions..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Sending...'
                : user
                  ? 'Send Inquiry'
                  : 'Sign In with Google & Send'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E7E2D8] rounded-xl p-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
              Student Commons Office
            </h2>
            <dl className="space-y-3 text-sm text-[#44403C]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                <div>
                  <dt className="font-semibold text-[#1C1917]">Location</dt>
                  <dd>Founders Commons, North Wing 104, Central Quadrangle</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                <div>
                  <dt className="font-semibold text-[#1C1917]">Email</dt>
                  <dd>studentaffairs@campussphere.edu</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                <div>
                  <dt className="font-semibold text-[#1C1917]">
                    Helpdesk &amp; Hours
                  </dt>
                  <dd className="font-mono tabular-nums">
                    +1 (555) 214-8000 · Mon–Fri, 08:30–17:30
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {user && inquiries.length > 0 && (
            <div className="bg-white border border-[#E7E2D8] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-3">
                <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                  My Submitted Inquiries
                </h2>
                <span className="font-mono text-xs text-[#57534E] tabular-nums">
                  {inquiries.length}
                </span>
              </div>
              <div className="divide-y divide-[#E7E2D8]">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-xs font-medium text-[#1E3A8A]">
                      {inq.category} · {inq.status}
                    </p>
                    <p className="text-sm font-semibold text-[#1C1917] mt-0.5">
                      {inq.subject}
                    </p>
                    <p className="text-xs text-[#57534E] mt-1 line-clamp-2">
                      {inq.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
