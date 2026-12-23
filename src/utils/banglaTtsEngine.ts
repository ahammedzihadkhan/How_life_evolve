export type VoiceEngineMode = 'neural' | 'browser';

export type VoiceStatus =
  | 'idle'
  | 'loading-model'
  | 'synthesizing'
  | 'playing'
  | 'paused'
  | 'error';

export interface VoiceStateSnapshot {
  status: VoiceStatus;
  sourceId: string | null;
  voiceLang: 'bn' | 'en';
  engine: VoiceEngineMode;
  rate: number;
  modelProgress: number;
  chunkIndex: number;
  totalChunks: number;
  hasWav: boolean;
  errorMessage: string | null;
}

const BN_NUM_0_TO_99: string[] = [
  'শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়',
  'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ',
  'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'ঊনত্রিশ',
  'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
  'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
  'পঞ্চাশ', 'একান্ন', 'বাহান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
  'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
  'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
  'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'ঊননব্বই',
  'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

const LATIN_LETTER_TO_BN: Record<string, string> = {
  A: 'এ', B: 'বি', C: 'সি', D: 'ডি', E: 'ই', F: 'এফ', G: 'জি',
  H: 'এইচ', I: 'আই', J: 'জে', K: 'কে', L: 'এল', M: 'এম', N: 'এন',
  O: 'ও', P: 'পি', Q: 'কিউ', R: 'আর', S: 'এস', T: 'টি', U: 'ইউ',
  V: 'ভি', W: 'ডাব্লিউ', X: 'এক্স', Y: 'ওয়াই', Z: 'জেড',
};

const SCIENTIFIC_BN_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bmRNA\b/gi, 'এম আর এন এ'],
  [/\btRNA\b/gi, 'টি আর এন এ'],
  [/\brRNA\b/gi, 'আর আর এন এ'],
  [/\bDNA\b/gi, 'ডি এন এ'],
  [/\bRNA\b/gi, 'আর এন এ'],
  [/\bATP\b/gi, 'এ টি পি'],
  [/\bADP\b/gi, 'এ ডি পি'],
  [/\bBLAST\b/gi, 'ব্লাস্ট'],
  [/\bFASTQ\b/gi, 'ফাস্ট কিউ'],
  [/\bFASTA\b/gi, 'ফাস্টা'],
  [/\bLTEE\b/gi, 'এল টি ই ই'],
  [/\bE\.?\s*coli\b/gi, 'ই কোলাই'],
  [/\bHomo\s+sapiens\b/gi, 'হোমো স্যাপিয়েন্স'],
  [/\bCRISPR\b/gi, 'ক্রিসপার'],
  [/\bh-index\b/gi, 'এইচ ইনডেক্স'],
  [/\bg-index\b/gi, 'জি ইনডেক্স'],
  [/\bBM25\b/gi, 'বি এম পঁচিশ'],
  [/\bTF-IDF\b/gi, 'টি এফ আই ডি এফ'],
  [/\bCit\+/gi, 'সিট প্লাস'],
  [/\bcitT\b/g, 'সিট টি'],
  [/\brnk\b/g, 'আর এন কে'],
  [/\bGULO\b/g, 'গুলও'],
  [/\bHox\b/g, 'হক্স'],
  [/\bMC1R\b/gi, 'এম সি ওয়ান আর'],
  [/\bMRCA\b/gi, 'এম আর সি এ'],
  [/\bOneZoom\b/gi, 'ওয়ান জুম'],
  [/\bOpenAlex\b/gi, 'ওপেন অ্যালেক্স'],
  [/\bEvoCommons\b/gi, 'ইভো কমনস'],
  [/\bPNAS\b/g, 'পি এন এ এস'],
  [/\bPMID\b/gi, 'পি এম আই ডি'],
  [/\bDOI\b/gi, 'ডি ও আই'],
  [/\bORCID\b/gi, 'অরকিড'],
  [/\bChr\b/g, 'ক্রোমোজোম'],
  [/\bMa\b/g, 'মিলিয়ন বছর'],
  [/\bGb\b/g, 'গিগাবেস'],
  [/\bMb\b/g, 'মেগাবেস'],
  [/\bbp\b/gi, 'বেস পেয়ার'],
];

