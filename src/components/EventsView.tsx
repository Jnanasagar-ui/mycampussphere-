import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type {
  CampusEvent,
  Club,
  FacultyCoordinator,
  GalleryItem,
} from '../types/campus';
import { EventEditorModal } from './AdminEntityModals';
import { ResilientImage } from './ResilientImage';

interface EventsViewProps {
  events: CampusEvent[];
  clubs: Club[];
  facultyCoordinators: FacultyCoordinator[];
  galleryItems: GalleryItem[];
  onRegisterEvent: (event: CampusEvent) => void;
  onEventsChanged: () => void;
}

export function EventsView({
  events,
  clubs,
  facultyCoordinators,
  galleryItems,
  onRegisterEvent,
  onEventsChanged,
}: EventsViewProps) {
  const { userRole, getToken } = useAuth();
  const canManageEvents = userRole === 'admin' || userRole === 'faculty';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => e.category)));
    return ['All', ...unique];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((event) => {
      const matchesCategory =
        selectedCategory === 'All' || event.category === selectedCategory;
      const matchesQuery =
        !q ||
        event.title.toLowerCase().includes(q) ||
        event.venue.toLowerCase().includes(q) ||
        event.summary.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [events, searchQuery, selectedCategory]);

  const getClubName = (clubId: number | null) =>
    clubs.find((c) => c.id === clubId)?.name || 'Student Affairs';

  const getFaculty = (facultyId: number | null) =>
    facultyCoordinators.find((f) => f.id === facultyId) || null;

  const handleDeleteEvent = async (eventId: number) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(`/api/admin/events/${eventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmDeleteId(null);
      onEventsChanged();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            Campus Schedule
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Events &amp; Symposiums
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
            Browse upcoming campus workshops, cultural evenings, and technical
            symposiums with live seat capacity synced from PostgreSQL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap">
            {filteredEvents.length} of {events.length} events shown
          </p>
          {canManageEvents && (
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Event</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events or venues..."
            aria-label="Search events or venues"
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="p-10 bg-white border border-[#E7E2D8] rounded-xl text-center">
          <p className="font-editorial text-lg font-semibold text-[#1C1917] mb-1">
            No matching events found
          </p>
          <p className="text-sm text-[#57534E] mb-4">
            Try clearing your search filter or choosing another event category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="px-4 py-2 text-xs font-semibold text-[#1E3A8A] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => {
            const pct = Math.min(
              100,
              Math.round((event.registeredCount / Math.max(1, event.capacity)) * 100)
            );
            const seatsRemaining = Math.max(
              0,
              event.capacity - event.registeredCount
            );
            return (
              <article
                key={event.id}
                className="flex flex-col bg-white border border-[#E7E2D8] rounded-xl overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#EBE6DF] overflow-hidden">
                  <ResilientImage
                    src={event.imageUrl}
                    alt={event.title}
                    title={event.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#57534E] mb-2">
                      <span className="font-medium text-[#9A3412]">
                        {event.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {event.eventDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {event.startTime}–{event.endTime}
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1917] leading-snug mb-1.5">
                      {event.title}
                    </h2>
                    <p className="text-xs font-medium text-[#57534E] mb-2.5">
                      {event.venue} · Hosted by {getClubName(event.clubId)}
                    </p>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {event.summary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-[#E7E2D8]">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#57534E] mb-1 font-mono tabular-nums">
                        <span>
                          {event.registeredCount} / {event.capacity} registered
                        </span>
                        <span>{seatsRemaining} open</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#F2EFE9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1E3A8A] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(event)}
                        className="flex-1 px-3 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onRegisterEvent(event)}
                        className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Register
                      </button>
                    </div>

                    {canManageEvents && (
                      <div className="pt-2.5 border-t border-[#E7E2D8] flex items-center justify-end gap-2">
                        {confirmDeleteId === event.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleDeleteEvent(event.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEvent(event);
                                setEditorOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
        >
          <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="aspect-[16/9] bg-[#EBE6DF] relative">
              <ResilientImage
                src={selectedEvent.imageUrl}
                alt={selectedEvent.title}
                title={selectedEvent.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="absolute top-3 right-3 w-10 h-10 rounded-lg bg-white/95 text-[#1C1917] flex items-center justify-center border border-[#E7E2D8] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs text-[#9A3412] font-medium mb-1">
                  {selectedEvent.category} ·{' '}
                  <span className="font-mono tabular-nums">
                    {selectedEvent.eventDate} ({selectedEvent.startTime}–
                    {selectedEvent.endTime})
                  </span>
                </p>
                <h2
                  id="event-modal-title"
                  className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]"
                >
                  {selectedEvent.title}
                </h2>
              </div>

              <p className="text-sm sm:text-base text-[#44403C] leading-relaxed">
                {selectedEvent.description}
              </p>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-[#E7E2D8] py-4 text-sm">
                <div>
                  <dt className="text-xs text-[#57534E]">Venue</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {selectedEvent.venue}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#57534E]">Organizing Club</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {getClubName(selectedEvent.clubId)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#57534E]">Faculty Advisor</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {getFaculty(selectedEvent.facultyCoordinatorId)?.name ||
                      'Student Affairs Office'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#57534E]">Capacity</dt>
                  <dd className="font-mono font-medium text-[#1C1917] tabular-nums mt-0.5">
                    {selectedEvent.registeredCount} / {selectedEvent.capacity}{' '}
                    seats filled
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ev = selectedEvent;
                    setSelectedEvent(null);
                    onRegisterEvent(ev);
                  }}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
                >
                  Register for This Event
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editorOpen && (
        <EventEditorModal
          existing={editingEvent}
          clubs={clubs}
          facultyCoordinators={facultyCoordinators}
          galleryItems={galleryItems}
          getToken={getToken}
          onClose={() => setEditorOpen(false)}
          onSaved={() => onEventsChanged()}
        />
      )}
    </div>
  );
}
