import { ArrowRight, CalendarDays, ChevronRight } from 'lucide-react';
import type {
  AchievementItem,
  CampusEvent,
  CampusOverviewResponse,
  Club,
  ModuleKey,
} from '../types/campus';
import { ResilientImage } from './ResilientImage';

interface HomeViewProps {
  data: CampusOverviewResponse;
  onNavigate: (module: ModuleKey) => void;
  onRegisterEvent: (event: CampusEvent) => void;
  onRegisterClub: (club: Club) => void;
}

export function HomeView({
  data,
  onNavigate,
  onRegisterEvent,
  onRegisterClub,
}: HomeViewProps) {
  const featuredEvents = [...data.events]
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .slice(0, 3);
  const spotlightClubs = data.clubs.slice(0, 4);
  const recentNotices = data.notices.slice(0, 4);
  const recentAchievements: AchievementItem[] = data.achievements.slice(0, 3);
  const heroGalleryItem =
    data.galleryItems.find((g) => g.aspectHint === 'wide') ||
    data.galleryItems[0] ||
    null;
  const heroImage = heroGalleryItem?.imageUrl || '';

  const quickDirectory: {
    module: ModuleKey;
    title: string;
    detail: string;
  }[] = [
    {
      module: 'calendar',
      title: 'Calendar & Notices',
      detail: 'Monthly schedule of workshops, recitals, and official event notices.',
    },
    {
      module: 'faculty',
      title: 'Faculty Coordinators',
      detail: 'Department mentors, verified office hours, and club advisories.',
    },
    {
      module: 'gallery',
      title: 'Campus Photo Archive',
      detail: 'Documented highlights from hackathons, studios, and quad life.',
    },
    {
      module: 'feedback',
      title: 'Student Feedback',
      detail: 'Share portal ratings and suggestions directly with student affairs.',
    },
    {
      module: 'contact',
      title: 'Contact & Club Inquiries',
      detail: 'Reach coordinators or submit proposals for new student chapters.',
    },
    {
      module: 'about',
      title: 'About CampusSphere',
      detail: 'Charter guidelines, governance structure, and campus directory.',
    },
  ];

  return (
    <div className="space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#57534E] mb-4">
              Autumn Term 2026 · University Student Commons
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold leading-[1.12] tracking-tight text-[#1C1917] text-balance mb-5">
              Where Campus Life, Clubs &amp; Scholarship Meet
            </h1>
            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-[54ch] mb-8">
              Explore active student organizations, reserve seats for upcoming
              symposiums and cultural recitals, review official notices, and
              connect directly with faculty coordinators across every department.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
            >
              <span>Explore Upcoming Events</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('clubs')}
              className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#1C1917] hover:text-[#1E3A8A] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Browse Student Clubs</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col">
          <div className="relative flex-1 min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] rounded-xl overflow-hidden border border-[#E7E2D8] bg-[#EBE6DF]">
            <ResilientImage
              src={heroImage}
              alt={heroGalleryItem?.title || 'College campus commons'}
              title={
                heroGalleryItem?.title ||
                'Upload your college photo in Gallery or Admin'
              }
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
          <p className="mt-2.5 text-xs text-[#57534E] italic">
            {heroGalleryItem
              ? `${heroGalleryItem.title} — ${heroGalleryItem.location}`
              : 'No college campus photo uploaded yet — add one via Gallery or Admin.'}
          </p>
        </div>
      </section>

      <section
        aria-label="Campus snapshot metrics"
        className="grid grid-cols-2 lg:grid-cols-4 border border-[#E7E2D8] rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E7E2D8]"
      >
        <div className="p-6">
          <p className="text-xs font-medium text-[#57534E] mb-1">
            Active Student Clubs
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
            {data.clubs.length}
          </p>
        </div>
        <div className="p-6 border-l border-[#E7E2D8] lg:border-l-0">
          <p className="text-xs font-medium text-[#57534E] mb-1">
            Scheduled Events
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
            {data.events.length}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#57534E] mb-1">
            Faculty Coordinators
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
            {data.facultyCoordinators.length}
          </p>
        </div>
        <div className="p-6 border-l border-[#E7E2D8] lg:border-l-0">
          <p className="text-xs font-medium text-[#57534E] mb-1">
            Notices &amp; Honors
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
            {data.notices.length + data.achievements.length}
          </p>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E2D8] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
              Featured Schedule
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] text-balance">
              Upcoming Events &amp; Symposiums
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all {data.events.length} events
          </button>
        </div>

        {featuredEvents.length === 0 ? (
          <div className="p-8 bg-white border border-[#E7E2D8] rounded-xl text-center text-sm text-[#57534E]">
            No events published yet. Admins can add upcoming college events in
            the Admin dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredEvents.map((event) => {
              const seatsLeft = Math.max(0, event.capacity - event.registeredCount);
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
                          {event.startTime}
                        </span>
                      </div>
                      <h3 className="font-editorial text-xl font-semibold text-[#1C1917] leading-snug mb-2">
                        {event.title}
                      </h3>
                      <p className="text-sm text-[#57534E] leading-relaxed">
                        {event.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#E7E2D8] flex items-center justify-between gap-3">
                      <span className="text-xs font-mono text-[#57534E] tabular-nums">
                        {seatsLeft} seats open
                      </span>
                      <button
                        type="button"
                        onClick={() => onRegisterEvent(event)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Register
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-end justify-between gap-4 border-b border-[#E7E2D8] pb-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
                Student Organizations
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                Active Campus Clubs
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('clubs')}
              className="text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              All clubs
            </button>
          </div>

          <div className="divide-y divide-[#E7E2D8] border border-[#E7E2D8] rounded-xl bg-white">
            {spotlightClubs.length === 0 ? (
              <p className="p-6 text-sm text-[#57534E]">
                No student clubs added yet. Charter clubs from the Admin tab.
              </p>
            ) : (
              spotlightClubs.map((club) => (
                <div
                  key={club.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#57534E] mb-1">
                      <span className="font-medium text-[#1C1917]">
                        {club.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {club.memberCount} members
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{club.meetingSchedule}</span>
                    </div>
                    <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                      {club.name}
                    </h3>
                    <p className="text-sm text-[#57534E] mt-1">{club.tagline}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRegisterClub(club)}
                    className="px-4 py-2 text-xs font-semibold text-[#1E3A8A] bg-[#F2EFE9] border border-[#D6CEBE] rounded-lg hover:bg-[#EBE6DF] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                  >
                    Apply to Join
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-end justify-between gap-4 border-b border-[#E7E2D8] pb-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
                Bulletins
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                Official Notices
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Calendar &amp; notices
            </button>
          </div>

          <div className="divide-y divide-[#E7E2D8] border border-[#E7E2D8] rounded-xl bg-white">
            {recentNotices.length === 0 ? (
              <p className="p-6 text-sm text-[#57534E]">
                No official notices posted yet. Publish bulletins in Admin.
              </p>
            ) : (
              recentNotices.map((notice) => (
                <div key={notice.id} className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span
                      className={`font-semibold ${
                        notice.priority === 'Urgent'
                          ? 'text-[#9A3412]'
                          : notice.priority === 'Important'
                            ? 'text-[#1E3A8A]'
                            : 'text-[#57534E]'
                      }`}
                    >
                      {notice.priority} · {notice.category}
                    </span>
                    <span className="font-mono text-[#57534E] tabular-nums">
                      {notice.publishedDate}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#1C1917] leading-snug mb-1">
                    {notice.title}
                  </h3>
                  <p className="text-xs text-[#57534E]">{notice.issuedBy}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E2D8] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
              Student Honors
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Recent Achievements
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View honors archive
          </button>
        </div>

        {recentAchievements.length === 0 ? (
          <div className="p-8 bg-white border border-[#E7E2D8] rounded-xl text-center text-sm text-[#57534E]">
            No student achievements recorded yet. Add college honors in Admin.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentAchievements.map((item) => (
              <article
                key={item.id}
                className="p-6 bg-white border border-[#E7E2D8] rounded-xl flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#57534E] mb-2">
                    <span className="font-medium text-[#1E3A8A]">
                      {item.awardLevel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917] leading-snug mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#E7E2D8] text-xs text-[#57534E]">
                  <p className="font-semibold text-[#1C1917]">
                    {item.recipientName}
                  </p>
                  <p>{item.department}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E2D8] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
              Portal Index
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Explore All CampusSphere Modules
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarDays className="w-4 h-4" />
            <span>Open Campus Calendar</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickDirectory.map((entry) => (
            <button
              key={entry.module}
              type="button"
              onClick={() => onNavigate(entry.module)}
              className="text-left p-5 bg-white border border-[#E7E2D8] rounded-xl hover:border-[#1E3A8A] transition-colors duration-150 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
            >
              <div>
                <h3 className="font-editorial text-lg font-semibold text-[#1C1917] mb-1">
                  {entry.title}
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  {entry.detail}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A]">
                <span>Open module</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
