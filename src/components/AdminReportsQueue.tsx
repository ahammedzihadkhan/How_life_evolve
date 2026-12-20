import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Flag, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiFetchAdminReports,
  apiModeratePost,
  apiResolveAdminReport,
} from '../db/apiClient';
import type { AdminReportItem } from '../types/social';

const MYTH_OPTIONS = [
  'just-a-theory',
  'monkeys-still-here',
  'pure-random-chance',
  'complex-eye',
  'survival-of-strongest',
  'no-transitional-fossils',
  'evolution-has-goal',
  'never-observed',
  'dna-only-loses-info',
  'does-not-affect-daily-life',
];

export function AdminReportsQueue() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { dbMode } = useAuth();

  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'open' | 'actioned' | 'dismissed'>('open');
  const [factNotes, setFactNotes] = useState<Record<string, string>>({});
  const [factMyths, setFactMyths] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const loadReports = async () => {
    setLoading(true);
    try {
      if (dbMode === 'api') {
        const list = await apiFetchAdminReports(statusFilter);
        setReports(list);
      } else {
        setReports([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReports();
  }, [dbMode, statusFilter]);

  const handleModerate = async (
    report: AdminReportItem,
    nextStatus: 'visible' | 'hidden' | 'removed'
  ) => {
    if (!report.postId) return;
    setBusyId(report.id);
    setFeedback('');
    try {
      const note = (factNotes[report.id] ?? '').trim() || undefined;
      const mythId = (factMyths[report.id] ?? '').trim() || undefined;
      const modRes = await apiModeratePost(report.postId, {
        status: nextStatus,
        factCheckNote: note,
        factCheckMythId: mythId,
      });
      if (!modRes.ok) {
        setFeedback(modRes.error ?? 'Could not update post status.');
        return;
      }
      await apiResolveAdminReport(
        report.id,
        'actioned',
        note ? `Post set to ${nextStatus} with fact-check note.` : `Post set to ${nextStatus}.`
      );
      setFeedback(
        isBn
          ? `পোস্টের অবস্থা "${nextStatus}" করা হয়েছে।`
          : `Post set to ${nextStatus} and report marked actioned.`
      );
      await loadReports();
    } finally {
      setBusyId(null);
    }
  };

  const handleDismiss = async (report: AdminReportItem) => {
    setBusyId(report.id);
    setFeedback('');
    try {
      const res = await apiResolveAdminReport(report.id, 'dismissed');
      if (res.ok) {
        setFeedback(isBn ? 'রিপোর্টটি খারিজ করা হয়েছে।' : 'Report dismissed.');
        await loadReports();
      } else {
        setFeedback(res.error ?? 'Could not dismiss report.');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-[var(--accent-amber)]" strokeWidth={1.8} />
            <h2 className="font-display text-lg text-[var(--ink-primary)]">
              {isBn ? 'রিপোর্ট ও ফ্যাক্ট-চেক সারি' : 'Reports & Fact-Check Queue'}
            </h2>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'ব্যবহারকারীদের রিপোর্ট পর্যালোচনা করুন, পোস্ট লুকান/পুনরুদ্ধার করুন এবং ফ্যাক্ট-চেক নোট যুক্ত করুন।'
              : 'Review flagged posts, hide or restore visibility, and attach fact-check notes linked to myths.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['open', 'actioned', 'dismissed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className="btn-transition rounded-[8px] px-2.5 py-1 font-medium"
              style={
                statusFilter === st
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
              }
            >
              {st === 'open'
                ? isBn
                  ? 'খোলা'
                  : 'Open'
                : st === 'actioned'
                  ? isBn
                    ? 'ব্যবস্থা নেওয়া'
                    : 'Actioned'
                  : isBn
                    ? 'খারিজ'
                    : 'Dismissed'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void loadReports()}
            aria-label={isBn ? 'রিফ্রেশ' : 'Refresh reports'}
            className="btn-transition flex h-7 w-7 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-secondary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent-ink)]">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
          {isBn ? 'রিপোর্ট লোড হচ্ছে...' : 'Loading reports...'}
        </div>
      ) : reports.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
          {isBn
            ? 'এই তালিকায় কোনো রিপোর্ট নেই।'
            : 'No reports in this queue.'}
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div
              key={report.id}
              className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-medium text-[var(--ink-primary)]">
                    {isBn ? 'কারণ:' : 'Reason:'} {report.reason}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {report.createdAt.slice(0, 16).replace('T', ' ')}
                    {report.postStatus ? ` · post: ${report.postStatus}` : ''}
                  </div>
                </div>
                <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 font-code text-[10px] text-[var(--ink-muted)] border border-[var(--hairline)]">
                  {report.status}
                </span>
              </div>

              {report.postPreview && (
                <p className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                  {report.postPreview}
                </p>
              )}

              {report.status === 'open' && report.postId && (
                <div className="space-y-2">
                  <div className="grid gap-2 sm:grid-cols-[1fr_200px]">
                    <input
                      type="text"
                      value={factNotes[report.id] ?? ''}
                      onChange={(e) =>
                        setFactNotes((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder={
                        isBn
                          ? 'ঐচ্ছিক ফ্যাক্ট-চেক নোট লিখুন...'
                          : 'Optional fact-check note to attach...'
                      }
                      className="h-9 rounded-[8px] bg-[var(--bg-card)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                    />
                    <select
                      value={factMyths[report.id] ?? ''}
                      onChange={(e) =>
                        setFactMyths((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      className="h-9 rounded-[8px] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--ink-primary)] hairline-all"
                    >
                      <option value="">{isBn ? 'মিথ লিংক (ঐচ্ছিক)' : 'Link myth (optional)'}</option>
                      {MYTH_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleModerate(report, 'hidden')}
                      className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--accent-amber)] hover:border-[var(--accent-amber)] disabled:opacity-50"
                    >
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>{isBn ? 'লুকান' : 'Hide Post'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleModerate(report, 'visible')}
                      className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--accent-ink)] hover:border-[var(--accent)] disabled:opacity-50"
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>{isBn ? 'দৃশ্যমান + নোট' : 'Restore + Note'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleModerate(report, 'removed')}
                      className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--semantic-neg)] hover:border-[var(--semantic-neg)] disabled:opacity-50"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>{isBn ? 'অপসারণ' : 'Remove Post'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleDismiss(report)}
                      className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-card)] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>{isBn ? 'খারিজ' : 'Dismiss'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
