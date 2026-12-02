import type { CampusOverviewResponse, ModuleKey } from '../types/campus';
import { ResilientImage } from './ResilientImage';

interface AboutViewProps {
  data: CampusOverviewResponse;
  onNavigate: (module: ModuleKey) => void;
}

export function AboutView({ data, onNavigate }: AboutViewProps) {
  return (
    <div className="space-y-12">
      <div className="border-b border-[#E7E2D8] pb-6">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
          Institutional Overview
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
          About CampusSphere
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[65ch]">
          The unified collegiate commons connecting students, chartered clubs,
          academic events, and faculty mentorship across campus.
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-5 text-[#44403C] text-base leading-relaxed max-w-[68ch]">
          <p className="first-letter:text-5xl first-letter:font-editorial first-letter:font-semibold first-letter:text-[#1C1917] first-letter:float-left first-letter:mr-3 first-letter:mt-1">
            CampusSphere serves as the university&apos;s central directory for
            co-curricular life. Rather than scattering event flyers across
            disparate messaging channels, every chartered club, workshop
            schedule, official notice, and student honor is maintained in one
            structured repository.
          </p>
          <p>
            Every student society listed on CampusSphere operates under a
            recognized student president and an assigned faculty coordinator
            from an academic department. Together, they oversee semester lab
            access, safety briefings, inter-collegiate travel grants, and
            open-house showcases.
          </p>
          <p>
            Whether you are an incoming freshman looking for a technical
            collective, a researcher preparing for a symposium demonstration, or
            an arts ensemble planning an evening amphitheater recital,
            CampusSphere gives you transparent seat availability, verified
            faculty office hours, and instant online registration.
          </p>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {(() => {
            const aboutPhoto = data.galleryItems[1] || data.galleryItems[0] || null;
            return (
              <>
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E7E2D8] bg-[#EBE6DF]">
                  <ResilientImage
                    src={aboutPhoto?.imageUrl || ''}
                    alt={aboutPhoto?.title || 'College academic commons'}
                    title={
                      aboutPhoto?.title ||
                      'Upload your college photo in Gallery or Admin'
                    }
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs text-[#57534E] italic">
                  {aboutPhoto
                    ? `${aboutPhoto.title} — ${aboutPhoto.location}`
                    : 'Upload your college campus photography via Gallery or Admin.'}
                </p>
              </>
            );
          })()}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-y border-[#E7E2D8] py-8">
        <div>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {data.clubs.length} Chartered Clubs
          </p>
          <p className="text-sm text-[#57534E] mt-1">
            Spanning robotics, open-source software, acoustic music,
            architecture, parliamentary debate, and sustainability.
          </p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {data.facultyCoordinators.length} Faculty Advisors
          </p>
          <p className="text-sm text-[#57534E] mt-1">
            Published weekly office hours and direct academic sponsorship for
            student-led initiatives.
          </p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            12 Integrated Modules
          </p>
          <p className="text-sm text-[#57534E] mt-1">
            Built for desktop and mobile devices so students can register,
            check notices, and plan their semester anywhere.
          </p>
        </div>
      </section>

      <section className="bg-white border border-[#E7E2D8] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
            Ready to participate this semester?
          </h2>
          <p className="text-sm text-[#57534E] mt-1">
            Reserve a seat at an upcoming event or apply to join a student
            organization.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
          >
            Go to Registration
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="px-5 py-2.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
          >
            Contact Student Affairs
          </button>
        </div>
      </section>
    </div>
  );
}
