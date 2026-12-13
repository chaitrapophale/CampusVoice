import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  Download,
  FileText,
  GraduationCap,
  MessageSquare,
  Mic,
  Search,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MiniCalendar, type CalendarDotEvent } from '@/components/MiniCalendar';

export const DashboardPage: React.FC = () => {
  const {
    user,
    currentCollege,
    notices,
    deadlines,
    reminders,
    resources,
    posts,
    downloadResource,
  } = useApp();
  const navigate = useNavigate();

  const [aiQuery, setAiQuery] = useState('');
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(null);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const collegeNotices = useMemo(
    () => notices.filter((n) => n.collegeId === user?.collegeId).slice(0, 3),
    [notices, user?.collegeId]
  );

  const collegeDeadlines = useMemo(
    () =>
      deadlines
        .filter((d) => d.collegeId === user?.collegeId)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [deadlines, user?.collegeId]
  );

  const collegeResources = useMemo(
    () => resources.filter((r) => r.collegeId === user?.collegeId),
    [resources, user?.collegeId]
  );

  const recommendedResources = useMemo(
    () =>
      collegeResources
        .filter((r) => !user?.branch || r.branch === user.branch)
        .slice(0, 3),
    [collegeResources, user?.branch]
  );

  const recentPosts = useMemo(
    () => posts.filter((p) => p.collegeId === user?.collegeId).slice(0, 3),
    [posts, user?.collegeId]
  );

  const calendarEvents: CalendarDotEvent[] = useMemo(() => {
    const dlEvents = deadlines
      .filter((d) => d.collegeId === user?.collegeId)
      .map((d) => ({ date: d.dueDate, category: d.category }));
    const remEvents = reminders
      .filter((r) => r.userId === user?.uid)
      .map((r) => ({ date: r.dueDate, category: 'reminder' as const }));
    return [...dlEvents, ...remEvents];
  }, [deadlines, reminders, user?.collegeId, user?.uid]);

  const selectedDateDeadlines = useMemo(() => {
    if (!selectedCalDate) return collegeDeadlines;
    return deadlines.filter(
      (d) => d.collegeId === user?.collegeId && d.dueDate === selectedCalDate
    );
  }, [selectedCalDate, collegeDeadlines, deadlines, user?.collegeId]);

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) {
      navigate('/assistant');
      return;
    }
    navigate(`/assistant?q=${encodeURIComponent(aiQuery.trim())}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {greeting}, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {currentCollege?.name || user?.collegeName || 'Select a college'} · {user?.branch} ·{' '}
            {user?.academicYear}
          </p>
        </div>
        <button
          onClick={() => navigate('/discover')}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-white dark:bg-[#151221] border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold text-[#6D28D9] dark:text-[#C4B5FD] hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] transition"
        >
          Switch / Invite College
        </button>
      </div>

      {/* Prominent AI Search Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#6D28D9] via-[#7C3AED] to-[#5B21B6] p-6 sm:p-8 text-white shadow-xl shadow-violet-700/20">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-200 mb-2">
          <Sparkles className="w-4 h-4" />
          CampusVoice Gemini Assistant
        </div>
        <h2 className="text-xl sm:text-2xl font-bold mb-4">What would you like to know?</h2>

        <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Ask about DBMS notes, next assignment deadline, exam rules, or notices..."
              className="w-full pl-11 pr-12 py-3 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300"
            />
            <button
              type="button"
              onClick={() => navigate('/assistant?voice=1')}
              className="absolute right-2.5 top-2 p-1.5 rounded-xl bg-[#F3EFFE] text-[#6D28D9] hover:bg-violet-200 transition"
              title="Use Voice Input"
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-2xl bg-slate-950/90 hover:bg-slate-950 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition shrink-0"
          >
            <span>Ask Assistant</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
          <button
            onClick={() => navigate('/resources')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold backdrop-blur-xs transition"
          >
            <BookOpen className="w-4 h-4" />
            <span>Find Notes</span>
          </button>
          <button
            onClick={() => navigate('/deadlines')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold backdrop-blur-xs transition"
          >
            <CalendarClock className="w-4 h-4" />
            <span>Check Deadlines</span>
          </button>
          <button
            onClick={() => navigate('/notices')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold backdrop-blur-xs transition"
          >
            <Bell className="w-4 h-4" />
            <span>College Notices</span>
          </button>
          <button
            onClick={() => navigate('/assistant?q=' + encodeURIComponent('End-Semester exam schedule and rules'))}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold backdrop-blur-xs transition"
          >
            <GraduationCap className="w-4 h-4" />
            <span>Exam Information</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 space-y-6">
          {/* Recent Announcements */}
          <section className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#6D28D9]" />
                Recent Announcements
              </h3>
              <button
                onClick={() => navigate('/notices')}
                className="text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
              >
                View all
              </button>
            </div>
            <div className="space-y-3">
              {collegeNotices.map((n) => (
                <div
                  key={n.id}
                  onClick={() => navigate('/notices')}
                  className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] hover:border-[#8B5CF6] cursor-pointer transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                      {n.category}
                    </span>
                    <span className="text-[11px] text-slate-400">{n.publishedAt}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white mt-2">
                    {n.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {n.content}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Recently Shared Notes & Recommended Resources */}
          <section className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#6D28D9]" />
                Recently Shared & Recommended Notes
              </h3>
              <button
                onClick={() => navigate('/resources')}
                className="text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
              >
                Explore Library
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {(recommendedResources.length ? recommendedResources : collegeResources.slice(0, 4)).map(
                (res) => (
                  <div
                    key={res.id}
                    className="p-4 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-[#C4B5FD] border border-[#E8E4F3] dark:border-[#2B2442]">
                          {res.category}
                        </span>
                        <span className="text-[10px] text-slate-400">Community Resource</span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white mt-2 line-clamp-2">
                        {res.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {res.subject} · {res.academicYear}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E8E4F3] dark:border-[#2B2442]">
                      <span className="text-[11px] text-slate-500">By {res.uploadedByName}</span>
                      <button
                        onClick={() => downloadResource(res.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] dark:text-[#C4B5FD] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </section>

          {/* Active Community Discussions */}
          <section className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#6D28D9]" />
                Active Community Discussions
              </h3>
              <button
                onClick={() => navigate('/community')}
                className="text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
              >
                Open Feed
              </button>
            </div>
            <div className="space-y-3">
              {recentPosts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => navigate('/community')}
                  className="p-4 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] hover:border-[#8B5CF6] cursor-pointer transition"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {post.authorName} · {post.authorBranch} ({post.authorYear})
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                      {post.category}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white mt-1.5">
                    {post.title}
                  </h4>
                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5" /> {post.likes.length}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" /> {post.commentCount} replies
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Mini Calendar & Upcoming Deadlines */}
        <div className="lg:col-span-4 space-y-6">
          <MiniCalendar
            events={calendarEvents}
            selectedDate={selectedCalDate}
            onSelectDate={setSelectedCalDate}
          />

          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {selectedCalDate ? `Deadlines on ${selectedCalDate}` : 'Upcoming Deadlines'}
              </h3>
              <button
                onClick={() => navigate('/deadlines')}
                className="text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
              >
                Manage
              </button>
            </div>
            <div className="space-y-2.5">
              {selectedDateDeadlines.length > 0 ? (
                selectedDateDeadlines.map((dl) => (
                  <div
                    key={dl.id}
                    className="p-3 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold uppercase text-[#6D28D9] dark:text-[#C4B5FD]">
                        {dl.category}
                      </span>
                      <span className="text-slate-500">{dl.dueDate}</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white mt-1">
                      {dl.title}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 py-3 text-center">
                  No official deadlines on this date.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
