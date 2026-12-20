import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  Github,
  Globe,
  Info,
  LogIn,
  LogOut,
  PenTool,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeCleanHandle } from '../types/profile';
import type { ChapterData, TrackMeta } from '../types/textbook';
import { formatReadingDuration } from '../utils/authStorage';

interface AuthPageProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  completedChapters: string[];
  onGoHome: () => void;
  onOpenAdmin: () => void;
  onOpenBlogger: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenProfile?: (handle: string) => void;
  onNeedsOnboarding?: () => void;
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthPage({
  tracks,
  chapters,
  completedChapters,
  onGoHome,
  onOpenAdmin,
  onOpenBlogger,
  onSelectChapter,
  onOpenProfile,
  onNeedsOnboarding,
}: AuthPageProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
    dbMode,
    readingStats,
    loginWithCredentials,
    loginWithGoogle,
    registerAccount,
    quickSwitchRole,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<'login' | 'register' | 'tracker'>(
    actor.role === 'visitor' ? 'login' : 'tracker'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupRole, setSignupRole] = useState<'member' | 'blogger'>('member');
  const [errorMsg, setErrorMsg] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setErrorMsg(
          res.error ??
            (isBn
              ? 'Google সাইন-ইন এই পরিবেশে কনফিগার করা নেই।'
              : 'Google sign-in is not configured in this environment.')
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginWithCredentials(email, password);
    if (!res.ok) {
      setErrorMsg(
        isBn
          ? 'ইমেইল বা পাসওয়ার্ড মেলেনি।'
          : res.error ?? 'Invalid email or password.'
      );
      return;
    }
    setErrorMsg('');
    if (res.needsOnboarding && onNeedsOnboarding) {
      onNeedsOnboarding();
      return;
    }
    setTab('tracker');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 4) {
      setErrorMsg(
        isBn
          ? 'নাম, ইমেইল এবং অন্তত ৪ অক্ষরের পাসওয়ার্ড দিন।'
          : 'Enter name, email, and a 4+ character password.'
      );
      return;
    }
    const res = await registerAccount(name, email, password, signupRole);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not create account.');
      return;
    }
    setErrorMsg('');
    if (res.needsOnboarding && onNeedsOnboarding) {
      onNeedsOnboarding();
      return;
    }
    setTab('tracker');
  };

  return (
    <div className="mx-auto w-full max-w-[920px] px-2.5 py-4 sm:px-6 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 hairline-b">
        <div>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'হোম পেজে ফেরাও' : 'Back to Home'}</span>
          </button>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn ? 'প্রোফাইল, অ্যাকাউন্ট ও পড়ার ট্র্যাকার' : 'Profile, Accounts & Study Tracker'}
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {isBn
              ? 'সাধারণ শিক্ষার্থী, ব্লগার অথবা অ্যাডমিন হিসেবে প্রবেশ করুন, এবং নিচে এই ওয়েবসাইট ও নির্মাতার পরিচিতি দেখুন।'
              : 'Sign in as a Student, Blogger, or Admin, and read about this platform and its creator below.'}
          </p>
        </div>

        {actor.role !== 'visitor' && (
          <div className="flex flex-wrap items-center gap-2">
            {onOpenProfile && normalizeCleanHandle(actor.handle) && (
              <button
                type="button"
                onClick={() => onOpenProfile(normalizeCleanHandle(actor.handle))}
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                <User className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{isBn ? 'আমার প্রোফাইল' : 'View Profile'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                setTab('login');
              }}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{isBn ? 'সাইন আউট' : 'Sign Out'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Role Switch (Visitor | Student | Blogger | Admin) */}
      <div className="surface-card rounded-[14px] p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--ink-primary)]">
            {isBn ? 'বর্তমান রোল:' : 'Current Role:'}{' '}
            <span className="text-[var(--accent-ink)]">
              {actor.name} ({actor.role})
            </span>
          </span>
          <span className="inline-flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
            <span
              className="rounded-full px-2 py-0.5 font-code text-[10px]"
              style={{
                backgroundColor: 'var(--bg-raised)',
                color: dbMode !== 'local' ? 'var(--semantic-pos)' : 'var(--ink-muted)',
                border: '1px solid var(--hairline)',
              }}
            >
              {dbMode === 'api'
                ? isBn
                  ? 'ডাইনামিক SQLite API সংযুক্ত'
                  : 'Dynamic SQLite API Connected'
                : dbMode === 'supabase'
                  ? isBn
                    ? 'PostgreSQL ক্লাউড সক্রিয়'
                    : 'PostgreSQL Cloud Connected'
                  : isBn
                    ? 'লোকাল ব্রাউজার স্টোরেজ'
                    : 'Local Browser Storage'}
            </span>
            <span>{isBn ? 'এক ক্লিকে পরীক্ষা করুন:' : 'Instant demo switch:'}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              { id: 'visitor' as const, en: 'Visitor', bn: 'অতিথি' },
              { id: 'member' as const, en: 'Student User', bn: 'শিক্ষার্থী' },
              { id: 'blogger' as const, en: 'Blogger', bn: 'ব্লগার' },
              { id: 'admin' as const, en: 'Admin', bn: 'অ্যাডমিন' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                quickSwitchRole(r.id);
                if (r.id === 'admin') {
                  onOpenAdmin();
                } else if (r.id === 'blogger') {
                  onOpenBlogger();
                } else {
                  setTab('tracker');
                }
              }}
              className="btn-transition rounded-[8px] border py-2 text-xs font-medium"
              style={
                actor.role === r.id
                  ? {
                      backgroundColor: 'var(--accent)',
                      borderColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--hairline)',
                      color: 'var(--ink-primary)',
                    }
              }
            >
              {isBn ? r.bn : r.en}
            </button>
          ))}
        </div>
      </div>

      {/* Main Card: Sign In / Create Account / Study Tracker */}
      <div className="surface-card rounded-[16px] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap gap-2 border-b border-[var(--hairline)] pb-3 text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorMsg('');
            }}
            className="rounded-[8px] px-3 py-1.5 font-medium"
            style={
              tab === 'login'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? 'সাইন ইন / লগইন' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setErrorMsg('');
            }}
            className="rounded-[8px] px-3 py-1.5 font-medium"
            style={
              tab === 'register'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? 'নতুন অ্যাকাউন্ট তৈরি' : 'Create Account'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('tracker');
              setErrorMsg('');
            }}
            className="rounded-[8px] px-3 py-1.5 font-medium"
            style={
              tab === 'tracker'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? 'আমার পড়ার অগ্রগতি' : 'My Study Tracker'}
          </button>
        </div>

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4 max-w-md">
            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleSignIn}
              className="btn-transition inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-4 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)] disabled:opacity-60"
            >
              <GoogleIcon />
              <span>
                {googleLoading
                  ? isBn
                    ? 'Google-এ নিয়ে যাওয়া হচ্ছে...'
                    : 'Redirecting to Google...'
                  : isBn
                    ? 'Google দিয়ে চালিয়ে যান'
                    : 'Continue with Google'}
              </span>
            </button>
            <div className="flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
              <div className="h-px flex-1 bg-[var(--hairline)]" />
              <span>{isBn ? 'অথবা ইমেইল দিয়ে' : 'or with email'}</span>
              <div className="h-px flex-1 bg-[var(--hairline)]" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'ইমেইল' : 'Email'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@howlifeevolves.org"
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            {errorMsg && <p className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>}
            <button
              type="submit"
              className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[8px] px-5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <LogIn className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'লগইন করো' : 'Sign In'}</span>
            </button>
            <div className="rounded-[8px] bg-[var(--bg-raised)] p-3 font-code text-[11px] text-[var(--ink-muted)] space-y-1">
              <div>Student: student@howlifeevolves.org / student123</div>
              <div>Blogger: blogger@howlifeevolves.org / blogger123</div>
              <div>Admin: admin@howlifeevolves.org / admin123</div>
            </div>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4 max-w-md">
            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleSignIn}
              className="btn-transition inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-4 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)] disabled:opacity-60"
            >
              <GoogleIcon />
              <span>
                {googleLoading
                  ? isBn
                    ? 'Google-এ নিয়ে যাওয়া হচ্ছে...'
                    : 'Redirecting to Google...'
                  : isBn
                    ? 'Google দিয়ে চালিয়ে যান'
                    : 'Continue with Google'}
              </span>
            </button>
            <div className="flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
              <div className="h-px flex-1 bg-[var(--hairline)]" />
              <span>{isBn ? 'অথবা ইমেইল দিয়ে' : 'or with email'}</span>
              <div className="h-px flex-1 bg-[var(--hairline)]" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'অ্যাকাউন্টের ধরন' : 'Account Type'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSignupRole('member')}
                  className="flex items-center justify-center gap-1.5 rounded-[8px] border py-2 text-xs font-medium"
                  style={
                    signupRole === 'member'
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : { borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
                  }
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{isBn ? 'শিক্ষার্থী' : 'Student Reader'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSignupRole('blogger')}
                  className="flex items-center justify-center gap-1.5 rounded-[8px] border py-2 text-xs font-medium"
                  style={
                    signupRole === 'blogger'
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : { borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
                  }
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>{isBn ? 'ব্লগার (লেখক)' : 'Blogger / Writer'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'আপনার নাম' : 'Full Name'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBn ? 'যেমন: রাফি আহমেদ' : 'e.g., Rafi Ahmed'}
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'ইমেইল' : 'Email'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)' : 'Password (min 4 chars)'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            {errorMsg && <p className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>}
            <button
              type="submit"
              className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[8px] px-5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <UserPlus className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'অ্যাকাউন্ট তৈরি করো' : 'Create Account'}</span>
            </button>
          </form>
        )}

        {tab === 'tracker' && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="surface-tonal rounded-[10px] p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  <span>{isBn ? 'মোট পড়ার সময়' : 'Total Reading Time'}</span>
                </div>
                <div className="mt-1 font-code text-lg font-medium text-[var(--ink-primary)]">
                  {formatReadingDuration(readingStats.totalSeconds, isBn)}
                </div>
              </div>
              <div className="surface-tonal rounded-[10px] p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  <span>{isBn ? 'অধ্যায় সম্পন্ন' : 'Chapters Completed'}</span>
                </div>
                <div className="mt-1 font-code text-lg font-medium text-[var(--ink-primary)]">
                  {completedChapters.length} / {chapters.length}
                </div>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {tracks.map((track) => {
                const list = chapters.filter((c) => c.trackId === track.id);
                const done = list.filter((c) => completedChapters.includes(c.id)).length;
                const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      if (list[0]) onSelectChapter(list[0].id);
                    }}
                    className="rounded-[10px] border border-[var(--hairline)] p-3 text-left hover:bg-[var(--bg-raised)]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--ink-primary)]">
                        {isBn ? track.title : track.englishTitle}
                      </span>
                      <span className="font-code text-[11px] text-[var(--ink-muted)]">
                        {done}/{list.length} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {actor.role === 'blogger' && (
                <button
                  type="button"
                  onClick={onOpenBlogger}
                  className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>{isBn ? 'ব্লগার পেজ খোলো' : 'Open Blogger Studio'}</span>
                </button>
              )}
              {actor.role === 'admin' && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>{isBn ? 'অ্যাডমিন প্যানেল খোলো' : 'Open Admin Panel'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* About the Website & Creator Section */}
      <section
        aria-label={isBn ? 'ওয়েবসাইট ও নির্মাতা পরিচিতি' : 'About Website & Creator'}
        className="grid gap-4 md:grid-cols-2"
      >
        <div className="surface-card rounded-[16px] p-5 sm:p-6 space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]">
            <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'এই ওয়েবসাইট সম্পর্কে' : 'About This Website'}</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
            {isBn ? 'প্রাণ কীভাবে বদলায়' : 'How Life Evolves'}
          </h2>
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {isBn
              ? 'বাংলা ও ইংরেজি ইন্টারেক্টিভ বিজ্ঞান মঞ্চ'
              : 'Bilingual interactive biology and bioinformatics'}
          </p>
          <p className="prose-reading text-justify text-xs sm:text-[13.5px] text-[var(--ink-secondary)]">
            {isBn
              ? 'এই ওয়েবসাইটটি বিবর্তন, আণবিক জীববিজ্ঞান, কোষ জীববিজ্ঞান এবং বায়োইনফরমেটিক্স অ্যালগরিদমকে সহজভাবে ও হাতেকলমে শেখার জন্য তৈরি করা হয়েছে। চারটি পূর্ণাঙ্গ বইয়ে সাজানো ২৫টি অধ্যায়, ৩০টি লাইভ সিমুলেশন ল্যাব, বাংলা ও ইংরেজি প্রবন্ধ এবং কুইজের মাধ্যমে যেকোনো বয়স ও ব্যাকগ্রাউন্ডের পাঠক নিজেই পরীক্ষা করে বিজ্ঞান বুঝতে পারেন।'
              : 'How Life Evolves is an open-access bilingual learning platform built to make Evolutionary Biology, Molecular Biology, Cell Biology, and Bioinformatics algorithms deeply intuitive. Across 4 volumes and 25 chapters, readers explore live population simulations, DNA sequence alignment benches, 3D hominid comparisons, and clear bilingual essays.'}
          </p>
        </div>

        <div className="surface-card rounded-[16px] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-amber-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-amber)]">
              <Info className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'আমার সম্পর্কে (নির্মাতা)' : 'About Me'}</span>
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
                Ahammed Zihad Khan
              </h2>
              <div className="mt-1 font-code text-[11px] text-[var(--accent-ink)]">
                {isBn
                  ? 'কম্পিউটার সায়েন্স · মেশিন লার্নিং · বায়োইনফরমেটিক্স ও বিবর্তন'
                  : 'Computer Science · Machine Learning · Bioinformatics & Evolution'}
              </div>
            </div>
            <p className="prose-reading text-justify text-xs sm:text-[13.5px] text-[var(--ink-secondary)]">
              {isBn
                ? 'আমি আহাম্মেদ জিহাদ খান। কম্পিউটেশনাল সায়েন্স, মেশিন লার্নিং ও প্রাণবিজ্ঞানের মেলবন্ধনে তৈরি দৃশ্যমান ও ইন্টারেক্টিভ শিক্ষা-সরঞ্জাম নিয়ে কাজ করি। বাংলা ভাষাভাষী ও আন্তর্জাতিক শিক্ষার্থীদের কাছে আধুনিক বিবর্তন এবং জিনোমিক্স অ্যালগরিদমকে মুখস্থ করার বদলে সরাসরি অনুভব করার উপযোগী করে তোলাই এই প্রকল্পের মূল লক্ষ্য।'
                : 'I am Ahammed Zihad Khan, working at the intersection of Computer Science, Machine Learning, Bioinformatics, and Evolutionary Biology. I designed this platform so learners in both Bangla and English can experiment directly with natural selection, genetic drift, phylogenetic trees, and sequence algorithms rather than just reading static formulas.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--hairline)]">
            <a
              href="https://github.com/ahammedzihadkhan"
              target="_blank"
              rel="noreferrer"
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
            >
              <Github className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>@ahammedzihadkhan</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
