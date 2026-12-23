import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  Loader2,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  voiceController,
  type VoiceEngineMode,
  type VoiceStateSnapshot,
} from '../utils/banglaTtsEngine';

interface VoiceReaderBarProps {
  sourceId: string;
  variant?: 'inline' | 'panel';
  getTextBn?: () => Promise<string> | string;
  getTextEn?: () => Promise<string> | string;
  defaultVoiceLang?: 'bn' | 'en';
}

const DEFAULT_CUSTOM_BN =
  'প্রাকৃতিক নির্বাচনের মাধ্যমে পৃথিবীতে প্রজাতির বিবর্তন ঘটে। মানুষ ও শিম্পাঞ্জি প্রায় ৬৫ লাখ বছর আগের এক সাধারণ পূর্বপুরুষ থেকে দুটি আলাদা শাখায় বিভক্ত হয়েছে।';

const DEFAULT_CUSTOM_EN =
  'Species evolve on Earth through natural selection. Humans and chimpanzees diverged into two separate branches from a shared ancestor about 6.5 million years ago.';

const BANGLA_VOICE_SAMPLES = [
  {
    labelEn: 'Natural Selection',
    labelBn: 'প্রাকৃতিক নির্বাচন',
    text: 'প্রাকৃতিক নির্বাচনের মাধ্যমে পরিবেশের সাথে সবচেয়ে মানানসই বৈশিষ্ট্যগুলো টিকে থাকে এবং পরবর্তী প্রজন্মে ছড়িয়ে পড়ে।',
  },
  {
    labelEn: 'Human-Chimp Tree',
    labelBn: 'মানুষ ও শিম্পাঞ্জি',
    text: 'মানুষ শিম্পাঞ্জি থেকে আসেনি; বরং উভয়ই প্রায় ৬৫ লাখ বছর আগের এক বিলুপ্ত সাধারণ পূর্বপুরুষ থেকে দুটি আলাদা শাখায় এসেছে।',
  },
  {
    labelEn: 'Lenski 75k LTEE',
    labelBn: 'লেনস্কির পরীক্ষা',
    text: '১৯৮৮ সাল থেকে ৭৫,০০০ প্রজন্ম ধরে E. coli ব্যাকটেরিয়ার বিবর্তন সরাসরি ল্যাবরেটরিতে পর্যবেক্ষণ করা হয়েছে।',
  },
];

const ENGLISH_VOICE_SAMPLES = [
  {
    labelEn: 'Natural Selection',
    labelBn: 'প্রাকৃতিক নির্বাচন',
    text: 'Through natural selection, traits best matched to the environment survive more often and spread across future generations.',
  },
  {
    labelEn: 'Human-Chimp Tree',
    labelBn: 'মানুষ ও শিম্পাঞ্জি',
    text: 'Humans did not evolve from chimpanzees; both lineages split from a shared extinct ancestor around 6.5 million years ago.',
  },
  {
    labelEn: 'Lenski 75k LTEE',
    labelBn: 'লেনস্কির পরীক্ষা',
    text: 'Since 1988, Richard Lenski and colleagues have observed E. coli evolving across more than 75,000 generations in the laboratory.',
  },
];

