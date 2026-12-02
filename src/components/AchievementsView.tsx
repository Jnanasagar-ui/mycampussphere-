import { useMemo, useState } from 'react';
import type { AchievementItem } from '../types/campus';

interface AchievementsViewProps {
  achievements: AchievementItem[];
}

export function AchievementsView({ achievements }: AchievementsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(achievements.map((a) => a.category)));
    return ['All', ...unique];
  }, [achievements]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return achievements;
    return achievements.filter((a) => a.category === selectedCategory);
  }, [achievements, selectedCategory]);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            Honors Roll
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Student &amp; Club Achievements
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
            Celebrating national engineering awards, research fellowships,
            inter-collegiate arts medals, and civic leadership citations.
          </p>
        </div>
        <p className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap">
          {filtered.length} honors recorded
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg w-fit overflow-x-auto max-w-full">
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

      {filtered.length === 0 ? (
        <div className="p-10 bg-white border border-[#E7E2D8] rounded-xl text-center text-sm text-[#57534E]">
          No student or club achievements recorded yet. Admins can add honors in
          the Admin dashboard.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#E7E2D8] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#57534E] mb-2.5">
                  <span className="font-semibold text-[#9A3412]">
                    {item.awardLevel} · {item.category}
                  </span>
                  <span className="font-mono tabular-nums">
                    {item.achievedDate}
                  </span>
                </div>
                <h2 className="font-editorial text-xl font-semibold text-[#1C1917] leading-snug mb-3">
                  {item.title}
                </h2>
                <p className="text-sm text-[#44403C] leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <dl className="pt-4 border-t border-[#E7E2D8] space-y-1 text-xs">
                <div>
                  <dt className="sr-only">Recipient</dt>
                  <dd className="font-semibold text-[#1C1917]">
                    {item.recipientName}
                  </dd>
                </div>
                <div className="text-[#57534E]">
                  <dd>
                    {item.recipientRole} · {item.department}
                  </dd>
                </div>
                {item.clubName && (
                  <div className="text-[#1E3A8A] font-medium">
                    <dd>{item.clubName}</dd>
                  </div>
                )}
              </dl>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
