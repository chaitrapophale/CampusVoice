import React, { useMemo, useState } from 'react';
import { Check, Moon, Settings, Shield, Sun } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EDUCATION_CATEGORIES, getYearsForDuration } from '@/data/academicOptions';

export const SettingsPage: React.FC = () => {
  const { user, colleges, theme, toggleTheme, updateProfile, isFirebaseMode } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [collegeId, setCollegeId] = useState(user?.collegeId || colleges[0]?.id || '');

  const initialCat =
    EDUCATION_CATEGORIES.find((c) => c.label === user?.educationCategory) ||
    EDUCATION_CATEGORIES[0];
  const [categoryId, setCategoryId] = useState(initialCat.id);
  const activeCategory = useMemo(
    () => EDUCATION_CATEGORIES.find((c) => c.id === categoryId) || EDUCATION_CATEGORIES[0],
    [categoryId]
  );

  const [course, setCourse] = useState(user?.course || activeCategory.courses[0].name);
  const activeCourse = useMemo(
    () => activeCategory.courses.find((c) => c.name === course) || activeCategory.courses[0],
    [activeCategory, course]
  );

  const [branch, setBranch] = useState(user?.branch || activeCourse.branches[0]);
  const availableYears = useMemo(
    () => getYearsForDuration(activeCourse?.durationYears || 5),
    [activeCourse]
  );
  const [academicYear, setAcademicYear] = useState(user?.academicYear || availableYears[0]);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenCollege = colleges.find((c) => c.id === collegeId);
    await updateProfile({
      name: name.trim(),
      collegeId,
      collegeName: chosenCollege?.name || user?.collegeName || '',
      educationCategory: activeCategory.label,
      course,
      branch,
      academicYear,
      onboardingCompleted: true,
    });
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
          Manage your student profile, college, course, branch, academic year, and appearance.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-4"
      >
        <h2 className="font-bold text-slate-900 dark:text-white">Academic & Profile Information</h2>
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

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">College / Institution</label>
            <select
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Education Category</label>
            <select
              value={categoryId}
              onChange={(e) => {
                const cat =
                  EDUCATION_CATEGORIES.find((c) => c.id === e.target.value) ||
                  EDUCATION_CATEGORIES[0];
                setCategoryId(cat.id);
                setCourse(cat.courses[0].name);
                setBranch(cat.courses[0].branches[0]);
                const yrs = getYearsForDuration(cat.courses[0].durationYears);
                setAcademicYear(yrs[0]);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {EDUCATION_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Course</label>
            <select
              value={course}
              onChange={(e) => {
                const crs =
                  activeCategory.courses.find((c) => c.name === e.target.value) ||
                  activeCategory.courses[0];
                setCourse(crs.name);
                setBranch(crs.branches[0]);
                const yrs = getYearsForDuration(crs.durationYears);
                setAcademicYear(yrs.includes(academicYear) ? academicYear : yrs[0]);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {activeCategory.courses.map((crs) => (
                <option key={crs.id} value={crs.name}>
                  {crs.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Branch / Specialization</label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {(activeCourse?.branches || ['Other']).map((b) => (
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
              {availableYears.map((y) => (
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
