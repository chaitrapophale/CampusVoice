import React, { useState } from 'react';
import { Check, Moon, Settings, Shield, Sun } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export const SettingsPage: React.FC = () => {
  const { user, currentCollege, theme, toggleTheme, updateProfile, isFirebaseMode } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [branch, setBranch] = useState(user?.branch || 'CSE');
  const [academicYear, setAcademicYear] = useState(user?.academicYear || 'Second Year');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name: name.trim(), branch, academicYear });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#6D28D9]" />
          Account & Preferences
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your student profile, academic branch/year, and appearance.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-4"
      >
        <h2 className="font-bold text-slate-900 dark:text-white">Profile Information</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-slate-100 dark:bg-white/5 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Branch</label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {(currentCollege?.branches || ['CSE', 'IT', 'ECE']).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Academic Year</label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {(currentCollege?.academicYears || ['First Year', 'Second Year']).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          {saved ? <Check className="w-4 h-4" /> : null}
          {saved ? 'Profile Saved' : 'Save Changes'}
        </button>
      </form>

      {/* Theme & Backend Status */}
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm">Appearance Theme</h3>
            <p className="text-xs text-slate-500">Switch between Light and Dark mode.</p>
          </div>
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            {theme === 'light' ? 'Enable Dark Mode' : 'Enable Light Mode'}
          </button>
        </div>

        <div className="pt-4 border-t border-[#E8E4F3] dark:border-[#2B2442] flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">
              Backend Status:{' '}
              {isFirebaseMode
                ? 'Connected to Firebase Auth, Firestore & Cloud Functions'
                : 'Local Demo Mode (Firebase credentials not configured in .env)'}
            </p>
            {!isFirebaseMode && (
              <p className="text-slate-500 dark:text-slate-400">
                To connect live Firebase & Gemini AI, copy <code>.env.example</code> to{' '}
                <code>.env</code> with your Firebase Web App credentials and deploy{' '}
                <code>functions/</code> with <code>GEMINI_API_KEY</code> set as a Firebase secret.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
