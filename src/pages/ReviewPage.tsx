import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Code2, Copy, Trash2 } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { reviewsApi } from '../api/reviews';
import { AppLayout } from '../components/AppLayout';
import { CodeEditor } from '../components/CodeEditor';
import { ConfirmDialog, EmptyState, PageLoader } from '../components/Loader';
import { ScoreRing } from '../components/ScoreRing';
import { SuggestionList } from '../components/SuggestionList';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_MAP, type Review } from '../types';

type CodeViewMode = 'optimized' | 'original' | 'compare';

export function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [codeView, setCodeView] = useState<CodeViewMode>('optimized');
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadReview = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    try {
      const data = await reviewsApi.getById(id);
      setReview(data);
    } catch (err) {
      setNotFound(true);
      showToast(extractApiErrorMessage(err, 'Review not found.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadReview();
  }, [loadReview]);

  const handleCopy = async () => {
    if (!review) return;
    const textToCopy =
      codeView === 'original' ? review.originalCode : review.optimizedCode;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      showToast('Code copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Unable to copy automatically. Select and copy from the editor.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!review) return;
    setDeleting(true);
    try {
      await reviewsApi.remove(review.id);
      showToast('Review deleted.', 'success');
      navigate('/history', { replace: true });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to delete review.'), 'error');
      setDeleting(false);
    }
  };

  const formattedDate = review
    ? new Date(review.createdAt).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const langLabel = review
    ? LANGUAGE_MAP[review.language]?.label ?? review.language
    : '';

  return (
    <AppLayout
      breadcrumbs={[
        { label: 'Projects', to: '/projects' },
        {
          label: review?.projectName || 'Project',
          to: review ? `/projects/${review.projectId}` : '/projects',
        },
        { label: 'Review Report' },
      ]}
      action={
        review && (
          <Link
            to={`/projects/${review.projectId}/editor`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <span>New review</span>
          </Link>
        )
      }
    >
      {loading ? (
        <PageLoader message="Loading review report..." />
      ) : notFound || !review ? (
        <EmptyState
          title="Review not found"
          description="This review may have been removed or is not accessible from your account."
          action={
            <Link
              to="/history"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              View review history
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Header metadata row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Code Review Report
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                <span className="font-medium text-slate-700">{review.projectName}</span>
                <span aria-hidden="true">·</span>
                <span>{langLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{review.model}</span>
                <span aria-hidden="true">·</span>
                <span>{formattedDate}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 sm:self-auto whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete review</span>
            </button>
          </div>

          {/* ScoreRing + Code Explanation (grid-cols-1 lg:grid-cols-3 per LLD) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
            <section className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="sr-only">Quality score</h2>
              <ScoreRing score={review.score} />
              <p className="mt-4 text-center text-xs text-slate-500">
                Weighted across correctness (40), readability (20), performance (20), and best
                practices (20).
              </p>
            </section>

            <section className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Code explanation
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                  {review.explanation}
                </p>
              </div>

              <dl className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-5">
                <div>
                  <dt className="text-xs text-slate-500">Readability</dt>
                  <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {review.readabilityIssues.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Performance</dt>
                  <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {review.performanceSuggestions.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Best practices</dt>
                  <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {review.bestPractices.length}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* 3 Suggestion Groups */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SuggestionList
              title="Readability issues"
              subtitle="Naming, structure, and clarity"
              items={review.readabilityIssues}
              emptyMessage="No readability issues flagged for this snippet."
            />
            <SuggestionList
              title="Performance suggestions"
              subtitle="Complexity and resource usage"
              items={review.performanceSuggestions}
              emptyMessage="No significant performance bottlenecks identified."
            />
            <SuggestionList
              title="Best practices"
              subtitle="Safety, edge cases, and idioms"
              items={review.bestPractices}
              emptyMessage="Follows core language best practices."
            />
          </div>

          {/* Optimized / Original Code Viewer */}
          <section className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Code comparison view"
                className="inline-flex items-center gap-1 self-start rounded-lg bg-slate-200/70 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={codeView === 'optimized'}
                  onClick={() => setCodeView('optimized')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    codeView === 'optimized'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Optimized code
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={codeView === 'original'}
                  onClick={() => setCodeView('original')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    codeView === 'original'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Original code
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={codeView === 'compare'}
                  onClick={() => setCodeView('compare')}
                  className={`hidden md:inline-block rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    codeView === 'compare'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Side-by-side
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:self-auto whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy {codeView === 'original' ? 'original' : 'optimized'} code</span>
                  </>
                )}
              </button>
            </div>

            {codeView === 'compare' ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-slate-300 bg-[#1e1e1e]">
                  <div className="border-b border-slate-800 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-300">
                    Original code
                  </div>
                  <CodeEditor
                    language={review.language}
                    value={review.originalCode}
                    readOnly
                    height="46vh"
                    ariaLabel="Original submitted code"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-300 bg-[#1e1e1e]">
                  <div className="border-b border-slate-800 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-300">
                    Optimized code
                  </div>
                  <CodeEditor
                    language={review.language}
                    value={review.optimizedCode}
                    readOnly
                    height="46vh"
                    ariaLabel="Optimized refactored code"
                  />
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-300 bg-[#1e1e1e]">
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-300">
                  <span className="font-medium">
                    {codeView === 'optimized' ? 'Optimized code' : 'Original submitted code'}
                  </span>
                  <span className="font-mono text-slate-400">{langLabel} · Read-only</span>
                </div>
                <CodeEditor
                  language={review.language}
                  value={codeView === 'optimized' ? review.optimizedCode : review.originalCode}
                  readOnly
                  height="48vh"
                  ariaLabel={
                    codeView === 'optimized' ? 'Optimized refactored code' : 'Original submitted code'
                  }
                />
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this code review?"
        description="This permanently removes the review report from your history."
        confirmLabel="Delete review"
        loading={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </AppLayout>
  );
}
