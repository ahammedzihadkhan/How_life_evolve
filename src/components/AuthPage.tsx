import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  FlaskConical,
  Github,
  Globe,
  GraduationCap,
  Info,
  LogOut,
  PenTool,
  Presentation,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getProfessionLabel, normalizeCleanHandle, type ProfessionKind } from '../types/profile';
import type { ChapterData, TrackMeta, UserRole } from '../types/textbook';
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

/** What a new user picks at sign-up. Stored in the existing profession_kind field; onboarding can refine it. */
const SIGNUP_KINDS: ReadonlyArray<{
  kind: ProfessionKind;
  en: string;
  bn: string;
  hintEn: string;
  hintBn: string;
  icon: typeof BookOpen;
}> = [
  { kind: 'undergrad', en: 'Student', bn: 'শিক্ষার্থী', hintEn: 'School, college or university', hintBn: 'স্কুল, কলেজ বা বিশ্ববিদ্যালয়', icon: GraduationCap },
  { kind: 'researcher', en: 'Researcher', bn: 'গবেষক', hintEn: 'Lab, field or computational work', hintBn: 'ল্যাব, মাঠ বা কম্পিউটেশনাল কাজ', icon: FlaskConical },
  { kind: 'teacher', en: 'Teacher', bn: 'শিক্ষক', hintEn: 'You teach biology or a related subject', hintBn: 'জীববিজ্ঞান বা সংশ্লিষ্ট বিষয় পড়ান', icon: Presentation },
  { kind: 'curious_learner', en: 'Reader', bn: 'সাধারণ পাঠক', hintEn: 'Reading out of curiosity', hintBn: 'আগ্রহ থেকে পড়ছি', icon: BookOpen },
];

