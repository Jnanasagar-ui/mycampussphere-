import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type {
  CampusEvent,
  Club,
  FacultyCoordinator,
  GalleryItem,
  NoticeItem,
} from '../types/campus';
import { EventEditorModal, NoticeEditorModal } from './AdminEntityModals';

interface CalendarNoticesViewProps {
  events: CampusEvent[];
  notices: NoticeItem[];
  clubs: Club[];
  facultyCoordinators: FacultyCoordinator[];
  galleryItems: GalleryItem[];
  onRegisterEvent: (event: CampusEvent) => void;
  onDataChanged: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PRIORITIES = ['All', 'Urgent', 'Important', 'General'];

export function CalendarNoticesView({
  events,
  notices,
  clubs,
  facultyCoordinators,
  galleryItems,
  onRegisterEvent,
  onDataChanged,
}: CalendarNoticesViewProps) {
  const { userRole, getToken } = useAuth();
  const canManage = userRole === 'admin' || userRole === 'faculty';

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<NoticeItem | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [confirmDeleteNoticeId, setConfirmDeleteNoticeId] = useState<number | null>(null);

  const [selectedPriority, setSelectedPriority] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNotice, setActiveNotice] = useState<NoticeItem | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [year, month]);

  const toDateStr = (day: number) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CampusEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.eventDate) || [];
      list.push(ev);
      map.set(ev.eventDate, list);
    }
    return map;
  }, [events]);

  const noticesByDate = useMemo(() => {
    const map = new Map<string, NoticeItem[]>();
    for (const n of notices) {
      const list = map.get(n.publishedDate) || [];
      list.push(n);
      map.set(n.publishedDate, list);
    }
    return map;
  }, [notices]);

  const selectedEvents = eventsByDate.get(selectedDate) || [];
  const selectedNotices = noticesByDate.get(selectedDate) || [];

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices.filter((notice) => {
      const matchesPriority =
        selectedPriority === 'All' || notice.priority === selectedPriority;
      const matchesQuery =
        !q ||
        notice.title.toLowerCase().includes(q) ||
        notice.referenceCode.toLowerCase().includes(q) ||
        notice.issuedBy.toLowerCase().includes(q) ||
        notice.content.toLowerCase().includes(q);
      return matchesPriority && matchesQuery;
    });
  }, [notices, selectedPriority, searchQuery]);

  const goPrevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const goNextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const handleDeleteNotice = async (noticeId: number) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(`/api/admin/notices/${noticeId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmDeleteNoticeId(null);
      onDataChanged();
    }
  };

  return (
    <div className="space-y-14">
      <section className="space-y-8">
        <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
              Term Schedule &amp; Circulars
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
              Campus Calendar &amp; Notices
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[64ch]">
              Review scheduled campus events alongside official notices, safety
              briefings, and charter advisories for upcoming dates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canManage && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Event</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingNotice(null);
                    setNoticeModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Notice</span>
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="min-w-[160px] text-center font-editorial text-lg font-semibold text-[#1C1917]">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E7E2D8] rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[#E7E2D8] bg-[#F2EFE9]/60">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-xs font-semibold text-[#57534E]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[#E7E2D8]">
              {calendarDays.map((day, idx) => {
                if (!day) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[76px] sm:min-h-[96px] bg-[#FBF9F5]/60"
                    />
                  );
                }
                const dateStr = toDateStr(day);
                const dayEvents = eventsByDate.get(dateStr) || [];
                const dayNotices = noticesByDate.get(dateStr) || [];
                const isSelected = selectedDate === dateStr;
                const hasActivity = dayEvents.length > 0 || dayNotices.length > 0;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`min-h-[76px] sm:min-h-[96px] p-2 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] ${
                      isSelected
                        ? 'bg-[#1E3A8A]/8 ring-1 ring-inset ring-[#1E3A8A]'
                        : 'hover:bg-[#FBF9F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`font-mono text-xs sm:text-sm tabular-nums ${
                          isSelected
                            ? 'font-bold text-[#1E3A8A]'
                            : hasActivity
                              ? 'font-semibold text-[#1C1917]'
                              : 'text-[#57534E]'
                        }`}
                      >
                        {day}
                      </span>
                      {(dayEvents.length > 0 || dayNotices.length > 0) && (
                        <span className="text-[11px] font-mono font-medium text-[#1E3A8A] tabular-nums">
                          {dayEvents.length > 0 ? `${dayEvents.length}e` : ''}
                          {dayEvents.length > 0 && dayNotices.length > 0
                            ? ' '
                            : ''}
                          {dayNotices.length > 0 ? `${dayNotices.length}n` : ''}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 w-full overflow-hidden">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <p
                          key={ev.id}
                          className="hidden sm:block text-[11px] leading-tight font-medium text-[#1E3A8A] truncate"
                        >
                          {ev.title}
                        </p>
                      ))}
                      {dayNotices.slice(0, 1).map((n) => (
                        <p
                          key={n.id}
                          className="hidden sm:block text-[11px] leading-tight text-[#9A3412] truncate"
                        >
                          Notice: {n.category}
                        </p>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E7E2D8] rounded-xl p-6 space-y-5">
            <div className="border-b border-[#E7E2D8] pb-3">
              <p className="text-xs font-medium uppercase tracking-widest text-[#57534E]">
                Agenda &amp; Notice Inspector
              </p>
              <h2 className="font-editorial text-xl font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
                {selectedDate}
              </h2>
            </div>

            {selectedEvents.length === 0 && selectedNotices.length === 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-[#57534E]">
                  No campus events or notices scheduled for {selectedDate}.
                </p>
                <div className="pt-3 border-t border-[#E7E2D8] space-y-2.5">
                  <p className="text-xs font-semibold text-[#1C1917]">
                    Next Scheduled Campus Events
                  </p>
                  {events.slice(0, 4).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        const [y, m] = ev.eventDate.split('-').map(Number);
                        setCurrentMonth(new Date(y, m - 1, 1));
                        setSelectedDate(ev.eventDate);
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-[#FBF9F5] border border-[#E7E2D8] hover:border-[#1E3A8A] transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-mono text-[#1E3A8A] tabular-nums">
                        {ev.eventDate} · {ev.startTime}
                      </p>
                      <p className="text-sm font-medium text-[#1C1917] truncate">
                        {ev.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-lg bg-[#FBF9F5] border border-[#E7E2D8] space-y-2"
                  >
                    <p className="text-xs font-medium text-[#1E3A8A]">
                      {ev.category} ·{' '}
                      <span className="font-mono tabular-nums">
                        {ev.startTime}–{ev.endTime}
                      </span>
                    </p>
                    <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-[#57534E]">{ev.venue}</p>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {ev.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => onRegisterEvent(ev)}
                      className="w-full mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
                    >
                      Register for Event
                    </button>
                  </div>
                ))}

                {selectedNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="p-4 rounded-lg bg-[#FBF9F5] border border-[#E7E2D8] space-y-2"
                  >
                    <p className="text-xs font-semibold text-[#9A3412]">
                      Notice · {notice.priority}
                    </p>
                    <h3 className="text-sm font-semibold text-[#1C1917]">
                      {notice.title}
                    </h3>
                    <p className="text-xs text-[#57534E]">{notice.issuedBy}</p>
                    <button
                      type="button"
                      onClick={() => setActiveNotice(notice)}
                      className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      Read Circular
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className="space-y-6 pt-8 border-t border-[#E7E2D8]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
              Official Circulars
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Event Notices &amp; Campus Bulletins
            </h2>
            <p className="text-sm text-[#57534E] mt-1 max-w-[60ch]">
              Administrative circulars, safety briefings for upcoming events,
              and club charter announcements.
            </p>
          </div>
          <p className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap">
            {filteredNotices.length} bulletins archived
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg overflow-x-auto">
            {PRIORITIES.map((prio) => (
              <button
                key={prio}
                type="button"
                onClick={() => setSelectedPriority(prio)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedPriority === prio
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {prio}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference or keyword..."
              aria-label="Search notices"
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
          {filteredNotices.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-editorial text-lg font-semibold text-[#1C1917]">
                No matching notices
              </p>
              <p className="text-sm text-[#57534E] mt-1">
                Clear your search filter to view all archived bulletins.
              </p>
            </div>
          ) : (
            filteredNotices.map((notice) => (
              <article
                key={notice.id}
                className="p-6 flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-2 max-w-[70ch]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                    <span
                      className={`font-semibold ${
                        notice.priority === 'Urgent'
                          ? 'text-[#9A3412]'
                          : notice.priority === 'Important'
                            ? 'text-[#1E3A8A]'
                            : 'text-[#57534E]'
                      }`}
                    >
                      {notice.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{notice.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {notice.referenceCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {notice.publishedDate}
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                    {notice.title}
                  </h3>
                  <p className="text-sm text-[#44403C] leading-relaxed">
                    {notice.content}
                  </p>
                  <p className="text-xs text-[#57534E]">
                    Issued by {notice.issuedBy}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveNotice(notice)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Read Circular</span>
                  </button>
                  {canManage && (
                    confirmDeleteNoticeId === notice.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDeleteNotice(notice.id)}
                          className="px-3 py-2 text-xs font-semibold text-white bg-[#991B1B] rounded-lg cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteNoticeId(null)}
                          className="px-3 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotice(notice);
                            setNoticeModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteNoticeId(notice.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-lg hover:bg-[#FEE2E2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </>
                    )
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {activeNotice && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-modal-title"
        >
          <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-xl w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E7E2D8] pb-4">
              <div>
                <p className="text-xs font-mono text-[#57534E] tabular-nums">
                  {activeNotice.referenceCode} · {activeNotice.publishedDate}
                </p>
                <h2
                  id="notice-modal-title"
                  className="font-editorial text-2xl font-semibold text-[#1C1917] mt-1"
                >
                  {activeNotice.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                aria-label="Close circular"
                className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#44403C] leading-relaxed">
              <p>
                <strong className="text-[#1C1917]">Priority:</strong>{' '}
                {activeNotice.priority} ({activeNotice.category})
              </p>
              <p>
                <strong className="text-[#1C1917]">Issuing Office:</strong>{' '}
                {activeNotice.issuedBy}
              </p>
              <p className="pt-2">{activeNotice.content}</p>
              {activeNotice.attachmentLabel && (
                <p className="pt-2 text-xs font-mono text-[#1E3A8A]">
                  Referenced Document: {activeNotice.attachmentLabel}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#E7E2D8]">
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
              >
                Close Circular
              </button>
            </div>
          </div>
        </div>
      )}

      {noticeModalOpen && (
        <NoticeEditorModal
          existing={editingNotice}
          getToken={getToken}
          onClose={() => setNoticeModalOpen(false)}
          onSaved={() => onDataChanged()}
        />
      )}

      {eventModalOpen && (
        <EventEditorModal
          existing={null}
          clubs={clubs}
          facultyCoordinators={facultyCoordinators}
          galleryItems={galleryItems}
          getToken={getToken}
          onClose={() => setEventModalOpen(false)}
          onSaved={() => onDataChanged()}
        />
      )}
    </div>
  );
}
