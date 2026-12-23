import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Globe,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  INTEREST_OPTIONS,
  LEARNER_LEVEL_OPTIONS,
  PROFESSION_KIND_OPTIONS,
  normalizeCleanHandle,
  type LearnerLevel,
  type ProfessionKind,
} from '../types/profile';
import type { Language } from '../types/textbook';
import { MisconceptionPlacementPanel } from './MisconceptionPlacementPanel';

interface OnboardingViewProps {
  onComplete: (handle: string) => void;
  onGoAuth: () => void;
  onGoHome: () => void;
  onOpenMyths?: () => void;
  onSelectRoadmap?: (roadmapId: string) => void;
}

const TOTAL_STEPS = 5;

export function OnboardingView({
  onComplete,
  onGoAuth,
  onGoHome,
  onOpenMyths,
  onSelectRoadmap,
}: OnboardingViewProps) {
  const { lang, setLang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, updateMyProfile } = useAuth();

  const initialHandle = normalizeCleanHandle(actor.handle);
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(
    actor.role !== 'visitor' && actor.name ? actor.name : ''
  );
  const [handle, setHandle] = useState(initialHandle);
  const [bio, setBio] = useState(actor.bio ?? '');
  const [professionKind, setProfessionKind] = useState<ProfessionKind>(
    actor.professionKind ?? 'curious_learner'
  );
  const [professionTitle, setProfessionTitle] = useState(actor.professionTitle ?? '');
  const [institution, setInstitution] = useState(actor.institution ?? '');
  const [field, setField] = useState(actor.field ?? '');
  const [interests, setInterests] = useState<string[]>(
    actor.interests && actor.interests.length > 0 ? actor.interests : ['evolution']
  );
  const [preferredLang, setPreferredLang] = useState<Language>(actor.preferredLang ?? lang);
  const [learnerLevel, setLearnerLevel] = useState<LearnerLevel>(
    actor.learnerLevel ?? 'beginner'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (actor.role === 'visitor') {
    return (
      <div className="mx-auto w-full max-w-[640px] px-4 py-12">
        <div className="surface-card rounded-[16px] p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles className="h-6 w-6" strokeWidth={1.7} />
          </div>
          <h1 className="font-display text-2xl text-[var(--ink-primary)]">
            {isBn ? 'প্রোফাইল সাজাতে সাইন ইন করুন' : 'Sign in to set up your profile'}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'আপনার অনন্য @handle, পেশা, আগ্রহ ও পড়ার স্তর সংরক্ষণ করতে প্রথমে একটি অ্যাকাউন্টে প্রবেশ করুন।'
              : 'Sign in or create an account first to choose your unique @handle, profession, interests, and learning level.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onGoAuth}
              className="btn-transition inline-flex h-10 items-center gap-2 rounded-[10px] px-5 text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{isBn ? 'সাইন ইন পাতায় যান' : 'Go to Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="btn-transition inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-4 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <span>{isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const toggleInterest = (val: string) => {
    setInterests((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const validateCurrentStep = (): boolean => {
    setErrorMsg('');
    if (step === 1) {
      const clean = normalizeCleanHandle(handle);
      if (!displayName.trim()) {
        setErrorMsg(isBn ? 'দয়া করে আপনার নাম লিখুন।' : 'Please enter your display name.');
        return false;
      }
      if (clean.length < 3 || clean.length > 30) {
        setErrorMsg(
          isBn
            ? 'হ্যান্ডেল অবশ্যই ৩ থেকে ৩০ অক্ষরের মধ্যে হতে হবে (a-z, 0-9, _, -, .)।'
            : 'Handle must be 3 to 30 characters (letters, numbers, underscore, dot, or hyphen).'
        );
        return false;
      }
      if (bio.length > 500) {
        setErrorMsg(isBn ? 'পরিচিতি সর্বোচ্চ ৫০০ অক্ষরের হতে পারবে।' : 'Bio must be 500 characters or fewer.');
        return false;
      }
      setHandle(clean);
    }
    if (step === 3 && interests.length === 0) {
      setErrorMsg(
        isBn
          ? 'অন্তত একটি আগ্রহের বিষয় নির্বাচন করুন।'
          : 'Please choose at least one topic of interest.'
      );
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleBack = () => {
    setErrorMsg('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;
    const cleanHandle = normalizeCleanHandle(handle);
    if (cleanHandle.length < 3) {
      setStep(1);
      setErrorMsg(
        isBn
          ? 'দয়া করে কমপক্ষে ৩ অক্ষরের একটি @handle নির্বাচন করুন।'
          : 'Please choose a valid @handle (at least 3 characters).'
      );
      return;
    }

    setIsSaving(true);
    setErrorMsg('');
    try {
      const res = await updateMyProfile({
        display_name: displayName.trim(),
        handle: cleanHandle,
        bio: bio.trim().slice(0, 500),
        profession_kind: professionKind,
        profession_title: professionTitle.trim() || null,
        institution: institution.trim() || null,
        field: field.trim() || null,
        interests,
        preferred_lang: preferredLang,
        learner_level: learnerLevel,
      });

      if (!res.ok) {
        setErrorMsg(
          res.error ??
            (isBn ? 'প্রোফাইল সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।' : 'Could not save profile. Please try again.')
        );
        return;
      }

      setLang(preferredLang);
      const targetHandle = normalizeCleanHandle(res.profile?.handle) || cleanHandle;
      onComplete(targetHandle);
    } finally {
      setIsSaving(false);
    }
  };

  const stepMeta = [
    {
      num: 1,
      icon: AtSign,
      en: 'Identity',
      bn: 'পরিচিতি',
    },
    {
      num: 2,
      icon: Briefcase,
      en: 'Profession',
      bn: 'পেশা',
    },
    {
      num: 3,
      icon: Sparkles,
      en: 'Interests',
      bn: 'আগ্রহ',
    },
    {
      num: 4,
      icon: GraduationCap,
      en: 'Language & Level',
      bn: 'ভাষা ও স্তর',
    },
    {
      num: 5,
      icon: Compass,
      en: 'Placement (Optional)',
      bn: 'কুইজ (ঐচ্ছিক)',
    },
  ];

  const pct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div className="mx-auto w-full max-w-[740px] px-3 py-6 sm:px-6 sm:py-10 space-y-6">
      <div className="space-y-2 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-ink)]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{isBn ? 'স্বাগতম, প্রোফাইল তৈরি করুন' : 'Welcome! Set up your profile'}</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
          {isBn ? 'আপনার শেখার অভিজ্ঞতা সাজান' : 'Personalize your learning profile'}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
          {isBn
            ? 'কয়েকটি ধাপে আপনার অনন্য হ্যান্ডেল, পেশা ও পড়ার স্তর বেছে নিন।'
            : 'Take a minute to choose your handle, profession, topics, and preferred reading level.'}
        </p>
      </div>

      {/* Step Indicator */}
      <div className="surface-card rounded-[14px] p-4 space-y-3">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {stepMeta.map((item) => {
            const Icon = item.icon;
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num <= step) {
                    setErrorMsg('');
                    setStep(item.num);
                  }
                }}
                className="btn-transition flex flex-col items-center gap-1.5 rounded-[10px] px-2 py-2 text-center"
                style={
                  active
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                    : completed
                      ? { color: 'var(--semantic-pos)' }
                      : { color: 'var(--ink-muted)' }
                }
              >
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-full border"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }
                      : completed
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--accent)',
                            color: 'var(--accent-ink)',
                          }
                        : {
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--hairline)',
                          }
                  }
                >
                  {completed ? (
                    <Check className="h-4 w-4" strokeWidth={2.2} />
                  ) : (
                    <Icon className="h-4 w-4" strokeWidth={1.7} />
                  )}
                </div>
                <span className="sr-only text-[11px] font-medium sm:not-sr-only">
                  {isBn ? item.bn : item.en}
                </span>
              </button>
            );
          })}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
          <div
            className="h-full rounded-full"
            style={{
              width: `${pct}%`,
              backgroundColor: 'var(--accent)',
              transition: 'width 240ms var(--ease-ui)',
            }}
          />
        </div>
      </div>

      {/* Main Wizard Form */}
      <form onSubmit={handleSubmit} className="surface-card rounded-[16px] p-5 sm:p-7 space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <div className="border-b border-[var(--hairline)] pb-3">
              <h2 className="font-display text-xl text-[var(--ink-primary)]">
                {isBn ? 'ধাপ ১: আপনার নাম ও @handle' : 'Step 1: Choose your name & @handle'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'আপনার প্রোফাইল লিংক হবে /u/handle।'
                  : 'Your public profile URL will be /u/handle.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'প্রদর্শনের নাম (Display Name)' : 'Display Name'}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isBn ? 'যেমন: ড. আনিকা রহমান' : 'e.g., Dr. Anika Rahman'}
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'অনন্য ইউজার হ্যান্ডেল (@handle)' : 'Unique @handle'}
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-sm font-medium text-[var(--ink-muted)]">
                  @
                </span>
                <input
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => setHandle(normalizeCleanHandle(e.target.value))}
                  placeholder={isBn ? 'anika_genomics' : 'anika_genomics'}
                  className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] pl-8 pr-3 font-code text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
                />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {isBn
                  ? `প্রোফাইল ঠিকানা: /u/${handle || 'your_handle'}`
                  : `Profile URL: /u/${handle || 'your_handle'}`}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)' : 'Short Bio (optional)'}
                </label>
                <span className="font-code text-[11px] text-[var(--ink-muted)]">
                  {bio.length}/500
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={
                  isBn
                    ? 'আপনি কী শিখছেন বা গবেষণা করছেন, সংক্ষেপে লিখুন।'
                    : 'Share a sentence about what you study, research, or find fascinating about life.'
                }
                className="w-full rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="border-b border-[var(--hairline)] pb-3">
              <h2 className="font-display text-xl text-[var(--ink-primary)]">
                {isBn ? 'ধাপ ২: আপনার পেশা ও প্রতিষ্ঠান' : 'Step 2: Your profession & affiliation'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'এটি আপনার প্রোফাইল কার্ডে দেখানো হবে।'
                  : 'This appears in the profession block on your profile.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পেশার ধরন' : 'Profession Category'}
              </label>
              <select
                value={professionKind}
                onChange={(e) => setProfessionKind(e.target.value as ProfessionKind)}
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
              >
                {PROFESSION_KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isBn ? opt.labelBn : opt.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পদবি বা বিশেষ পরিচয় (মুক্ত লেখা)' : 'Profession Title (free text)'}
              </label>
              <input
                type="text"
                value={professionTitle}
                onChange={(e) => setProfessionTitle(e.target.value)}
                placeholder={
                  isBn
                    ? 'যেমন: বিবর্তনমূলক জীববিজ্ঞানে পিএইচডি গবেষক'
                    : 'e.g., Computational Genomics Researcher'
                }
                className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'প্রতিষ্ঠান / বিশ্ববিদ্যালয় (ঐচ্ছিক)' : 'Institution (optional)'}
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder={isBn ? 'যেমন: ঢাকা বিশ্ববিদ্যালয়' : 'e.g., University of Dhaka'}
                  className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'গবেষণা বা অধ্যয়নের ক্ষেত্র (ঐচ্ছিক)' : 'Field of Study (optional)'}
                </label>
                <input
                  type="text"
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  placeholder={isBn ? 'যেমন: জনসংখ্যা জেনেটিক্স' : 'e.g., Population Genetics'}
                  className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="border-b border-[var(--hairline)] pb-3">
              <h2 className="font-display text-xl text-[var(--ink-primary)]">
                {isBn ? 'ধাপ ৩: আপনার আগ্রহের বিষয়সমূহ' : 'Step 3: Pick your interests'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'একাধিক বিষয় নির্বাচন করতে পারেন।'
                  : 'Select one or more topics you want to explore.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {INTEREST_OPTIONS.map((opt) => {
                const selected = interests.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleInterest(opt.value)}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-medium"
                    style={
                      selected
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
                    {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.2} />}
                    <span>{isBn ? opt.labelBn : opt.labelEn}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              {isBn
                ? `নির্বাচিত: ${interests.length}টি বিষয়`
                : `Selected: ${interests.length} topic${interests.length === 1 ? '' : 's'}`}
            </p>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="border-b border-[var(--hairline)] pb-3">
              <h2 className="font-display text-xl text-[var(--ink-primary)]">
                {isBn ? 'ধাপ ৪: ভাষা ও শেখার স্তর' : 'Step 4: Language & learner level'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'পরবর্তীতে যেকোনো সময় প্রোফাইল বা টপবার থেকে পরিবর্তন করা যাবে।'
                  : 'You can change these anytime from your profile or the top bar.'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                <Globe className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>{isBn ? 'পছন্দের ভাষা' : 'Preferred Language'}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { value: 'en' as const, label: 'English (EN)', sub: 'Standard academic English' },
                    { value: 'bn' as const, label: 'বাংলা (BN)', sub: 'সহজ বাংলা বিজ্ঞান পাঠ' },
                  ] as const
                ).map((item) => {
                  const active = preferredLang === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setPreferredLang(item.value);
                        setLang(item.value);
                      }}
                      className="btn-transition rounded-[12px] border p-3.5 text-left"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent)',
                            }
                          : {
                              backgroundColor: 'var(--bg-raised)',
                              borderColor: 'var(--hairline)',
                            }
                      }
                    >
                      <div className="text-sm font-medium text-[var(--ink-primary)]">
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {item.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                <GraduationCap className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>{isBn ? 'শেখার স্তর (Learner Level)' : 'Learner Level'}</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {LEARNER_LEVEL_OPTIONS.map((opt) => {
                  const active = learnerLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLearnerLevel(opt.value)}
                      className="btn-transition rounded-[12px] border p-3.5 text-left space-y-1"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent)',
                            }
                          : {
                              backgroundColor: 'var(--bg-raised)',
                              borderColor: 'var(--hairline)',
                            }
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[var(--ink-primary)]">
                          {isBn ? opt.labelBn : opt.labelEn}
                        </span>
                        {active && (
                          <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" strokeWidth={2} />
                        )}
                      </div>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {isBn ? opt.descBn : opt.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="border-b border-[var(--hairline)] pb-3">
              <h2 className="font-display text-xl text-[var(--ink-primary)]">
                {isBn
                  ? 'ধাপ ৫: ঐচ্ছিক ভুল ধারণা যাচাই ও প্লেসমেন্ট কুইজ'
                  : 'Step 5: Optional misconception check & placement quiz'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'এটি এড়িয়ে সরাসরি প্রোফাইলে যেতে পারেন, অথবা নিজের সেরা রোডম্যাপ খুঁজে নিতে পারেন।'
                  : 'Skip straight to your profile, or take this quick diagnostic to pick your ideal starting roadmap.'}
              </p>
            </div>
            <MisconceptionPlacementPanel
              compact
              onOpenMyths={() => onOpenMyths?.()}
              onSelectRoadmap={(roadmapId) => {
                if (onSelectRoadmap) {
                  onSelectRoadmap(roadmapId);
                }
              }}
              onLevelRecommended={(level) => {
                setLearnerLevel(level);
              }}
            />
          </div>
        )}

        {errorMsg && (
          <div className="rounded-[8px] border border-[var(--semantic-neg)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-xs text-[var(--semantic-neg)]">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-4 text-xs sm:text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
              <span>{isBn ? 'পূর্ববর্তী' : 'Back'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoHome}
              className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <span>{isBn ? 'পরে করব' : 'Skip for now'}</span>
            </button>
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[10px] px-5 text-xs sm:text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{isBn ? 'পরবর্তী ধাপ' : 'Continue'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSaving}
              className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[10px] px-5 text-xs sm:text-sm font-medium disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
              <span>
                {isSaving
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Saving...'
                  : isBn
                    ? 'প্রোফাইল সম্পন্ন করুন'
                    : 'Finish & Open Profile'}
              </span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