function intToBanglaWords(num: number): string {
  if (!Number.isFinite(num) || num < 0) return '';
  const n = Math.floor(num);
  if (n < 100) return BN_NUM_0_TO_99[n];
  if (n > 999999999) {
    return String(n)
      .split('')
      .map((d) => BN_NUM_0_TO_99[Number(d)] ?? d)
      .join(' ');
  }

  const parts: string[] = [];
  let rem = n;

  const crore = Math.floor(rem / 10000000);
  if (crore > 0) {
    parts.push(`${intToBanglaWords(crore)} কোটি`);
    rem %= 10000000;
  }

  const lakh = Math.floor(rem / 100000);
  if (lakh > 0) {
    parts.push(`${intToBanglaWords(lakh)} লক্ষ`);
    rem %= 100000;
  }

  const thousand = Math.floor(rem / 1000);
  if (thousand > 0) {
    parts.push(`${intToBanglaWords(thousand)} হাজার`);
    rem %= 1000;
  }

  const hundred = Math.floor(rem / 100);
  if (hundred > 0) {
    parts.push(`${BN_NUM_0_TO_99[hundred]}শো`);
    rem %= 100;
  }

  if (rem > 0) {
    parts.push(BN_NUM_0_TO_99[rem]);
  }

  return parts.join(' ');
}