export function VoiceReaderBar({
  sourceId,
  variant = 'inline',
  getTextBn,
  getTextEn,
  defaultVoiceLang,
}: VoiceReaderBarProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const effectiveDefaultLang: 'bn' | 'en' = defaultVoiceLang ?? (isBn ? 'bn' : 'en');

  const [state, setState] = useState<VoiceStateSnapshot>(() => voiceController.getState());
  const [voiceLang, setVoiceLang] = useState<'bn' | 'en'>(effectiveDefaultLang);
  const [studioOpen, setStudioOpen] = useState(false);
  const [customText, setCustomText] = useState(
    effectiveDefaultLang === 'bn' ? DEFAULT_CUSTOM_BN : DEFAULT_CUSTOM_EN
  );
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return voiceController.subscribe((snap) => setState(snap));
  }, []);

  useEffect(() => {
    setVoiceLang(effectiveDefaultLang);
    setCustomText((prev) => {
      if (prev === DEFAULT_CUSTOM_BN || prev === DEFAULT_CUSTOM_EN) {
        return effectiveDefaultLang === 'bn' ? DEFAULT_CUSTOM_BN : DEFAULT_CUSTOM_EN;
      }
      return prev;
    });
  }, [effectiveDefaultLang]);

  useEffect(() => {
    return () => {
      const cur = voiceController.getState();
      if (cur.sourceId === sourceId && cur.status !== 'idle') {
        voiceController.stop();
      }
    };
  }, [sourceId]);

  useEffect(() => {
    if (!studioOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setStudioOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [studioOpen]);

  const isThisSource = state.sourceId === sourceId;
  const isBusy =
    isThisSource &&
    (state.status === 'loading-model' ||
      state.status === 'synthesizing' ||
      state.status === 'playing' ||
      state.status === 'paused');

  const handleSpeakPage = async (targetLang = voiceLang) => {
    if (isThisSource && state.status === 'playing') {
      voiceController.pause();
      return;
    }
    if (isThisSource && state.status === 'paused') {
      voiceController.resume();
      return;
    }

    const resolver =
      targetLang === 'bn'
        ? getTextBn ?? getTextEn
        : getTextEn ?? getTextBn;
    const text = resolver ? await resolver() : customText;
    await voiceController.play({
      sourceId,
      text,
      lang: targetLang,
    });
  };

  const handleSpeakCustom = async () => {
    const trimmed = customText.trim();
    if (!trimmed) return;
    await voiceController.play({
      sourceId,
      text: trimmed,
      lang: voiceLang,
    });
  };

  const handleEngineSwitch = (nextEngine: VoiceEngineMode) => {
    voiceController.setEngine(nextEngine);
    if (isBusy) {
      voiceController.stop();
    }
  };

  const statusLabel = (() => {
    if (!isThisSource || state.status === 'idle') {
      return voiceLang === 'bn'
        ? isBn
          ? 'বাংলা AI ভয়েস'
          : 'Bangla AI Voice'
        : isBn
          ? 'ইংরেজি ভয়েস'
          : 'EN AI Voice';
    }
    if (state.status === 'loading-model') {
      return isBn
        ? `মডেল ${Math.round(state.modelProgress)}%`
        : `Model ${Math.round(state.modelProgress)}%`;
    }
    if (state.status === 'synthesizing') {
      return isBn ? 'ভয়েস তৈরি হচ্ছে...' : 'Synthesizing...';
    }
    if (state.status === 'playing') {
      return `${state.chunkIndex + 1}/${state.totalChunks}`;
    }
    if (state.status === 'paused') {
      return isBn ? 'চালিয়ে যাও' : 'Resume';
    }
    return isBn ? 'আবার চেষ্টা' : 'Retry Voice';
  })();

  const renderStudioBody = (showClose: boolean) => (
    <div className="space-y-3 text-xs">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--hairline)] pb-2">
        <div>
          <div className="font-medium text-[var(--ink-primary)]">
            {voiceLang === 'bn'
              ? isBn
                ? 'বাংলা টেক্সট-টু-ভয়েস AI মডেল'
                : 'Bangla Text-to-Voice AI Model'
              : isBn
                ? 'ইংরেজি টেক্সট-টু-ভয়েস AI মডেল'
                : 'English Text-to-Voice AI Model'}
          </div>
          <div className="font-code text-[10px] text-[var(--accent-ink)]">
            {voiceLang === 'bn'
              ? 'Meta MMS-TTS Bangla VITS (Local WASM)'
              : 'Meta MMS-TTS English VITS (Local WASM)'}
          </div>
        </div>
        {showClose && (
          <button
            type="button"
            onClick={() => setStudioOpen(false)}
            aria-label={isBn ? 'বন্ধ করো' : 'Close voice studio'}
            className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Engine & Language Selection */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => handleEngineSwitch('neural')}
          className="btn-transition rounded-[8px] border px-2 py-1.5 text-left text-[11px] font-medium"
          style={
            state.engine === 'neural'
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }
              : {
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--hairline)',
                  color: 'var(--ink-secondary)',
                }
          }
        >
          {isBn ? 'নিউরাল AI মডেল (MMS)' : 'Neural AI (MMS-TTS)'}
        </button>
        <button
          type="button"
          onClick={() => handleEngineSwitch('browser')}
          className="btn-transition rounded-[8px] border px-2 py-1.5 text-left text-[11px] font-medium"
          style={
            state.engine === 'browser'
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }
              : {
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--hairline)',
                  color: 'var(--ink-secondary)',
                }
          }
        >
          {isBn ? 'ব্রাউজার ভয়েস' : 'Browser System Voice'}
        </button>
      </div>

      {/* Language + Speed Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={isBn ? 'ভয়েসের ভাষা' : 'Voice language'}
          className="inline-flex rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setVoiceLang('bn')}
            className="rounded-[5px] px-2 py-0.5 font-medium"
            style={
              voiceLang === 'bn'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            বাংলা
          </button>
          <button
            type="button"
            onClick={() => setVoiceLang('en')}
            className="rounded-[5px] px-2 py-0.5 font-medium"
            style={
              voiceLang === 'en'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            EN
          </button>
        </div>

        <div className="flex items-center gap-1">
          {[0.85, 1, 1.15, 1.3].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => voiceController.setRate(spd)}
              className="rounded-[6px] border px-1.5 py-0.5 font-code text-[10px]"
              style={
                Math.abs(state.rate - spd) < 0.02
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent-ink)',
                    }
                  : {
                      borderColor: 'var(--hairline)',
                      color: 'var(--ink-muted)',
                    }
              }
            >
              {spd}x
            </button>
          ))}
        </div>
      </div>

      {/* Quick Biology Samples (shown inside panel variant) */}
      {variant === 'panel' && (
        <div className="flex flex-wrap gap-1.5">
          {(voiceLang === 'bn' ? BANGLA_VOICE_SAMPLES : ENGLISH_VOICE_SAMPLES).map((s) => (
            <button
              key={s.labelEn}
              type="button"
              onClick={() => {
                setCustomText(s.text);
              }}
              className="rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
            >
              {isBn ? s.labelBn : s.labelEn}
            </button>
          ))}
        </div>
      )}

      {/* Custom Text Input */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
          {voiceLang === 'bn'
            ? isBn
              ? 'যেকোনো বাংলা টেক্সট লিখে ভয়েস তৈরি করো'
              : 'Type Bangla text to speak'
            : isBn
              ? 'যেকোনো ইংরেজি টেক্সট লিখে ভয়েস তৈরি করো'
              : 'Type English text to speak'}
        </label>
        <textarea
          rows={variant === 'panel' ? 3 : 2}
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder={voiceLang === 'bn' ? DEFAULT_CUSTOM_BN : DEFAULT_CUSTOM_EN}
          className="w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-2 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleSpeakCustom()}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[11px] font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {isThisSource && state.status === 'loading-model' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>
                {voiceLang === 'bn'
                  ? isBn
                    ? 'বাংলা AI ভয়েস চালাও'
                    : 'Speak Bangla AI'
                  : isBn
                    ? 'ইংরেজি AI ভয়েস চালাও'
                    : 'Speak English AI'}
              </span>
            </button>

            {isBusy && (
              <button
                type="button"
                onClick={() => voiceController.stop()}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 text-[11px] text-[var(--semantic-neg)]"
              >
                <Square className="h-3 w-3" />
                <span>{isBn ? 'থামাও' : 'Stop'}</span>
              </button>
            )}
          </div>

          {isThisSource && state.hasWav && (
            <button
              type="button"
              onClick={() => voiceController.downloadWav(`${sourceId}.wav`)}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-[11px] font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>WAV</span>
            </button>
          )}
        </div>
      </div>

      {/* Model Download Progress Bar */}
      {isThisSource && state.status === 'loading-model' && (
        <div className="space-y-1">
          <div className="flex justify-between font-code text-[10px] text-[var(--ink-muted)]">
            <span>
              {voiceLang === 'bn'
                ? isBn
                  ? 'প্রথমবার বাংলা AI মডেল ডাউনলোড হচ্ছে (~38 MB)'
                  : 'Downloading Bangla MMS-TTS model (~38 MB)'
                : isBn
                  ? 'প্রথমবার ইংরেজি AI মডেল ডাউনলোড হচ্ছে (~38 MB)'
                  : 'Downloading English MMS-TTS model (~38 MB)'}
            </span>
            <span>{Math.round(state.modelProgress)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
            <div
              className="h-full rounded-full"
              style={{ width: `${state.modelProgress}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>
      )}

      {/* Error + 1-Click Fallback to System Voice */}
      {isThisSource && state.status === 'error' && state.errorMessage && (
        <div className="rounded-[8px] border border-[var(--semantic-neg)]/35 bg-[var(--bg-raised)] p-2 space-y-1.5 text-[11px] text-[var(--semantic-neg)]">
          <div>{state.errorMessage}</div>
          {state.engine === 'neural' && (
            <button
              type="button"
              onClick={() => {
                voiceController.setEngine('browser');
                void handleSpeakPage(voiceLang);
              }}
              className="underline font-medium text-[var(--accent-ink)]"
            >
              {isBn ? 'ব্রাউজার ভয়েস দিয়ে চালাও' : 'Switch to Browser System Voice'}
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (variant === 'panel') {
    return renderStudioBody(false);
  }

  return (
    <div ref={popoverRef} className="relative inline-flex flex-wrap items-center gap-1.5">
      {/* Compact Voice Language Switch */}
      <div
        role="group"
        aria-label={isBn ? 'ভয়েসের ভাষা' : 'Voice language'}
        className="inline-flex h-8 items-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] p-0.5 text-[11px]"
      >
        <button
          type="button"
          onClick={() => setVoiceLang('bn')}
          className="h-full rounded-[6px] px-2 font-medium"
          style={
            voiceLang === 'bn'
              ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
              : { color: 'var(--ink-muted)' }
          }
        >
          বাংলা
        </button>
        <button
          type="button"
          onClick={() => setVoiceLang('en')}
          className="h-full rounded-[6px] px-1.5 font-medium"
          style={
            voiceLang === 'en'
              ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
              : { color: 'var(--ink-muted)' }
          }
        >
          EN
        </button>
      </div>

      {/* Primary Speak / Pause Button */}
      <button
        type="button"
        onClick={() => void handleSpeakPage(voiceLang)}
        className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium"
        style={
          isBusy
            ? {
                backgroundColor: 'var(--accent)',
                borderColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }
            : {
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--hairline)',
                color: 'var(--ink-secondary)',
              }
        }
      >
        {isThisSource && (state.status === 'loading-model' || state.status === 'synthesizing') ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : isThisSource && state.status === 'playing' ? (
          <Pause className="h-3.5 w-3.5" />
        ) : isThisSource && state.status === 'paused' ? (
          <Play className="h-3.5 w-3.5" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" />
        )}
        <span>{statusLabel}</span>
      </button>

      {/* Stop Audio Button */}
      {isBusy && (
        <button
          type="button"
          onClick={() => voiceController.stop()}
          aria-label={isBn ? 'অডিও থামাও' : 'Stop voice audio'}
          className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] text-[var(--semantic-neg)] hover:bg-[var(--bg-raised)]"
        >
          <Square className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Voice AI Options Popover Toggle */}
      <button
        type="button"
        onClick={() => setStudioOpen((o) => !o)}
        aria-expanded={studioOpen}
        aria-label={
          voiceLang === 'bn'
            ? isBn
              ? 'বাংলা AI ভয়েস সেটিংস'
              : 'Bangla AI voice studio'
            : isBn
              ? 'ইংরেজি AI ভয়েস সেটিংস'
              : 'English AI voice studio'
        }
        className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <ChevronDown className="h-3 w-3 opacity-70" />
      </button>

      {studioOpen && (
        <div
          className="surface-card fixed inset-x-3 top-16 z-50 rounded-[12px] p-3.5 sm:absolute sm:inset-x-auto sm:left-0 sm:top-10 sm:w-96"
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          {renderStudioBody(true)}
        </div>
      )}
    </div>
  );
}
