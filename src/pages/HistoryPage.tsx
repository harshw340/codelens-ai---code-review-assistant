import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { projectsApi } from '../api/projects';
import { reviewsApi } from '../api/reviews';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog, EmptyState, PageLoader } from '../components/Loader';
import { useToast } from '../context/ToastContext';
import {
  formatRelativeDate,
  getScoreCategory,
  LANGUAGE_MAP,
  type Project,
  type Review,
} from '../types';

const PAGE_SIZE = 10;

export function HistoryPage() {
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [page, setPage] = useState(1);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [deletingReview, setDeletingReview] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    projectsApi
      .list()
      .then(setProjects)
      .catch(() => {
        // Non-blocking: filter dropdown stays on All projects
      });
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reviewsApi.list({
        projectId: selectedProjectId || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setReviews(data.reviews);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to load review history.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, page, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleProjectChange = (nextProjectId: string) => {
    setSelectedProjectId(nextProjectId);
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deletingReview) return;
    setDeleting(true);
    try {
      await reviewsApi.remove(deletingReview.id);
      showToast('Review deleted from history.', 'success');
      setDeletingReview(null);
      await loadHistory();
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Could not delete review.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'History' }]}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Review history
            </h1>
            <p className="mt-1 text-sm text-slate-600 tabular-nums">
              {total} saved {total === 1 ? 'review' : 'reviews'} across your workspace.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="history-project-filter"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Filter by project
            </label>
            <select
              id="history-project-filter"
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="">All projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <PageLoader message="Loading review history..." />
        ) : reviews.length === 0 ? (
          <EmptyState
            title={selectedProjectId ? 'No reviews in this project' : 'No review history yet'}
            description={
              selectedProjectId
                ? 'Open the code editor for this project to create its first review.'
                : 'Every Gemini review you run is automatically saved here for future reference.'
            }
            action={
              <Link
                to={selectedProjectId ? `/projects/${selectedProjectId}/editor` : '/projects'}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                {selectedProjectId ? 'Open code editor' : 'Go to projects'}
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full min-w-[660px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Project
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Language
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Summary
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Score
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Date
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((review) => {
                    const rating = getScoreCategory(review.score);
                    const langLabel = LANGUAGE_MAP[review.language]?.label ?? review.language;
                    return (
                      <tr key={review.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                          <Link
                            to={`/reviews/${review.id}`}
                            className="hover:text-blue-700"
                          >
                            {review.projectName || 'Untitled Project'}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                          {langLabel}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">
                          <Link to={`/reviews/${review.id}`} className="hover:text-slate-900">
                            {review.explanation}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                          <span className={`font-mono font-semibold ${rating.textClass}`}>
                            {review.score}
                          </span>{' '}
                          <span className="ml-1 text-xs text-slate-400">{rating.label}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap tabular-nums">
                          {formatRelativeDate(review.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/reviews/${review.id}`}
                              className="text-xs font-medium text-blue-600 hover:text-blue-700"
                            >
                              Open
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeletingReview(review)}
                              aria-label={`Delete ${langLabel} review for ${review.projectName || 'project'}`}
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-blue-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
              <p className="text-xs text-slate-500 tabular-nums">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingReview)}
        title="Delete this review?"
        description="This permanently removes the saved review report from your history."
        confirmLabel="Delete review"
        loading={deleting}
        onCancel={() => setDeletingReview(null)}
        onConfirm={handleDelete}
      />
    </AppLayout>
  );
}
