import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Building2, Lock, Mail, Sparkles, User } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/context/AppContext';

export const AuthPage: React.FC = () => {
  const { colleges, loginWithEmail, registerUser, loginDemoUser, isFirebaseMode } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loginPath, setLoginPath] = useState<'college' | 'personal'>('college');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [collegeId, setCollegeId] = useState(colleges[0]?.id || '');
  const [branch, setBranch] = useState(colleges[0]?.branches[0] || 'CSE');
  const [academicYear, setAcademicYear] = useState(colleges[0]?.academicYears[0] || 'First Year');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedCollege = colleges.find((c) => c.id === collegeId) || colleges[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    if (mode === 'login') {
      const res = await loginWithEmail(email, password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Login failed.');
        return;
      }
      navigate('/dashboard');
    } else {
      if (!name.trim()) {
        setSubmitting(false);
        setError('Please enter your full name.');
        return;
      }
      const res = await registerUser({
        name,
        email,
        password,
        loginType: loginPath,
        collegeId,
        branch,
        academicYear,
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Registration failed.');
        return;
      }
      navigate('/dashboard');
    }
  };

  const handleDemo = (role: 'student' | 'admin' | 'super_admin') => {
    loginDemoUser(role);
    navigate(role === 'super_admin' ? '/super-admin' : role === 'admin' ? '/admin' : '/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#6D28D9]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <BrandLogo size="sm" />
      </div>

      <div className="max-w-md w-full mx-auto bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-xl p-6 sm:p-8">
        <div className="flex rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] p-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-semibold rounded-xl transition ${
              mode === 'login'
                ? 'bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-semibold rounded-xl transition ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Auth Path Switcher: College Login vs Personal Login */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Authentication Path
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setLoginPath('college')}
              className={`p-3 rounded-2xl border text-left transition ${
                loginPath === 'college'
                  ? 'border-[#6D28D9] bg-[#FAF8FF] dark:bg-[#241B3E]'
                  : 'border-[#E8E4F3] dark:border-[#2B2442]'
              }`}
            >
              <Building2 className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA] mb-1" />
              <div className="text-xs font-bold text-slate-900 dark:text-white">College Login</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                College email & branch
              </div>
            </button>
            <button
              type="button"
              onClick={() => setLoginPath('personal')}
              className={`p-3 rounded-2xl border text-left transition ${
                loginPath === 'personal'
                  ? 'border-[#6D28D9] bg-[#FAF8FF] dark:bg-[#241B3E]'
                  : 'border-[#E8E4F3] dark:border-[#2B2442]'
              }`}
            >
              <User className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA] mb-1" />
              <div className="text-xs font-bold text-slate-900 dark:text-white">Personal Login</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Gmail / personal email
              </div>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Aarav Sharma"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {loginPath === 'college' ? 'College Email' : 'Personal Email'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  loginPath === 'college' ? 'student@college.edu' : 'you@gmail.com'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select College
                </label>
                <select
                  value={collegeId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setCollegeId(id);
                    const c = colleges.find((col) => col.id === id);
                    if (c) {
                      setBranch(c.branches[0] || 'CSE');
                      setAcademicYear(c.academicYears[0] || 'First Year');
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Branch
                  </label>
                  <select
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                  >
                    {(selectedCollege?.branches || ['CSE', 'IT', 'ECE']).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Academic Year
                  </label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                  >
                    {(selectedCollege?.academicYears || ['First Year', 'Second Year']).map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white font-semibold text-sm shadow-md shadow-violet-600/20 transition"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In to CampusVoice'
              : 'Create Account & Join College'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="mt-6 pt-5 border-t border-[#E8E4F3] dark:border-[#2B2442]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
              {isFirebaseMode ? 'Demo Accounts' : 'Instant Local Demo Mode'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemo('student')}
              className="py-2 px-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => handleDemo('admin')}
              className="py-2 px-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              College Admin
            </button>
            <button
              type="button"
              onClick={() => handleDemo('super_admin')}
              className="py-2 px-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              Super Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
