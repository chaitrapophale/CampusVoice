import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, MapPin, Users } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/context/AppContext';

export const JoinInvitePage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const { invitations, colleges, user, joinCollege } = useApp();
  const navigate = useNavigate();

  const invite = invitations.find((i) => i.code === code);
  const college = invite
    ? colleges.find((c) => c.id === invite.collegeId)
    : colleges.find((c) => c.inviteCode === code);

  if (!college) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-8 text-center space-y-4">
          <Building2 className="w-10 h-10 text-[#6D28D9] mx-auto" />
          <h1 className="text-xl font-bold">Invitation Link Not Found</h1>
          <p className="text-sm text-slate-500">
            This invite code ({code}) does not match any active college community.
          </p>
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold"
          >
            Search Colleges
          </Link>
        </div>
      </div>
    );
  }

  const handleJoin = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    joinCollege(college.id, code);
    navigate('/community');
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] flex flex-col items-center justify-center p-4">
      <div className="mb-6">
        <BrandLogo size="md" showTagline />
      </div>

      <div className="max-w-md w-full bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-xl p-7 text-center space-y-5">
        <img
          src={college.logoUrl}
          alt={college.name}
          className="w-16 h-16 rounded-2xl mx-auto border border-[#E8E4F3] dark:border-[#2B2442]"
        />
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
            Official College Invitation
          </span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-3">
            {college.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1 mt-1">
            <MapPin className="w-3.5 h-3.5" />
            {college.location}
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-300 bg-[#FAF8FF] dark:bg-[#1C172B] py-3 px-4 rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442]">
          <span className="flex items-center gap-1.5 font-semibold">
            <Users className="w-4 h-4 text-[#6D28D9]" />
            {college.memberCount.toLocaleString()} members
          </span>
          <span className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            {college.branches.length} branches
          </span>
        </div>

        <button
          onClick={handleJoin}
          className="w-full py-3.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-violet-600/20 transition"
        >
          <span>{user ? 'Join College Community' : 'Sign In / Sign Up to Join'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
