import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, Sparkles, User } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/context/AppContext';

export const AuthPage: React.FC = () => {
  const {
    user,
    authLoading,
    loginWithEmail,
    registerUser,
    sendPasswordReset,
    loginDemoUser,
    isFirebaseMode,
  } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && user) {
      navigate(user.onboardingCompleted === false ? '/onboarding' : '/dashboard', {
        replace: true,
      });
    }
  }, [user, authLoading, navigate]);

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'reset') {
      if (!email.trim()) {
        setError('Please enter your registered email address.');
        return;
      }
      setSubmitting(true);
      const res = await sendPasswordReset(email);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Could not send password reset email.');
        return;
      }
      setSuccessMsg('Password reset link sent! Please check your inbox.');
      return;
    }

    if (!email.trim() || !password) {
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
      if (password.length < 6) {
        setSubmitting(false);
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setSubmitting(false);
        setError('Passwords do not match.');
        return;
      }

      const res = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Registration failed.');
        return;
      }
      navigate('/onboarding');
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
              setSuccessMsg('');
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
              setSuccessMsg('');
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
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Priya Nair"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                      setSuccessMsg('');
                    }}
                    className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white font-semibold text-sm shadow-md shadow-violet-600/20 transition"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'reset'
              ? 'Send Password Reset Link'
              : mode === 'login'
              ? 'Sign In to CampusVoice'
              : 'Create Account'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSuccessMsg('');
              }}
              className="w-full text-xs font-semibold text-slate-500 hover:text-[#6D28D9]"
            >
              Back to Sign In
            </button>
          )}
        </form>

        {/* Only shown if Firebase is NOT configured */}
        {!isFirebaseMode && (
          <div className="mt-6 pt-5 border-t border-[#E8E4F3] dark:border-[#2B2442]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
                Local Offline Preview (No Firebase Env)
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
        )}
      </div>
    </div>
  );
};