const ROLE_LABELS: Record<UserRole, { en: string; bn: string }> = {
  visitor: { en: 'Visitor', bn: 'অতিথি' },
  member: { en: 'User', bn: 'ব্যবহারকারী' },
  blogger: { en: 'Blogger', bn: 'ব্লগার' },
  admin: { en: 'Admin', bn: 'অ্যাডমিন' },
};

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

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
        <span>{label}</span>
        {hint && <span className="font-normal text-[var(--ink-muted)]">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

const INPUT =
  'h-10 w-full rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none';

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
  const t = (en: string, bn: string) => (isBn ? bn : en);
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

  // Role previews switch demo accounts, so they are hidden on a live server.
  const showRolePreview = dbMode === 'local' || Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
  const isVisitor = actor.role === 'visitor';

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [professionKind, setProfessionKind] = useState<ProfessionKind | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const switchTab = (next: 'login' | 'register') => {
    setTab(next);
    setErrorMsg('');
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setErrorMsg(
          res.error ?? t('Google sign-in is not set up on this server.', 'এই সার্ভারে Google সাইন-ইন চালু নেই।')
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await loginWithCredentials(email, password);
      if (!res.ok) {
        setErrorMsg(isBn ? 'ইমেইল বা পাসওয়ার্ড মেলেনি।' : res.error ?? 'Invalid email or password.');
        return;
      }
      setErrorMsg('');
      if (res.needsOnboarding && onNeedsOnboarding) onNeedsOnboarding();
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || (dbMode === 'api' && password.length < 8)) {
      setErrorMsg(
        dbMode === 'api'
          ? t('Enter your name, email and a password of at least 8 characters.', 'নাম, ইমেইল এবং অন্তত ৮ অক্ষরের পাসওয়ার্ড দিন।')
          : t('Enter your name and email.', 'নাম ও ইমেইল দিন।')
      );
      return;
    }
    if (!professionKind) {
      setErrorMsg(t('Choose what describes you best.', 'আপনার পরিচয় বেছে নিন।'));
      return;
    }
    setBusy(true);
    try {
      const res = await registerAccount(name, email, password, 'member', undefined, undefined, professionKind);
      if (!res.ok) {
        setErrorMsg(res.error ?? t('Could not create the account.', 'অ্যাকাউন্ট তৈরি করা যায়নি।'));
        return;
      }
      setErrorMsg('');
      if (res.needsOnboarding && onNeedsOnboarding) onNeedsOnboarding();
    } finally {
      setBusy(false);
    }
  };

  const googleButton = (
    <button
      type="button"
      disabled={googleLoading}
      onClick={handleGoogleSignIn}
      className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-raised)] disabled:opacity-60"
    >
      <GoogleIcon />
      {googleLoading ? t('Opening Google…', 'Google খোলা হচ্ছে…') : t('Continue with Google', 'Google দিয়ে চালিয়ে যান')}
    </button>
  );

  const divider = (
    <div className="flex items-center gap-3 text-xs text-[var(--ink-muted)]">
      <div className="h-px flex-1 bg-[var(--hairline)]" />
      <span>{t('or with email', 'অথবা ইমেইল দিয়ে')}</span>
      <div className="h-px flex-1 bg-[var(--hairline)]" />
    </div>
  );

  const submitButton = (label: string) => (
    <button
      type="submit"
      disabled={busy}
      className="inline-flex h-10 w-full items-center justify-center rounded-[8px] px-5 text-[13px] font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
      style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
    >
      {busy ? t('Please wait…', 'একটু অপেক্ষা করুন…') : label}
    </button>
  );

  const demoSwitch = showRolePreview && (
    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
      <span>{t('Demo accounts', 'ডেমো অ্যাকাউন্ট')}</span>
      {(['visitor', 'member', 'blogger', 'admin'] as const).map((role) => (
        <button
          key={role}
          type="button"
          onClick={() => {
            quickSwitchRole(role);
            if (role === 'admin') onOpenAdmin();
            else if (role === 'blogger') onOpenBlogger();
          }}
          aria-pressed={actor.role === role}
          className="rounded-[6px] border px-2 py-1 font-medium transition-colors"
          style={
            actor.role === role
              ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-ink)' }
              : { borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
          }
        >
          {t(ROLE_LABELS[role].en, ROLE_LABELS[role].bn)}
        </button>
      ))}
    </div>
  );

  const storageNote = (
    <p className="text-xs text-[var(--ink-muted)]">
      {dbMode === 'api'
        ? t('Your account is saved on the server.', 'আপনার অ্যাকাউন্ট সার্ভারে সংরক্ষিত থাকে।')
        : t(
            'No server is connected, so accounts stay in this browser only and need no password.',
            'সার্ভার নেই, তাই অ্যাকাউন্ট শুধু এই ব্রাউজারে থাকে। পাসওয়ার্ড লাগে না।'
          )}
    </p>
  );

  const handle = normalizeCleanHandle(actor.handle);
  const professionLabel = getProfessionLabel(actor.professionKind, isBn);

  return (
    <div className="mx-auto w-full max-w-[920px] space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={onGoHome}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
        {t('Back to home', 'হোমে ফিরে যান')}
      </button>

      {isVisitor ? (
        <div className="mx-auto w-full max-w-[440px] space-y-5">
          <div>
            <h1 className="font-display text-2xl text-[var(--ink-primary)] sm:text-3xl">
              {tab === 'register'
                ? t('Create your account', 'নতুন অ্যাকাউন্ট খুলুন')
                : t('Sign in to How Life Evolves', 'প্রাণ কীভাবে বদলায়-এ সাইন ইন')}
            </h1>
            <p className="mt-1.5 text-[13px] text-[var(--ink-secondary)]">
              {tab === 'register'
                ? t('Save your reading progress, post and comment in the community.', 'পড়ার অগ্রগতি সেভ করুন, কমিউনিটিতে পোস্ট ও মন্তব্য করুন।')
                : t('Pick up your books where you left them.', 'যেখানে পড়া থেমেছিল, সেখান থেকে শুরু করুন।')}
            </p>
          </div>

          <div className="surface-card space-y-5 rounded-[16px] p-5 sm:p-6">
            {/* Sign in | Create account */}
            <div role="tablist" className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--bg-raised)] p-1">
              {(
                [
                  ['login', t('Sign in', 'সাইন ইন')],
                  ['register', t('Create account', 'অ্যাকাউন্ট খুলুন')],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => switchTab(id)}
                  className="h-8 rounded-[7px] text-[13px] font-medium transition-colors"
                  style={
                    tab === id
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-sm)' }
                      : { color: 'var(--ink-muted)' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>

            {googleButton}
            {divider}

            {tab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <Field id="auth-email" label={t('Email', 'ইমেইল')}>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={INPUT}
                  />
                </Field>
                {dbMode === 'api' && (
                  <Field id="auth-password" label={t('Password', 'পাসওয়ার্ড')}>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={INPUT}
                    />
                  </Field>
                )}
                {errorMsg && <p role="alert" className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>}
                {submitButton(t('Sign in', 'সাইন ইন'))}
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <Field id="auth-name" label={t('Name', 'নাম')}>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('e.g. Rafi Ahmed', 'যেমন: রাফি আহমেদ')}
                    className={INPUT}
                  />
                </Field>
                <Field id="auth-email" label={t('Email', 'ইমেইল')}>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={INPUT}
                  />
                </Field>
                {dbMode === 'api' && (
                  <Field id="auth-password" label={t('Password', 'পাসওয়ার্ড')} hint={t('At least 8 characters', 'কমপক্ষে ৮ অক্ষর')}>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={INPUT}
                    />
                  </Field>
                )}

                <fieldset className="space-y-1.5">
                  <legend className="mb-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    {t('What describes you best?', 'আপনার পরিচয় কোনটি?')}
                  </legend>
                  <div role="radiogroup" className="grid grid-cols-2 gap-2">
                    {SIGNUP_KINDS.map((opt) => {
                      const Icon = opt.icon;
                      const selected = professionKind === opt.kind;
                      return (
                        <button
                          key={opt.kind}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setProfessionKind(opt.kind);
                            setErrorMsg('');
                          }}
                          className="flex flex-col items-start gap-1 rounded-[10px] border p-3 text-left transition-colors"
                          style={
                            selected
                              ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' }
                              : { borderColor: 'var(--hairline-strong)' }
                          }
                        >
                          <Icon
                            className="h-4 w-4"
                            strokeWidth={1.7}
                            style={{ color: selected ? 'var(--accent-ink)' : 'var(--ink-secondary)' }}
                          />
                          <span
                            className="text-[13px] font-medium"
                            style={{ color: selected ? 'var(--accent-ink)' : 'var(--ink-primary)' }}
                          >
                            {t(opt.en, opt.bn)}
                          </span>
                          <span className="text-[11.5px] leading-snug text-[var(--ink-muted)]">{t(opt.hintEn, opt.hintBn)}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {errorMsg && <p role="alert" className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>}
                {submitButton(t('Create account', 'অ্যাকাউন্ট খুলুন'))}
              </form>
            )}
          </div>

          <div className="space-y-3 px-1">
            {storageNote}
            {demoSwitch}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Signed-in header */}
          <div className="surface-card flex flex-wrap items-center gap-4 rounded-[16px] p-5">
            {actor.avatarUrl ? (
              <img src={actor.avatarUrl} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xl font-semibold text-[var(--accent-ink)]">
                {(actor.name.trim()[0] ?? '?').toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-xl text-[var(--ink-primary)] sm:text-2xl">{actor.name}</h1>
              <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                {[handle ? `@${handle}` : null, t(ROLE_LABELS[actor.role].en, ROLE_LABELS[actor.role].bn), professionLabel || null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => onOpenProfile(handle)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <User className="h-3.5 w-3.5" strokeWidth={1.7} />
                  {handle ? t('View profile', 'প্রোফাইল দেখুন') : t('Set up profile', 'প্রোফাইল সেটআপ')}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  logout();
                  setTab('login');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-raised)]"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                {t('Sign out', 'সাইন আউট')}
              </button>
            </div>
          </div>

          {/* Study tracker */}
          <div className="surface-card space-y-4 rounded-[16px] p-5 sm:p-6">
            <h2 className="text-[15px] font-medium text-[var(--ink-primary)]">{t('Your reading', 'আপনার পড়া')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="surface-tonal rounded-[10px] p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{t('Total reading time', 'মোট পড়ার সময়')}</span>
                </div>
                <div className="mt-1 font-code text-lg font-medium text-[var(--ink-primary)]">
                  {formatReadingDuration(readingStats.totalSeconds, isBn)}
                </div>
              </div>
              <div className="surface-tonal rounded-[10px] p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{t('Chapters completed', 'অধ্যায় সম্পন্ন')}</span>
                </div>
                <div className="mt-1 font-code text-lg font-medium tabular-nums text-[var(--ink-primary)]">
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
                    className="rounded-[10px] border border-[var(--hairline)] p-3 text-left transition-colors hover:bg-[var(--bg-raised)]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--ink-primary)]">
                        {isBn ? track.title : track.englishTitle}
                      </span>
                      <span className="shrink-0 font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                        {done}/{list.length}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                    </div>
                  </button>
                );
              })}
            </div>

            {(actor.role === 'blogger' || actor.role === 'admin') && (
              <div className="flex flex-wrap gap-2 pt-1">
                {actor.role === 'blogger' && (
                  <button
                    type="button"
                    onClick={onOpenBlogger}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    {t('Open blogger studio', 'ব্লগার পেজ খুলুন')}
                  </button>
                )}
                {actor.role === 'admin' && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    {t('Open admin panel', 'অ্যাডমিন প্যানেল খুলুন')}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 px-1">
            {storageNote}
            {demoSwitch}
          </div>
        </div>
      )}

      {/* About the website and its creator */}
      <section
        aria-label={t('About the website and its creator', 'ওয়েবসাইট ও নির্মাতা পরিচিতি')}
        className="grid gap-4 border-t border-[var(--hairline)] pt-8 md:grid-cols-2"
      >
        <div className="surface-card space-y-3 rounded-[16px] p-5 sm:p-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
            <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{t('About this website', 'এই ওয়েবসাইট সম্পর্কে')}</span>
          </div>
          <h2 className="font-display text-lg text-[var(--ink-primary)] sm:text-xl">
            {t('How Life Evolves', 'প্রাণ কীভাবে বদলায়')}
          </h2>
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {t('Bilingual interactive biology and bioinformatics', 'বাংলা ও ইংরেজি ইন্টারেক্টিভ বিজ্ঞান মঞ্চ')}
          </p>
          <p className="prose-reading text-xs text-[var(--ink-secondary)] sm:text-[13.5px]">
            {isBn
              ? 'এই ওয়েবসাইটটি বিবর্তন, আণবিক জীববিজ্ঞান, কোষ জীববিজ্ঞান এবং বায়োইনফরমেটিক্স অ্যালগরিদমকে সহজভাবে ও হাতেকলমে শেখার জন্য তৈরি করা হয়েছে। চারটি পূর্ণাঙ্গ বইয়ে সাজানো ২৫টি অধ্যায়, ৩০টি লাইভ সিমুলেশন ল্যাব, বাংলা ও ইংরেজি প্রবন্ধ এবং কুইজের মাধ্যমে যেকোনো বয়স ও ব্যাকগ্রাউন্ডের পাঠক নিজেই পরীক্ষা করে বিজ্ঞান বুঝতে পারেন।'
              : 'How Life Evolves is an open-access bilingual learning platform built to make Evolutionary Biology, Molecular Biology, Cell Biology, and Bioinformatics algorithms deeply intuitive. Across 4 volumes and 25 chapters, readers explore live population simulations, DNA sequence alignment benches, 3D hominid comparisons, and clear bilingual essays.'}
          </p>
        </div>

        <div className="surface-card flex flex-col justify-between gap-4 rounded-[16px] p-5 sm:p-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
              <Info className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{t('About me', 'আমার সম্পর্কে (নির্মাতা)')}</span>
            </div>
            <div>
              <h2 className="font-display text-lg text-[var(--ink-primary)] sm:text-xl">Ahammed Zihad Khan</h2>
              <div className="mt-1 font-code text-[11px] text-[var(--accent-ink)]">
                {t(
                  'Computer Science · Machine Learning · Bioinformatics & Evolution',
                  'কম্পিউটার সায়েন্স · মেশিন লার্নিং · বায়োইনফরমেটিক্স ও বিবর্তন'
                )}
              </div>
            </div>
            <p className="prose-reading text-xs text-[var(--ink-secondary)] sm:text-[13.5px]">
              {isBn
                ? 'আমি আহাম্মেদ জিহাদ খান। কম্পিউটেশনাল সায়েন্স, মেশিন লার্নিং ও প্রাণবিজ্ঞানের মেলবন্ধনে তৈরি দৃশ্যমান ও ইন্টারেক্টিভ শিক্ষা-সরঞ্জাম নিয়ে কাজ করি। বাংলা ভাষাভাষী ও আন্তর্জাতিক শিক্ষার্থীদের কাছে আধুনিক বিবর্তন এবং জিনোমিক্স অ্যালগরিদমকে মুখস্থ করার বদলে সরাসরি অনুভব করার উপযোগী করে তোলাই এই প্রকল্পের মূল লক্ষ্য।'
                : 'I am Ahammed Zihad Khan, working at the intersection of Computer Science, Machine Learning, Bioinformatics, and Evolutionary Biology. I designed this platform so learners in both Bangla and English can experiment directly with natural selection, genetic drift, phylogenetic trees, and sequence algorithms rather than just reading static formulas.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-2">
            <a
              href="https://github.com/ahammedzihadkhan"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:border-[var(--accent)]"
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
