import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Club, FacultyCoordinator } from '../types/campus';
import { ResilientImage } from './ResilientImage';

interface ClubsViewProps {
  clubs: Club[];
  facultyCoordinators: FacultyCoordinator[];
  onRegisterClub: (club: Club) => void;
}

export function ClubsView({
  clubs,
  facultyCoordinators,
  onRegisterClub,
}: ClubsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(clubs.map((c) => c.category)));
    return ['All', ...unique];
  }, [clubs]);

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clubs.filter((club) => {
      const matchesCategory =
        selectedCategory === 'All' || club.category === selectedCategory;
      const matchesQuery =
        !q ||
        club.name.toLowerCase().includes(q) ||
        club.tagline.toLowerCase().includes(q) ||
        club.location.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [clubs, searchQuery, selectedCategory]);

  const getAdvisor = (facultyId: number | null) =>
    facultyCoordinators.find((f) => f.id === facultyId) || null;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            Student Societies
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Campus Clubs &amp; Collectives
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
            Discover chartered technical guilds, arts ensembles, design studios,
            and literary societies guided by dedicated faculty coordinators.
          </p>
        </div>
        <p className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap">
          {filteredClubs.length} of {clubs.length} clubs shown
        </p>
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
            placeholder="Search clubs or studios..."
            aria-label="Search clubs or studios"
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
      </div>

      {filteredClubs.length === 0 ? (
        <div className="p-10 bg-white border border-[#E7E2D8] rounded-xl text-center">
          <p className="font-editorial text-lg font-semibold text-[#1C1917] mb-1">
            No clubs match your filter
          </p>
          <p className="text-sm text-[#57534E] mb-4">
            Try resetting your search terms or selecting All categories.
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
          {filteredClubs.map((club) => {
            const advisor = getAdvisor(club.facultyCoordinatorId);
            return (
              <article
                key={club.id}
                className="flex flex-col bg-white border border-[#E7E2D8] rounded-xl overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#EBE6DF] overflow-hidden">
                  <ResilientImage
                    src={club.imageUrl}
                    alt={club.name}
                    title={club.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#57534E] mb-2">
                      <span className="font-medium text-[#1E3A8A]">
                        {club.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Est. {club.foundedYear}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {club.memberCount} members
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1917] leading-snug mb-2">
                      {club.name}
                    </h2>
                    <p className="text-sm text-[#57534E] leading-relaxed mb-3">
                      {club.tagline}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      Meets {club.meetingSchedule} · {club.location}
                    </p>
                    {advisor && (
                      <p className="text-xs text-[#57534E] mt-1">
                        Coordinator: {advisor.name}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#E7E2D8] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedClub(club)}
                      className="flex-1 px-3 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Club Dossier
                    </button>
                    <button
                      type="button"
                      onClick={() => onRegisterClub(club)}
                      className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Join Club
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedClub && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="club-modal-title"
        >
          <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="aspect-[16/9] bg-[#EBE6DF] relative">
              <ResilientImage
                src={selectedClub.imageUrl}
                alt={selectedClub.name}
                title={selectedClub.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedClub(null)}
                aria-label="Close club dossier"
                className="absolute top-3 right-3 w-10 h-10 rounded-lg bg-white/95 text-[#1C1917] flex items-center justify-center border border-[#E7E2D8] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs text-[#1E3A8A] font-medium mb-1">
                  {selectedClub.category} ·{' '}
                  <span className="font-mono tabular-nums">
                    Founded {selectedClub.foundedYear} · {selectedClub.memberCount}{' '}
                    Active Members
                  </span>
                </p>
                <h2
                  id="club-modal-title"
                  className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]"
                >
                  {selectedClub.name}
                </h2>
              </div>

              <p className="text-sm sm:text-base text-[#44403C] leading-relaxed">
                {selectedClub.description}
              </p>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-[#E7E2D8] py-4 text-sm">
                <div>
                  <dt className="text-xs text-[#57534E]">Meeting Schedule</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {selectedClub.meetingSchedule}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#57534E]">Primary Studio / Room</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {selectedClub.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#57534E]">Student President</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {selectedClub.presidentName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#57534E]">Faculty Coordinator</dt>
                  <dd className="font-medium text-[#1C1917] mt-0.5">
                    {getAdvisor(selectedClub.facultyCoordinatorId)?.name ||
                      'Student Affairs Advisory'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedClub(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedClub;
                    setSelectedClub(null);
                    onRegisterClub(target);
                  }}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
                >
                  Apply for Membership
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
