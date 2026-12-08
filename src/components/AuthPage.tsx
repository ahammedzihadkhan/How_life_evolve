import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  LogIn,
  LogOut,
  PenTool,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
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
}

export function AuthPage({
  tracks,
  chapters,
  completedChapters,
  onGoHome,
  onOpenAdmin,
  onOpenBlogger,
  onSelectChapter,
}: AuthPageProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
    dbMode,
    readingStats,
    loginWithCredentials,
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
            {isBn ? 'সাইন ইন, অ্যাকাউন্ট ও পড়ার ট্র্যাকার' : 'Sign In, Accounts & Study Tracker'}
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {isBn
              ? 'সাধারণ শিক্ষার্থী, ব্লগার (লেখক) অথবা অ্যাডমিন হিসেবে প্রবেশ করুন।'
              : 'Sign in as a Student, Blogger (writer), or Admin, or browse freely as a Visitor.'}
          </p>
        </div>

        {actor.role !== 'visitor' && (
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
    </div>
  );
}
