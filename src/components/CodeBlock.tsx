import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { CodeExample } from '../types/textbook';

interface CodeBlockProps {
  example: CodeExample;
}

export function CodeBlock({ example }: CodeBlockProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(example.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = example.code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="surface-card overflow-hidden rounded-[16px]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hairline-b">
        <div className="flex items-center gap-2.5">
          <span className="font-code text-xs font-medium text-[var(--accent-ink)]">
            {example.language}
          </span>
          <span className="text-[var(--ink-muted)] opacity-40">·</span>
          <h3 className="heading-balance text-sm font-medium text-[var(--ink-primary)]">
            {example.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={isBn ? 'কোড কপি করো' : 'Copy code'}
          className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium surface-tonal text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          {copied ? (
            <>
              <Check
                className="h-3.5 w-3.5"
                strokeWidth={1.75}
                style={{ color: 'var(--semantic-pos)' }}
              />
              <span style={{ color: 'var(--semantic-pos)' }}>
                {isBn ? 'কপি হয়েছে' : 'Copied'}
              </span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{isBn ? 'কোড কপি করো' : 'Copy code'}</span>
            </>
          )}
        </button>
      </div>

      <p className="prose-reading px-5 py-3.5 text-sm text-[var(--ink-secondary)] hairline-b">
        {example.description}
      </p>

      <pre
        className="font-code overflow-x-auto p-5 text-[13px] leading-relaxed"
        style={{ backgroundColor: 'var(--inv-bg)', color: 'var(--inv-ink)' }}
      >
        <code>{example.code}</code>
      </pre>

      {example.outputPreview && (
        <div
          className="px-5 py-3.5"
          style={{
            backgroundColor: '#131712',
            borderTop: '1px solid var(--inv-hairline)',
          }}
        >
          <div className="mb-1.5 flex items-center gap-2 text-xs text-[#b0b7ac]">
            <Terminal className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{isBn ? 'নমুনা আউটপুট' : 'Sample output'}</span>
          </div>
          <pre
            className="font-code overflow-x-auto text-xs leading-relaxed"
            style={{ color: 'var(--inv-accent)' }}
          >
            {example.outputPreview}
          </pre>
        </div>
      )}
    </div>
  );
}
