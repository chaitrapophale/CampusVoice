import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Lock, Users } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export const SubcommunitiesPage: React.FC = () => {
  const { user, subcommunities, joinSubcommunity } = useApp();
  const [tab, setTab] = useState<'all' | 'branch_year' | 'interest'>('all');

  const collegeSubs = useMemo(() => {
    const list = subcommunities.filter((s) => s.collegeId === user?.collegeId);
    if (tab === 'branch_year') return list.filter((s) => s.type === 'branch_year');
    if (tab === 'interest') return list.filter((s) => s.type !== 'branch_year');
    return list;
  }, [subcommunities, user?.collegeId, tab]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#6D28D9]" />
            Subcommunities
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organized automatically by branch & academic year, plus campus-wide study & project
            groups.
          </p>
        </div>

        <div className="flex rounded-xl bg-[#F3EFFE] dark:bg-[#241B3E] p-1 self-start">
          {[
            { id: 'all', label: 'All Groups' },
            { id: 'branch_year', label: 'Branch & Year' },
            { id: 'interest', label: 'Study & Notes' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {collegeSubs.map((sub) => {
          const isMember = user ? sub.memberIds.includes(user.uid) : false;
          const isAuthorizedForPrivate =
            !sub.isPrivate ||
            isMember ||
            (sub.branch === user?.branch && sub.academicYear === user?.academicYear) ||
            sub.type === 'project_collab';

          return (
            <div
              key={sub.id}
              className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                    {sub.type === 'branch_year' ? `${sub.branch} Cohort` : 'Campus Group'}
                  </span>
                  {sub.isPrivate && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                      <Lock className="w-3 h-3" /> Private
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white">{sub.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{sub.description}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E8E4F3] dark:border-[#2B2442]">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> {sub.memberCount} members
                </span>

                {isMember ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" /> Joined
                  </span>
                ) : isAuthorizedForPrivate ? (
                  <button
                    onClick={() => joinSubcommunity(sub.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition"
                  >
                    Join Group
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Restricted to {sub.branch}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
