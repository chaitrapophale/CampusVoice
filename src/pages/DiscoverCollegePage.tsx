import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  Link2,
  MapPin,
  Plus,
  Search,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DEFAULT_BRANCHES, DEFAULT_YEARS } from '@/data/demoData';

export const DiscoverCollegePage: React.FC = () => {
  const {
    user,
    colleges,
    invitations,
    joinCollege,
    createCollegeCommunity,
    findDuplicateCollege,
    getOrCreateCollegeInvite,
  } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [inviteModalCollegeId, setInviteModalCollegeId] = useState<string | null>(null);

  // College creation form
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [location, setLocation] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [branchesInput, setBranchesInput] = useState(DEFAULT_BRANCHES.join(', '));
  const [yearsInput, setYearsInput] = useState(DEFAULT_YEARS.join(', '));
  const [createError, setCreateError] = useState('');

  const filteredColleges = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return colleges;
    return colleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
    );
  }, [colleges, query]);

  const liveDuplicate = useMemo(() => {
    if (!name.trim() || !location.trim()) return undefined;
    return findDuplicateCollege(name, location);
  }, [name, location, findDuplicateCollege]);

  const handleJoin = (collegeId: string) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    joinCollege(collegeId);
    navigate('/community');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!name.trim() || !city.trim() || !location.trim()) {
      setCreateError('Official college name, city, and location are required.');
      return;
    }
    const branches = branchesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const academicYears = yearsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = createCollegeCommunity({
      name,
      city,
      location,
      logoUrl,
      branches: branches.length ? branches : DEFAULT_BRANCHES,
      academicYears: academicYears.length ? academicYears : DEFAULT_YEARS,
    });

    if (!res.ok) {
      setCreateError(res.error || 'Could not create college.');
      return;
    }

    setShowCreateModal(false);
    setName('');
    setCity('');
    setLocation('');
    setLogoUrl('');
    if (res.college) {
      setInviteModalCollegeId(res.college.id);
    }
  };

  const activeInvite = inviteModalCollegeId ? getOrCreateCollegeInvite(inviteModalCollegeId) : null;
  const inviteUrl = activeInvite
    ? `${window.location.origin}/join/${activeInvite.code}`
    : '';
  const displayInviteLink = activeInvite
    ? `campusvoice.app/join/${activeInvite.code}`
    : '';

  const copyInvite = (url: string, code: string) => {
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const shareWhatsApp = (collegeName: string, url: string) => {
    const text = encodeURIComponent(
      `Join our official ${collegeName} community on CampusVoice for notes, deadlines & AI answers: ${url}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const shareDevice = async (collegeName: string, url: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${collegeName} on CampusVoice`,
          text: `Connect with ${collegeName} students, notes, and AI assistant.`,
          url,
        });
      } catch {
        // user cancelled share
      }
    } else {
      copyInvite(url, activeInvite?.code || '');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header & Search */}
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Find Your College
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Search by college name or city to join your campus ecosystem — or create one if it
              doesn’t exist yet.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold shrink-0 transition"
          >
            <Plus className="w-4 h-4" />
            Create Community
          </button>
        </div>

        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your college..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          />
        </div>
      </div>

      {/* Results Grid */}
      {filteredColleges.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredColleges.map((college) => {
            const isMember = user?.collegeId === college.id;
            const invite = invitations.find((i) => i.collegeId === college.id);

            return (
              <div
                key={college.id}
                className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col justify-between gap-5 hover:shadow-md transition"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={college.logoUrl}
                      alt={college.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-[#E8E4F3] dark:border-[#2B2442] shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white leading-snug">
                        {college.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{college.location}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-[#FAF8FF] dark:bg-[#1C172B] px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442]">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Users className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
                      {college.memberCount.toLocaleString()} members
                    </span>
                    {invite && (
                      <span className="text-[11px] text-slate-400">
                        {invite.joinedCount} via invite
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Available Branches
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {college.branches.map((b) => (
                        <span
                          key={b}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => handleJoin(college.id)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isMember
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-[#6D28D9] hover:bg-[#5B21B6] text-white'
                    }`}
                  >
                    {isMember ? 'Joined · Open Community' : 'Join Community'}
                  </button>
                  <button
                    onClick={() => setInviteModalCollegeId(college.id)}
                    className="p-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-600 dark:text-slate-300 hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E]"
                    title="Permanent Invitation Link"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] mx-auto flex items-center justify-center">
            <Building2 className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Can't find your college? Create a community.
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            No institution matched “{query}”. Start your college’s official CampusVoice community
            and get a permanent invitation link to share with your classmates.
          </p>
          <button
            onClick={() => {
              setName(query);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create College Community
          </button>
        </div>
      )}

      {/* Create College Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Create College Community</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Official College Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Delhi Technological University"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">City *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., New Delhi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Location *</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., New Delhi, Delhi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                  />
                </div>
              </div>

              {liveDuplicate && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Duplicate institution detected</p>
                    <p className="mt-0.5">
                      “{liveDuplicate.name}” already exists in {liveDuplicate.location}. Please join
                      the existing community instead.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  College Logo URL (optional)
                </label>
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Branches (comma-separated)
                </label>
                <input
                  type="text"
                  value={branchesInput}
                  onChange={(e) => setBranchesInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Academic Years (comma-separated)
                </label>
                <input
                  type="text"
                  value={yearsInput}
                  onChange={(e) => setYearsInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>

              {createError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {createError}
                </div>
              )}

              <button
                type="submit"
                disabled={Boolean(liveDuplicate)}
                className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-50 text-white font-semibold text-sm transition"
              >
                Create College Community
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Permanent Invitation Link Modal */}
      {activeInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Permanent College Invitation</h3>
              <button
                onClick={() => setInviteModalCollegeId(null)}
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every college has exactly one permanent, reusable invitation link. Share it with{' '}
              <strong>{activeInvite.collegeName}</strong> students.
            </p>

            <div className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-[#6D28D9] dark:text-[#C4B5FD] truncate">
                {displayInviteLink}
              </span>
              <button
                onClick={() => copyInvite(inviteUrl, activeInvite.code)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold shrink-0"
              >
                {copiedCode === activeInvite.code ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => shareWhatsApp(activeInvite.collegeName, inviteUrl)}
                className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              >
                Share on WhatsApp
              </button>
              <button
                onClick={() => shareDevice(activeInvite.collegeName, inviteUrl)}
                className="py-2.5 px-3 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                Device Share
              </button>
            </div>

            <div className="pt-2 border-t border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between text-xs text-slate-500">
              <span>Total members joined via link</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {activeInvite.joinedCount} students
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