function stripMarkup(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[lab:[^\]]+\]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\$\$?[\s\S]*?\$\$?/g, ' ')
    .replace(/[`*~_#|]/g, ' ');
}

export function normalizeTextForSpeech(rawText: string, lang: 'bn' | 'en'): string {
  const clean = stripMarkup(rawText);
  if (lang === 'en') {
    return clean
      .replace(/\u2014/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  let out = clean.normalize('NFC');

  out = out
    .replace(/°C/gi, ' ডিগ্রি সেলসিয়াস ')
    .replace(/°/g, ' ডিগ্রি ')
    .replace(/%/g, ' শতাংশ ')
    .replace(/\u2014/g, ', ');

  for (const [pattern, replacement] of SCIENTIFIC_BN_REPLACEMENTS) {
    out = out.replace(pattern, ` ${replacement} `);
  }

  // Spell short Latin tokens (1-5 uppercase/lowercase ASCII words) letter-by-letter in Bangla
  out = out.replace(/\b[A-Za-z]{1,5}\b/g, (word) =>
    word
      .toUpperCase()
      .split('')
      .map((ch) => LATIN_LETTER_TO_BN[ch] ?? ch)
      .join(' ')
  );

  // Convert Bengali digits (০-৯) to ASCII before parsing grouped numbers
  out = out.replace(/[\u09E6-\u09EF]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });

  // Remove thousand-separator commas inside numbers (e.g. 31,500 -> 31500)
  out = out.replace(/(?<=\d),(?=\d)/g, '');

  // Expand decimals cleanly: 98.8 -> আটানব্বই দশমিক আট
  out = out.replace(/\b(\d+)\.(\d+)\b/g, (_, intPart: string, decPart: string) => {
    const intWords = intToBanglaWords(Number(intPart));
    const decWords = decPart
      .split('')
      .map((d) => BN_NUM_0_TO_99[Number(d)] ?? d)
      .join(' ');
    return ` ${intWords} দশমিক ${decWords} `;
  });

  // Expand integers: 1988 -> এক হাজার নয়শো আটাশি
  out = out.replace(/\b\d+\b/g, (digits) => ` ${intToBanglaWords(Number(digits))} `);

  // Decompose precomposed Nukta consonants for payam1394/traxlate-mms-tts-ben vocab.json
  out = out
    .replace(/\u09DC/g, '\u09A1\u09BC')
    .replace(/\u09DD/g, '\u09A2\u09BC')
    .replace(/\u09DF/g, '\u09AF\u09BC')
    .replace(/\u09F0/g, '\u09B0')
    .replace(/\u09F1/g, '\u09AC');

  return out
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export function splitSpeechChunks(
  rawText: string,
  lang: 'bn' | 'en',
  maxChars = 150
): { displayChunks: string[]; modelChunks: string[] } {
  const normalized = normalizeTextForSpeech(rawText, lang);
  if (!normalized) return { displayChunks: [], modelChunks: [] };

  const sentences = normalized
    .split(/(?<=[।.?!;\n])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const displayChunks: string[] = [];
  let buf = '';

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (buf) {
        displayChunks.push(buf);
        buf = '';
      }
      const words = sentence.split(/\s+/);
      let part = '';
      for (const word of words) {
        if ((part ? `${part} ${word}` : word).length > maxChars && part) {
          displayChunks.push(part);
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) displayChunks.push(part);
    } else if ((buf ? `${buf} ${sentence}` : sentence).length > maxChars && buf) {
      displayChunks.push(buf);
      buf = sentence;
    } else {
      buf = buf ? `${buf} ${sentence}` : sentence;
    }
  }
  if (buf) displayChunks.push(buf);

  if (lang === 'en') {
    const paired = displayChunks
      .map((c) => ({
        display: c,
        model: c.replace(/[^A-Za-z0-9\s.,?!'-]/g, ' ').replace(/\s+/g, ' ').trim(),
      }))
      .filter((x) => /[A-Za-z]/.test(x.model));
    return {
      displayChunks: paired.map((p) => p.display),
      modelChunks: paired.map((p) => p.model),
    };
  }

  // Filter strictly to characters supported by payam1394/traxlate-mms-tts-ben vocab.json
  const paired = displayChunks
    .map((c) => ({
      display: c,
      model: c
        .replace(
          /[^\u0981-\u0983\u0985-\u098C\u098F-\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BC\u09BE-\u09C4\u09C7-\u09C8\u09CB-\u09CD\u09CE\s'-]/g,
          ' '
        )
        .replace(/\s+/g, ' ')
        .trim(),
    }))
    .filter((x) => /[\u0985-\u09B9]/.test(x.model));

  return {
    displayChunks: paired.map((p) => p.display),
    modelChunks: paired.map((p) => p.model),
  };
}

const WORKER_SCRIPT = `
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';

env.allowLocalModels = false;

const MODEL_IDS = {
  bn: 'payam1394/traxlate-mms-tts-ben',
  en: 'Xenova/mms-tts-eng',
};

const synthCache = new Map();

async function getSynthesizer(lang) {
  if (synthCache.has(lang)) return synthCache.get(lang);
  const modelId = MODEL_IDS[lang] || MODEL_IDS.bn;
  const loaderPromise = pipeline('text-to-speech', modelId, {
    dtype: 'q8',
    progress_callback: (info) => {
      if (info && typeof info.progress === 'number') {
        self.postMessage({
          type: 'progress',
          lang,
          progress: info.progress,
          file: info.file || '',
        });
      }
    },
  });
  synthCache.set(lang, loaderPromise);
  try {
    return await loaderPromise;
  } catch (err) {
    synthCache.delete(lang);
    throw err;
  }
}

self.onmessage = async (event) => {
  const { type, reqId, lang, text } = event.data || {};
  if (type !== 'synthesize') return;
  try {
    const synth = await getSynthesizer(lang);
    const out = await synth(text);
    const rawAudio = out && out.audio ? out.audio : new Float32Array(0);
    const samples = rawAudio instanceof Float32Array ? rawAudio : new Float32Array(rawAudio);
    const sampleRate = (out && out.sampling_rate) || 16000;
    self.postMessage(
      { type: 'audio', reqId, samples, sampleRate },
      [samples.buffer]
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      reqId,
      message: (err && err.message) ? String(err.message) : 'Neural TTS synthesis failed',
    });
  }
};
`;

function encodeWavBlob(chunks: Float32Array[], sampleRate: number): Blob {
  const totalSamples = chunks.reduce((sum, c) => sum + c.length, 0);
  const dataSize = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i += 1) {
      const clamped = Math.max(-1, Math.min(1, chunk[i]));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

interface PlayParams {
  sourceId: string;
  text: string;
  lang: 'bn' | 'en';
  engine?: VoiceEngineMode;
  rate?: number;
}

class VoiceController {
  private state: VoiceStateSnapshot = {
    status: 'idle',
    sourceId: null,
    voiceLang: 'bn',
    engine: 'neural',
    rate: 1.0,
    modelProgress: 0,
    chunkIndex: 0,
    totalChunks: 0,
    hasWav: false,
    errorMessage: null,
  };

  private listeners = new Set<(snap: VoiceStateSnapshot) => void>();
  private worker: Worker | null = null;
  private workerUrl: string | null = null;
  private audioCtx: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private loadedModels = new Set<'bn' | 'en'>();
  private recordedChunks: Float32Array[] = [];
  private recordedSampleRate = 16000;
  private runToken = 0;
  private reqCounter = 0;
  private pendingReqs = new Map<
    number,
    {
      resolve: (val: { samples: Float32Array; sampleRate: number }) => void;
      reject: (err: Error) => void;
    }
  >();

  subscribe(cb: (snap: VoiceStateSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb({ ...this.state });
    return () => {
      this.listeners.delete(cb);
    };
  }

  getState(): VoiceStateSnapshot {
    return { ...this.state };
  }

  private emit(patch: Partial<VoiceStateSnapshot>) {
    this.state = { ...this.state, ...patch };
    const snap = { ...this.state };
    for (const cb of this.listeners) cb(snap);
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
    this.workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(this.workerUrl, { type: 'module' });
    worker.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'progress') {
        const pct = Math.max(0, Math.min(100, Number(msg.progress) || 0));
        if (this.state.status === 'loading-model') {
          this.emit({ modelProgress: pct });
        }
        return;
      }
      if (msg.type === 'audio') {
        const pending = this.pendingReqs.get(msg.reqId);
        if (pending) {
          this.pendingReqs.delete(msg.reqId);
          pending.resolve({ samples: msg.samples, sampleRate: msg.sampleRate });
        }
        return;
      }
      if (msg.type === 'error') {
        const pending = this.pendingReqs.get(msg.reqId);
        if (pending) {
          this.pendingReqs.delete(msg.reqId);
          pending.reject(new Error(msg.message || 'Synthesis error'));
        }
      }
    };
    worker.onerror = () => {
      for (const [, pending] of this.pendingReqs) {
        pending.reject(new Error('Neural voice worker failed to load'));
      }
      this.pendingReqs.clear();
    };
    this.worker = worker;
    return worker;
  }

  private synthesizeChunk(lang: 'bn' | 'en', text: string): Promise<{ samples: Float32Array; sampleRate: number }> {
    const worker = this.ensureWorker();
    const reqId = ++this.reqCounter;
    return new Promise((resolve, reject) => {
      this.pendingReqs.set(reqId, { resolve, reject });
      worker.postMessage({ type: 'synthesize', reqId, lang, text });
    });
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.audioCtx) {
      this.audioCtx = new Ctor();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  setEngine(engine: VoiceEngineMode) {
    this.emit({ engine });
  }

  setRate(rate: number) {
    const clamped = Math.max(0.75, Math.min(1.5, rate));
    this.emit({ rate: clamped });
    if (this.currentSource) {
      this.currentSource.playbackRate.value = clamped;
    }
  }

  async play({ sourceId, text, lang, engine, rate }: PlayParams) {
    if (typeof window === 'undefined') return;

    this.stopInternal(false);
    const token = ++this.runToken;
    const activeEngine = engine ?? this.state.engine;
    const activeRate = rate ?? this.state.rate;

    const { displayChunks, modelChunks } = splitSpeechChunks(text, lang);
    const chunks = activeEngine === 'neural' ? modelChunks : displayChunks;

    if (chunks.length === 0) {
      this.emit({
        status: 'error',
        sourceId,
        voiceLang: lang,
        errorMessage:
          lang === 'bn'
            ? 'পড়ার মতো কোনো বাংলা টেক্সট পাওয়া যায়নি।'
            : 'No readable text found.',
      });
      return;
    }

    this.recordedChunks = [];
    this.emit({
      status:
        activeEngine === 'neural' && !this.loadedModels.has(lang)
          ? 'loading-model'
          : 'synthesizing',
      sourceId,
      voiceLang: lang,
      engine: activeEngine,
      rate: activeRate,
      modelProgress: this.loadedModels.has(lang) ? 100 : 0,
      chunkIndex: 0,
      totalChunks: chunks.length,
      hasWav: false,
      errorMessage: null,
    });

    if (activeEngine === 'browser') {
      this.runBrowserSpeech(chunks, lang, activeRate, token);
      return;
    }

    const ctx = this.ensureAudioContext();
    if (!ctx) {
      this.runBrowserSpeech(displayChunks, lang, activeRate, token);
      return;
    }

    try {
      let nextPromise: Promise<{ samples: Float32Array; sampleRate: number }> | null =
        this.synthesizeChunk(lang, chunks[0]);

      for (let i = 0; i < chunks.length; i += 1) {
        if (this.runToken !== token) return;

        if (!nextPromise) {
          nextPromise = this.synthesizeChunk(lang, chunks[i]);
        }

        if (i > 0) {
          this.emit({ status: 'synthesizing', chunkIndex: i });
        }

        const { samples, sampleRate } = await nextPromise;
        if (this.runToken !== token) return;

        this.loadedModels.add(lang);
        this.recordedSampleRate = sampleRate;
        this.recordedChunks.push(samples);

        nextPromise =
          i + 1 < chunks.length ? this.synthesizeChunk(lang, chunks[i + 1]) : null;

        this.emit({
          status: 'playing',
          chunkIndex: i,
          modelProgress: 100,
          hasWav: this.recordedChunks.length > 0,
        });

        await this.playBuffer(ctx, samples, sampleRate, token);
      }

      if (this.runToken === token) {
        this.emit({ status: 'idle' });
      }
    } catch (err) {
      if (this.runToken !== token) return;
      this.emit({
        status: 'error',
        errorMessage:
          err instanceof Error
            ? err.message
            : lang === 'bn'
              ? 'Neural Bangla model could not load; switch to Browser System Voice.'
              : 'Neural English model could not load; switch to Browser System Voice.',
      });
    }
  }

  private playBuffer(
    ctx: AudioContext,
    samples: Float32Array,
    sampleRate: number,
    token: number
  ): Promise<void> {
    if (samples.length === 0 || this.runToken !== token) return Promise.resolve();
    const audioBuffer = ctx.createBuffer(1, samples.length, sampleRate);
    audioBuffer.copyToChannel(new Float32Array(samples), 0);

    return new Promise((resolve) => {
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = this.state.rate;
      source.connect(ctx.destination);
      this.currentSource = source;
      source.onended = () => {
        if (this.currentSource === source) {
          this.currentSource = null;
        }
        resolve();
      };
      source.start();
    });
  }

  private runBrowserSpeech(
    chunks: string[],
    lang: 'bn' | 'en',
    rate: number,
    token: number
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({
        status: 'error',
        errorMessage: 'Browser speech synthesis is unavailable.',
      });
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();

    const voices = synth.getVoices();
    const targetVoice =
      lang === 'bn'
        ? voices.find((v) => v.lang.toLowerCase().startsWith('bn-bd')) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('bn'))
        : voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('en'));

    let idx = 0;
    const speakNext = () => {
      if (this.runToken !== token) return;
      if (idx >= chunks.length) {
        this.emit({ status: 'idle' });
        return;
      }
      this.emit({ status: 'playing', chunkIndex: idx });
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
      utter.rate = rate;
      if (targetVoice) utter.voice = targetVoice;
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => {
        if (this.runToken === token) {
          this.emit({ status: 'idle' });
        }
      };
      synth.speak(utter);
    };

    speakNext();
  }

  pause() {
    if (typeof window === 'undefined') return;
    if (this.state.engine === 'browser' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      this.emit({ status: 'paused' });
      return;
    }
    if (this.audioCtx && this.audioCtx.state === 'running') {
      void this.audioCtx.suspend().then(() => {
        if (this.state.status === 'playing' || this.state.status === 'synthesizing') {
          this.emit({ status: 'paused' });
        }
      });
    }
  }

  resume() {
    if (typeof window === 'undefined') return;
    if (this.state.engine === 'browser' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      this.emit({ status: 'playing' });
      return;
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().then(() => {
        this.emit({ status: 'playing' });
      });
    }
  }

  private stopInternal(resetSource = true) {
    this.runToken += 1;
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
      } catch {
        // Ignore already stopped source node
      }
      this.currentSource = null;
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (resetSource) {
      this.emit({
        status: 'idle',
        chunkIndex: 0,
        errorMessage: null,
      });
    }
  }

  stop() {
    this.stopInternal(true);
  }

  downloadWav(filename = 'bangla-evolution-voice.wav') {
    if (typeof document === 'undefined' || this.recordedChunks.length === 0) return;
    const blob = encodeWavBlob(this.recordedChunks, this.recordedSampleRate);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const voiceController = new VoiceController();
