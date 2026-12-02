import { Mail, Phone, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Club, FacultyCoordinator } from '../types/campus';

interface FacultyViewProps {
  facultyCoordinators: FacultyCoordinator[];
  clubs: Club[];
  onContactFaculty: (faculty: FacultyCoordinator) => void;
}

export function FacultyView({
  facultyCoordinators,
  clubs,
  onContactFaculty,
}: FacultyViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');

  const departments = useMemo(() => {
    const unique = Array.from(
      new Set(facultyCoordinators.map((f) => f.department))
    );
    return ['All', ...unique];
  }, [facultyCoordinators]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return facultyCoordinators.filter((fac) => {
      const matchesDept =
        selectedDepartment === 'All' || fac.department === selectedDepartment;
      const matchesQuery =
        !q ||
        fac.name.toLowerCase().includes(q) ||
        fac.department.toLowerCase().includes(q) ||
        fac.specialization.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });
  }, [facultyCoordinators, searchQuery, selectedDepartment]);

  const getMentoredClubs = (facultyId: number) =>
    clubs.filter((c) => c.facultyCoordinatorId === facultyId);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            Academic Mentorship
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Faculty Coordinators
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
            Connect with department faculty advisors overseeing student club
            charters, laboratory access, and collegiate symposiums.
          </p>
        </div>
        <p className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap">
          {filtered.length} faculty advisors
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto">
          <label htmlFor="faculty-dept-filter" className="sr-only">
            Filter by Department
          </label>
          <select
            id="faculty-dept-filter"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'All' ? 'All Departments' : dept}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search faculty or specialty..."
            aria-label="Search faculty coordinators"
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 bg-white border border-[#E7E2D8] rounded-xl text-center text-sm text-[#57534E]">
          No faculty coordinators listed yet. Admins can add department faculty
          coordinators in the Admin dashboard.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((fac) => {
            const mentored = getMentoredClubs(fac.id);
            return (
              <article
                key={fac.id}
                className="bg-white border border-[#E7E2D8] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-[#1E3A8A] text-white font-editorial font-semibold text-lg flex items-center justify-center shrink-0">
                      {fac.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#9A3412]">
                        {fac.department}
                      </p>
                      <h2 className="font-editorial text-xl font-semibold text-[#1C1917] leading-snug">
                        {fac.name}
                      </h2>
                      <p className="text-xs text-[#57534E] mt-0.5">{fac.title}</p>
                    </div>
                  </div>

                  <p className="text-sm text-[#44403C] leading-relaxed">
                    {fac.bio}
                  </p>

                  <dl className="space-y-2 pt-3 border-t border-[#E7E2D8] text-xs">
                    <div>
                      <dt className="text-[#78716C]">Office &amp; Hours</dt>
                      <dd className="font-medium text-[#1C1917] mt-0.5">
                        {fac.officeLocation} · {fac.officeHours}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#78716C]">Specialization</dt>
                      <dd className="font-medium text-[#1C1917] mt-0.5">
                        {fac.specialization}
                      </dd>
                    </div>
                    {mentored.length > 0 && (
                      <div>
                        <dt className="text-[#78716C]">Mentored Clubs</dt>
                        <dd className="font-medium text-[#1E3A8A] mt-0.5">
                          {mentored.map((c) => c.name).join(', ')}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="pt-4 border-t border-[#E7E2D8] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-1 text-[#57534E]">
                    <a
                      href={`mailto:${fac.email}`}
                      className="flex items-center gap-1.5 hover:text-[#1E3A8A]"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{fac.email}</span>
                    </a>
                    <p className="flex items-center gap-1.5 font-mono tabular-nums">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{fac.phone}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onContactFaculty(fac)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] whitespace-nowrap cursor-pointer"
                  >
                    Send Inquiry
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
