import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, GraduationCap, Search } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/context/AppContext';
import { EDUCATION_CATEGORIES, getYearsForDuration } from '@/data/academicOptions';

export const OnboardingPage: React.FC = () => {
  const { user, colleges, completeOnboarding } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.onboardingCompleted === true) {
      navigate('/dashboard', { replace: true });
    }
  }, [user?.onboardingCompleted, navigate]);

  const [collegeSearch, setCollegeSearch] = useState('');
  const [selectedCollegeId, setSelectedCollegeId] = useState(
    user?.collegeId || colleges[0]?.id || ''
  );
  const [customCollegeName, setCustomCollegeName] = useState('');

  const [categoryId, setCategoryId] = useState(EDUCATION_CATEGORIES[0].id);
  const activeCategory = useMemo(
    () => EDUCATION_CATEGORIES.find((c) => c.id === categoryId) || EDUCATION_CATEGORIES[0],
    [categoryId]
  );

  const [courseId, setCourseId] = useState(activeCategory.courses[0].id);
  const [customCourse, setCustomCourse] = useState('');
  const activeCourse = useMemo(
    () => activeCategory.courses.find((c) => c.id === courseId) || activeCategory.courses[0],
    [activeCategory, courseId]
  );

  const [branch, setBranch] = useState(activeCourse.branches[0]);
  const [customBranch, setCustomBranch] = useState('');

  const availableYears = useMemo(
    () => getYearsForDuration(courseId === 'other' ? 5 : activeCourse.durationYears),
    [courseId, activeCourse.durationYears]
  );
  const [academicYear, setAcademicYear] = useState(availableYears[0]);
  const [saving, setSaving] = useState(false);

  const filteredColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return colleges;
    return colleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
    );
  }, [colleges, collegeSearch]);

  const handleCategoryChange = (newCatId: string) => {
    setCategoryId(newCatId);
    const cat = EDUCATION_CATEGORIES.find((c) => c.id === newCatId) || EDUCATION_CATEGORIES[0];
    const firstCourse = cat.courses[0];
    setCourseId(firstCourse.id);
    setBranch(firstCourse.branches[0]);
    const yrs = getYearsForDuration(firstCourse.durationYears);
    setAcademicYear(yrs[0]);
  };

  const handleCourseChange = (newCourseId: string) => {
    setCourseId(newCourseId);
    if (newCourseId === 'other') {
      setBranch('Other');
      setAcademicYear('First Year');
      return;
    }
    const crs = activeCategory.courses.find((c) => c.id === newCourseId) || activeCategory.courses[0];
    setBranch(crs.branches[0]);
    const yrs = getYearsForDuration(crs.durationYears);
    setAcademicYear(yrs.includes(academicYear) ? academicYear : yrs[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const chosenCollege = colleges.find((c) => c.id === selectedCollegeId);
      const finalCollegeId = selectedCollegeId === 'other' ? 'custom-college' : selectedCollegeId;
      const finalCollegeName =
        selectedCollegeId === 'other'
          ? customCollegeName.trim() || 'Other Institution'
          : chosenCollege?.name || '';

      const finalCourse =
        courseId === 'other' ? customCourse.trim() || 'Other' : activeCourse.name;
      const finalBranch = branch === 'Other' ? customBranch.trim() || 'Other' : branch;

      await completeOnboarding({
        collegeId: finalCollegeId,
        collegeName: finalCollegeName,
        educationCategory: activeCategory.label,
        course: finalCourse,
        branch: finalBranch,
        academicYear,
      });

      navigate('/dashboard', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] py-10 px-4 sm:px-6 flex flex-col justify-center">
      <div className="max-w-xl w-full mx-auto mb-6 flex items-center justify-between">
        <BrandLogo size="sm" showTagline />
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
          Step 2 of 2 · Academic Profile
        </span>
      </div>

      <div className="max-w-xl w-full mx-auto bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Complete Your Academic Profile, {user?.name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select your institution, course, specialization, and year so CampusVoice can tailor
              your community and Gemini AI assistant.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Searchable College Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              College / Institution
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={collegeSearch}
                onChange={(e) => setCollegeSearch(e.target.value)}
                placeholder="Search college by name or city..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              />
            </div>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <select
                value={selectedCollegeId}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
              >
                {filteredColleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
                <option value="other">Other (Enter my college name)</option>
              </select>
            </div>
            {selectedCollegeId === 'other' && (
              <input
                type="text"
                value={customCollegeName}
                onChange={(e) => setCustomCollegeName(e.target.value)}
                placeholder="Enter your official college name..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
              />
            )}
          </div>

          {/* Education Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Education Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {EDUCATION_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Category-dependent Course & Course-dependent Branch */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Course
              </label>
              <select
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
              >
                {activeCategory.courses.map((crs) => (
                  <option key={crs.id} value={crs.id}>
                    {crs.name}
                  </option>
                ))}
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Branch / Specialization
              </label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
              >
                {(courseId === 'other' ? ['Other'] : activeCourse.branches).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {courseId === 'other' && (
            <input
              type="text"
              value={customCourse}
              onChange={(e) => setCustomCourse(e.target.value)}
              placeholder="Enter your course name..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
          )}

          {branch === 'Other' && (
            <input
              type="text"
              value={customBranch}
              onChange={(e) => setCustomBranch(e.target.value)}
              placeholder="Enter your branch or specialization..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
          )}

          {/* Duration-adapted Academic Year */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Academic Year
            </label>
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

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-violet-600/20 transition"
          >
            <span>{saving ? 'Saving Profile...' : 'Save Academic Profile & Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
