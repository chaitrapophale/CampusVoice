import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Mic,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/context/AppContext';

export const LandingPage: React.FC = () => {
  const { user, theme, toggleTheme } = useApp();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-[#151221]/80 backdrop-blur-md border-b border-[#E8E4F3] dark:border-[#2B2442]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo size="md" showTagline />
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-600 dark:text-slate-300 hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E]"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <Link
              to="/discover"
              className="hidden sm:inline-flex text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#6D28D9] px-3 py-2"
            >
              Explore Communities
            </Link>
            {user ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold shadow-sm transition"
              >
                Open Dashboard
              </button>
            ) : (
              <Link
                to="/auth"
                className="px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold shadow-sm transition"
              >
                Get Started
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
              <Sparkles className="w-3.5 h-3.5" />
              Your College. Your Community. Your AI.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
              Ask. Understand.{' '}
              <span className="bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6] bg-clip-text text-transparent">
                Get the right answer.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              CampusVoice gives every college its own digital student ecosystem. Connect with your
              branch and year, share verified lecture notes and previous year papers, track
              deadlines, and ask our Gemini-powered voice assistant anything about your campus.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition"
              >
                <span>{user ? 'Go to Dashboard' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-[#151221] border border-[#E8E4F3] dark:border-[#2B2442] hover:border-[#8B5CF6] text-slate-800 dark:text-slate-100 font-semibold text-sm shadow-xs transition"
              >
                <Compass className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" />
                <span>Explore Communities</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Verified Official Docs vs. Student Notes
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                English & Hindi Voice AI
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Personal & College Login
              </span>
            </div>
          </div>

          {/* Purple Abstract Voice-Wave Illustration */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl bg-white dark:bg-[#151221] border border-[#E8E4F3] dark:border-[#2B2442] p-7 shadow-xl shadow-violet-900/5 overflow-hidden animate-float-slow">
              <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-violet-500/10 blur-2xl" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-purple-500/10 blur-2xl" />

              <div className="relative space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                    CampusVoice AI Live
                  </span>
                  <span className="text-xs text-slate-400">Gemini RAG</span>
                </div>

                {/* Animated Voice Wave Bars */}
                <div className="flex flex-col items-center justify-center py-6 bg-[#FAF8FF] dark:bg-[#1C172B] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442]">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] flex items-center justify-center text-white shadow-lg shadow-violet-600/30 mb-5">
                    <Mic className="w-7 h-7" />
                  </div>
                  <div className="flex items-center gap-1.5 h-12">
                    {[0.4, 0.75, 1, 0.6, 0.9, 0.5, 0.85, 1, 0.65, 0.8, 0.45].map((h, i) => (
                      <span
                        key={i}
                        className="w-1.5 rounded-full bg-gradient-to-t from-[#6D28D9] to-[#A78BFA] animate-wave-bar"
                        style={{
                          height: `${Math.round(h * 44)}px`,
                          animationDelay: `${i * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-4">
                    “I need second-year CSE DBMS notes”
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F3EFFE]/70 dark:bg-[#241B3E]/70 border border-[#E8E4F3] dark:border-[#2B2442] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                      Found 2 Community Resources
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-[#151221] text-slate-600 dark:text-slate-300">
                      Student-Contributed
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    DBMS Complete Unit 1-4 Handwritten Notes · Uploaded by Priya Nair (CSE, 2nd Year)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-7 shadow-xs hover:shadow-md transition">
            <div className="w-11 h-11 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold mb-2">Gemini AI & Voice Assistant</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Ask by voice or text in English or Hindi. Retrieves official notices, deadlines, and
              student notes with clear source citations.
            </p>
          </div>

          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-7 shadow-xs hover:shadow-md transition">
            <div className="w-11 h-11 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold mb-2">Dedicated College Communities</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              One verified community per college with permanent invite links, branch & year
              subcommunities, Q&A feeds, and study groups.
            </p>
          </div>

          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-7 shadow-xs hover:shadow-md transition">
            <div className="w-11 h-11 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold mb-2">Academic Resource Library</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Share and download lecture notes, previous year question papers, lab manuals, and
              assignments organized by semester and branch.
            </p>
          </div>
        </div>

        <div className="mt-8 bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Built with Institutional Integrity
              </h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Official documents go through Admin Review & Approval before entering the AI
                knowledge base.
              </p>
            </div>
          </div>
          <Link
            to="/auth"
            className="px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold shrink-0 transition"
          >
            Sign In / Join Now
          </Link>
        </div>
      </section>
    </div>
  );
};
