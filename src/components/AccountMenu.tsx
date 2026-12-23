import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  LogIn,
  LogOut,
  Minus,
  Moon,
  PenTool,
  Plus,
  Shield,
  SlidersHorizontal,
  Sun,
  User,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { DepthMode } from '../types/textbook';
import type { AppViewMode } from '../utils/router';
import { VoiceReaderBar } from './VoiceReaderBar';

type Panel = 'main' | 'display' | 'voice';

interface AccountMenuProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  onSetFontSize: (next: number) => void;
  graphicsScale: number;
  onSetGraphicsScale: (next: number) => void;
  depthMode: DepthMode;
  onSetDepthMode: (mode: DepthMode) => void;
  activeView: AppViewMode;
  onOpenAccount: () => void;
  onOpenProfile?: (handle: string) => void;
  onOpenBlogger: () => void;
  onOpenAdmin: () => void;
}

const DEPTHS = [
  { id: 'beginner', en: 'Beginner', bn: 'নতুন শিক্ষার্থী' },
  { id: 'student', en: 'Student', bn: 'শিক্ষার্থী' },
  { id: 'researcher', en: 'Researcher', bn: 'গবেষক' },
] as const;

/** Facebook-style account button: profile card on top, every setting in one menu with sub-pages. */
export function AccountMenu({
  theme,
  onToggleTheme,
  fontSize,
  onChangeFontSize,
  onSetFontSize,
  graphicsScale,
  onSetGraphicsScale,
  depthMode,
  onSetDepthMode,
  activeView,
  onOpenAccount,
  onOpenProfile,
  onOpenBlogger,
  onOpenAdmin,
}: AccountMenuProps) {
  const { lang } = useLanguage();
  const { actor, logout } = useAuth();
  const [panel, setPanel] = useState<Panel | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const open = panel !== null;
  const isBn = lang === 'bn';
  const t = (en: string, bn: string) => (isBn ? bn : en);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setPanel(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(null);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const isVisitor = actor.role === 'visitor';
  const canAdmin = actor.role === 'admin' || (actor.role as string) === 'reviewer';
  const handle = (actor.handle ?? '').trim().replace(/^@+/, '').toLowerCase();
  const isDark = theme === 'dark';
  const depthLabel = DEPTHS.find((d) => d.id === depthMode);

  const go = (action: () => void) => {
    setPanel(null);
    action();
  };
  // An empty handle sends the user to profile setup (handleOpenProfile in App does that).
  const openOwnProfile = () =>
    go(() => (onOpenProfile ? onOpenProfile(handle) : onOpenAccount()));

  const avatar = (sizeClass: string) =>
    actor.avatarUrl && !isVisitor ? (
      <img src={actor.avatarUrl} alt="" className={`${sizeClass} shrink-0 rounded-full object-cover`} />
    ) : (
      <span
        className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]`}
      >
        {isVisitor ? (
          <User className="h-[55%] w-[55%]" strokeWidth={1.7} />
        ) : (
          (actor.name.trim()[0] ?? '?').toUpperCase()
        )}
      </span>
    );

  const mainPanel = (
    <>
      {/* Profile card */}
      <button
        type="button"
        onClick={isVisitor ? () => go(onOpenAccount) : openOwnProfile}
        className="btn-transition mb-1.5 flex w-full items-center gap-3 rounded-[12px] border border-[var(--hairline)] p-2.5 text-left hover:bg-[var(--bg-raised)]"
        style={{ boxShadow: 'var(--shadow-sm)' }}
      >
        {avatar('h-11 w-11 text-base')}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-[var(--ink-primary)]">
            {isVisitor ? t('Sign in or create an account', 'সাইন ইন বা অ্যাকাউন্ট খুলুন') : actor.name}
          </span>
          <span className="block truncate text-xs text-[var(--ink-muted)]">
            {isVisitor
              ? t('Save progress, post and comment', 'অগ্রগতি সেভ, পোস্ট ও মন্তব্য করুন')
              : handle
                ? `@${handle} · ${t('See your profile', 'প্রোফাইল দেখুন')}`
                : t('Finish setting up your profile', 'প্রোফাইল সেটআপ শেষ করুন')}
          </span>
        </span>
        {isVisitor && <LogIn className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />}
      </button>

      <MenuRow
        icon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.7} />}
        label={t('Display & reading', 'ডিসপ্লে ও পড়া')}
        hint={`${t('Text', 'লেখা')} ${fontSize}px · ${t('Graphics', 'গ্রাফিক্স')} ${Math.round(graphicsScale * 100)}% · ${depthLabel ? t(depthLabel.en, depthLabel.bn) : depthMode}`}
        onClick={() => setPanel('display')}
        trailing={<ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.8} />}
      />
      <MenuRow
        icon={<Volume2 className="h-4 w-4" strokeWidth={1.7} />}
        label={t('Read aloud', 'পড়ে শোনাও')}
        hint={t('Listen to text in English or Bangla', 'ইংরেজি বা বাংলায় লেখা শুনুন')}
        onClick={() => setPanel('voice')}
        trailing={<ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.8} />}
      />
      <MenuRow
        icon={isDark ? <Moon className="h-4 w-4" strokeWidth={1.7} /> : <Sun className="h-4 w-4" strokeWidth={1.7} />}
        label={t('Dark mode', 'ডার্ক মোড')}
        onClick={onToggleTheme}
        role="switch"
        checked={isDark}
        trailing={<Switch on={isDark} />}
      />

      {!isVisitor && (
        <>
          <div className="mx-2 my-1.5 border-t border-[var(--hairline)]" />
          <MenuRow
            icon={<PenTool className="h-4 w-4" strokeWidth={1.7} />}
            label={t('Write a blog', 'ব্লগ লিখুন')}
            current={activeView === 'blogger'}
            onClick={() => go(onOpenBlogger)}
          />
          {canAdmin && (
            <MenuRow
              icon={<Shield className="h-4 w-4" strokeWidth={1.7} />}
              label={t('Admin panel', 'অ্যাডমিন প্যানেল')}
              current={activeView === 'admin'}
              onClick={() => go(onOpenAdmin)}
            />
          )}
          <MenuRow
            icon={<LogOut className="h-4 w-4" strokeWidth={1.7} />}
            label={t('Log out', 'লগ আউট')}
            onClick={() => go(logout)}
          />
        </>
      )}
    </>
  );

  const displayPanel = (
    <>
      <PanelHeader title={t('Display & reading', 'ডিসপ্লে ও পড়া')} onBack={() => setPanel('main')} backLabel={t('Back', 'ফিরে যান')} />
      <div className="space-y-4 px-2 pb-2">
        <Section label={t('Theme', 'থিম')}>
          <Choices
            items={[
              { key: 'light', label: t('Light', 'হালকা'), active: !isDark, onClick: () => isDark && onToggleTheme() },
              { key: 'dark', label: t('Dark', 'ডার্ক'), active: isDark, onClick: () => !isDark && onToggleTheme() },
            ]}
          />
        </Section>

        <SizeControl
          label={t('Text size', 'লেখার আকার')}
          valueText={`${fontSize}px`}
          onDec={() => onChangeFontSize(-1)}
          onInc={() => onChangeFontSize(1)}
          decDisabled={fontSize <= 11}
          incDisabled={fontSize >= 22}
          decLabel={t('Decrease text size', 'লেখা ছোট করো')}
          incLabel={t('Increase text size', 'লেখা বড় করো')}
          range={{ min: 11, max: 22, step: 1, value: fontSize, onChange: onSetFontSize }}
          choices={[
            { val: 13, en: 'Compact', bn: 'ছোট' },
            { val: 15, en: 'Default', bn: 'স্বাভাবিক' },
            { val: 18, en: 'Large', bn: 'বড়' },
          ].map((p) => ({ key: String(p.val), label: t(p.en, p.bn), active: fontSize === p.val, onClick: () => onSetFontSize(p.val) }))}
        />

        <SizeControl
          label={t('Graphics & simulations', 'গ্রাফিক্স ও সিমুলেশন')}
          valueText={`${Math.round(graphicsScale * 100)}%`}
          onDec={() => onSetGraphicsScale(graphicsScale - 0.05)}
          onInc={() => onSetGraphicsScale(graphicsScale + 0.05)}
          decDisabled={graphicsScale <= 0.65}
          incDisabled={graphicsScale >= 1.2}
          decLabel={t('Shrink graphics', 'গ্রাফিক্স ছোট করো')}
          incLabel={t('Enlarge graphics', 'গ্রাফিক্স বড় করো')}
          range={{ min: 0.65, max: 1.2, step: 0.05, value: graphicsScale, onChange: onSetGraphicsScale }}
          choices={[
            { val: 0.7, en: 'Compact 70%', bn: 'ছোট ৭০%' },
            { val: 0.85, en: 'Default 85%', bn: 'স্বাভাবিক ৮৫%' },
            { val: 1, en: 'Full 100%', bn: 'বড় ১০০%' },
          ].map((p) => ({ key: String(p.val), label: t(p.en, p.bn), active: Math.abs(graphicsScale - p.val) < 0.01, onClick: () => onSetGraphicsScale(p.val) }))}
        />

        <Section label={t('Reading depth', 'পাঠের গভীরতা')}>
          <Choices
            items={DEPTHS.map((d) => ({ key: d.id, label: t(d.en, d.bn), active: depthMode === d.id, onClick: () => onSetDepthMode(d.id) }))}
          />
        </Section>

        <button
          type="button"
          onClick={() => {
            onSetFontSize(15);
            onSetGraphicsScale(0.85);
          }}
          className="btn-transition w-full rounded-[8px] border border-[var(--hairline)] py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
        >
          {t('Reset sizes to default', 'আকার ডিফল্টে ফেরাও')}
        </button>
      </div>
    </>
  );

  const voicePanel = (
    <>
      <PanelHeader title={t('Read aloud', 'পড়ে শোনাও')} onBack={() => setPanel('main')} backLabel={t('Back', 'ফিরে যান')} />
      <div className="px-1 pb-1">
        <VoiceReaderBar variant="panel" sourceId="topbar-voice-studio" defaultVoiceLang={isBn ? 'bn' : 'en'} />
      </div>
    </>
  );

  const highlighted = open || activeView === 'profile' || activeView === 'auth';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setPanel(open ? null : 'main')}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t('Account and settings', 'অ্যাকাউন্ট ও সেটিংস')}
        className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-full sm:h-9 sm:w-9"
        style={{ boxShadow: highlighted ? '0 0 0 2px var(--accent)' : '0 0 0 1px var(--hairline-strong)' }}
      >
        {avatar('h-full w-full text-xs sm:text-sm')}
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[var(--bg-card)] bg-[var(--bg-raised)] text-[var(--ink-secondary)]"
        >
          <ChevronDown className="h-2.5 w-2.5" strokeWidth={2.6} />
        </span>
        {!open && (
          <span role="tooltip" className="nav-tooltip nav-tooltip-right">
            {t('Account & settings', 'অ্যাকাউন্ট ও সেটিংস')}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('Account and settings', 'অ্যাকাউন্ট ও সেটিংস')}
          className="surface-card fixed inset-x-3 top-[54px] z-50 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-[14px] p-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-[340px]"
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          {panel === 'main' ? mainPanel : panel === 'display' ? displayPanel : voicePanel}
        </div>
      )}
    </div>
  );
}

function MenuRow({
  icon,
  label,
  hint,
  onClick,
  trailing,
  current,
  role,
  checked,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  trailing?: ReactNode;
  current?: boolean;
  role?: 'switch';
  checked?: boolean;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role ? checked : undefined}
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className="btn-transition flex w-full items-center gap-3 rounded-[10px] px-2 py-2 text-left hover:bg-[var(--bg-raised)]"
    >
      <span
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border"
        style={
          current
            ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--on-accent)' }
            : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline-strong)', color: 'var(--ink-primary)' }
        }
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium text-[var(--ink-primary)]">{label}</span>
        {hint && <span className="block truncate text-[11.5px] text-[var(--ink-muted)]">{hint}</span>}
      </span>
      {trailing}
    </button>
  );
}

function Switch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors"
      style={{ backgroundColor: on ? 'var(--accent)' : 'var(--hairline-strong)' }}
    >
      <span
        className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] duration-150"
        style={{ left: on ? 18 : 2 }}
      />
    </span>
  );
}

function PanelHeader({ title, onBack, backLabel }: { title: string; onBack: () => void; backLabel: string }) {
  return (
    <div className="mb-2 flex items-center gap-2 px-1 pt-0.5">
      <button
        type="button"
        onClick={onBack}
        aria-label={backLabel}
        className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
      </button>
      <span className="text-[15px] font-semibold text-[var(--ink-primary)]">{title}</span>
    </div>
  );
}

function Section({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--ink-secondary)]">{label}</span>
        {value}
      </div>
      {children}
    </div>
  );
}

type ChoiceItem = { key: string; label: string; active: boolean; onClick: () => void };

function Choices({ items }: { items: ChoiceItem[] }) {
  return (
    <div className="flex gap-1.5">
      {items.map((i) => (
        <button
          key={i.key}
          type="button"
          onClick={i.onClick}
          aria-pressed={i.active}
          className="btn-transition flex-1 rounded-[8px] border py-1.5 text-[11.5px] font-medium"
          style={
            i.active
              ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-ink)' }
              : { borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }
          }
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

function SizeControl({
  label,
  valueText,
  onDec,
  onInc,
  decDisabled,
  incDisabled,
  decLabel,
  incLabel,
  range,
  choices,
}: {
  label: string;
  valueText: string;
  onDec: () => void;
  onInc: () => void;
  decDisabled: boolean;
  incDisabled: boolean;
  decLabel: string;
  incLabel: string;
  range: { min: number; max: number; step: number; value: number; onChange: (next: number) => void };
  choices: ChoiceItem[];
}) {
  const stepBtn = 'flex h-6 w-6 items-center justify-center rounded border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35';
  return (
    <Section
      label={label}
      value={
        <div className="flex items-center gap-1">
          <button type="button" onClick={onDec} disabled={decDisabled} aria-label={decLabel} className={stepBtn}>
            <Minus className="h-3 w-3" strokeWidth={1.7} />
          </button>
          <span className="w-11 text-center font-code text-xs tabular-nums text-[var(--ink-primary)]">{valueText}</span>
          <button type="button" onClick={onInc} disabled={incDisabled} aria-label={incLabel} className={stepBtn}>
            <Plus className="h-3 w-3" strokeWidth={1.7} />
          </button>
        </div>
      }
    >
      <input
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={range.value}
        aria-label={label}
        onChange={(e) => range.onChange(Number(e.target.value))}
        className="w-full"
      />
      <Choices items={choices} />
    </Section>
  );
}
