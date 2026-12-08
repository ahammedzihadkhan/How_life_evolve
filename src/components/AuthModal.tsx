import { useState } from 'react';
import {
  BookOpen,
  Clock,
  LogIn,
  LogOut,
  Shield,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, TrackMeta } from '../types/textbook';
import { formatReadingDuration } from '../utils/authStorage';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  tracks: TrackMeta[];
  chapters: ChapterData[];
  completedChapters: string[];
  onOpenAdmin: () => void;
  onSelectChapter: (chapterId: string) => void;
}

export function AuthModal({
  isOpen,
  onClose,
  tracks,
  chapters,
  completedChapters,
  onOpenAdmin,
  onSelectChapter,
}: AuthModalProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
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
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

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
    onClose();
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
    const res = await registerAccount(name, email, password);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not create account.');
      return;
    }
    setErrorMsg('');
    setTab('tracker');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'ইউজার অ্যাকাউন্ট ও পড়ার হিসাব' : 'User account and study tracker'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-lg rounded-[16px] p-5 sm:p-6 space-y-5"
        style={{ boxShadow: 'var(--shadow-popover)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 hairline-b">
          <div>
            <div className="flex items-center gap-2">
              {actor.role === 'admin' ? (
                <Shield className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
              ) : (
                <User className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
              )}
              <h2 className="font-display text-lg text-[var(--ink-primary)]">
                {actor.role === 'visitor'
                  ? isBn
                    ? 'অ্যাকাউন্ট ও পড়ার ট্র্যাকার'
                    : 'Account & Study Tracker'
                  : actor.name}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {actor.role === 'admin'
                ? isBn
                  ? 'অ্যাডমিন হিসেবে লগইন করা আছে (ব্লগ লেখা ও ট্র্যাকার দেখার ক্ষমতা)'
                  : 'Signed in as Admin (Blog Editor & Reading Analytics enabled)'
                : actor.role === 'member'
                  ? isBn
                    ? 'নিবন্ধিত শিক্ষার্থী · আপনার পড়ার অগ্রগতি সেভ হচ্ছে'
                    : 'Registered Member · Your study progress & reading time are saved'
                  : isBn
                    ? 'অতিথি মোড · অ্যাকাউন্ট তৈরি করে পড়ার অগ্রগতি সেভ করুন'
                    : 'Random Visitor · Create an account to save your study track'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করো' : 'Close'}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)]"
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>

        {/* Quick Role Switcher (Visitor | Student | Admin) */}
        <div className="rounded-[10px] bg-[var(--bg-raised)] p-2.5 space-y-2">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
            {isBn ? 'তাৎক্ষণিক রোল পরীক্ষা (Demo Access):' : 'Quick Role Switch (Instant Demo):'}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'visitor' as const, en: 'Visitor', bn: 'অতিথি' },
                { id: 'member' as const, en: 'Student User', bn: 'শিক্ষার্থী' },
                { id: 'admin' as const, en: 'Admin Panel', bn: 'অ্যাডমিন' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  quickSwitchRole(r.id);
                  if (r.id === 'admin') {
                    onClose();
                    onOpenAdmin();
                  } else {
                    setTab('tracker');
                  }
                }}
                className="btn-transition rounded-[8px] border py-1.5 text-xs font-medium"
                style={
                  actor.role === r.id
                    ? {
                        backgroundColor: 'var(--accent)',
                        borderColor: 'var(--accent)',
                        color: 'var(--on-accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-card)',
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

        {/* Mode Tabs */}
        <div className="flex gap-1.5 border-b border-[var(--hairline)] pb-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('tracker');
              setErrorMsg('');
            }}
            className="rounded-[8px] px-3 py-1.5 font-medium"
            style={
              tab === 'tracker'
                ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                : { color: 'var(--ink-muted)' }
            }
          >
            {isBn ? 'পড়ার অগ্রগতি' : 'My Study Track'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorMsg('');
            }}
            className="rounded-[8px] px-3 py-1.5 font-medium"
            style={
              tab === 'login'
                ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                : { color: 'var(--ink-muted)' }
            }
          >
            {isBn ? 'সাইন ইন' : 'Sign In'}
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
                ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                : { color: 'var(--ink-muted)' }
            }
          >
            {isBn ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
          </button>
        </div>

        {tab === 'tracker' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-tonal rounded-[10px] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  <span>{isBn ? 'মোট পড়ার সময়' : 'Total Reading Time'}</span>
                </div>
                <div className="mt-1 font-code text-base font-medium text-[var(--ink-primary)]">
                  {formatReadingDuration(readingStats.totalSeconds, isBn)}
                </div>
              </div>
              <div className="surface-tonal rounded-[10px] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  <span>{isBn ? 'অধ্যায় সম্পন্ন' : 'Chapters Completed'}</span>
                </div>
                <div className="mt-1 font-code text-base font-medium text-[var(--ink-primary)]">
                  {completedChapters.length} / {chapters.length}
                </div>
              </div>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {tracks.map((track) => {
                const list = chapters.filter((c) => c.trackId === track.id);
                const done = list.filter((c) => completedChapters.includes(c.id)).length;
                const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      if (list[0]) {
                        onSelectChapter(list[0].id);
                        onClose();
                      }
                    }}
                    className="block w-full rounded-[8px] border border-[var(--hairline)] p-2.5 text-left hover:bg-[var(--bg-raised)]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--ink-primary)]">
                        {isBn ? track.title : track.englishTitle}
                      </span>
                      <span className="font-code text-[11px] text-[var(--ink-muted)]">
                        {done}/{list.length} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 hairline-t">
              {actor.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdmin();
                  }}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }}
                >
                  <Shield className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>{isBn ? 'অ্যাডমিন স্টুডিও খোলো' : 'Open Admin Studio'}</span>
                </button>
              )}

              {actor.role !== 'visitor' && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setTab('login');
                  }}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{isBn ? 'লগআউট' : 'Sign Out'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3">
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
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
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
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>
            )}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                Admin: admin@howlifeevolves.org / admin123
              </span>
              <button
                type="submit"
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <LogIn className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{isBn ? 'প্রবেশ করো' : 'Sign In'}</span>
              </button>
            </div>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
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
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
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
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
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
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>
            )}
            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <UserPlus className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{isBn ? 'অ্যাকাউন্ট তৈরি করো' : 'Create Student Account'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
