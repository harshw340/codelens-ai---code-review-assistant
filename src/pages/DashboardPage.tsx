import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { projectsApi } from '../api/projects';
import { reviewsApi } from '../api/reviews';
import { AppLayout } from '../components/AppLayout';
import { EmptyState, PageLoader } from '../components/Loader';
import { ProjectModal } from '../components/ProjectModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatRelativeDate,
  getScoreCategory,
  LANGUAGE_MAP,
  type DashboardStats,
  type SupportedLanguage,
} from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await reviewsApi.dashboardStats();
      setStats(data);
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to load dashboard overview.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleCreateProject = async (values: {
    name: string;
    description: string;
    defaultLanguage: SupportedLanguage;
  }) => {
    setCreating(true);
    try {
      const project = await projectsApi.create(values);
      setModalOpen(false);
      showToast(`Created "${project.name}".`, 'success');
      navigate(`/projects/${project.id}/editor`);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Could not create project.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const scoreInfo = stats && stats.totalReviews > 0 ? getScoreCategory(stats.averageScore) : null;

  return (
    <AppLayout
      breadcrumbs={[{ label: 'Dashboard' }]}
      action={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New project</span>
        </button>
      }
    >
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Developer'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track code quality scores across your projects and jump back into recent reviews.
          </p>
        </div>

        {loading ? (
          <PageLoader message="Loading workspace metrics..." />
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-6 text-center">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={fetchStats}
              className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* KPI Summary Row */}
            <section
              aria-label="Workspace statistics"
              className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            >
              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Total projects</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {stats?.totalProjects ?? 0}
                </p>
                <Link
                  to="/projects"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <span>Manage projects</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Total reviews</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {stats?.totalReviews ?? 0}
                </p>
                <Link
                  to="/history"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <span>Browse history</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Average quality score</p>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                    {stats && stats.totalReviews > 0 ? `${stats.averageScore}/100` : '—'}
                  </p>
                  {scoreInfo && (
                    <span className={`text-xs font-semibold ${scoreInfo.textClass}`}>
                      {scoreInfo.label}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  {stats && stats.totalReviews > 0
                    ? 'Across all saved code reviews'
                    : 'Run a review to establish your baseline'}
                </p>
              </div>
            </section>

            {/* Recent Reviews */}
            <section aria-labelledby="recent-reviews-heading" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2
                  id="recent-reviews-heading"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  Recent reviews
                </h2>
                {stats && stats.recentReviews.length > 0 && (
                  <Link
                    to="/history"
                    className="text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                  >
                    View all history
                  </Link>
                )}
              </div>

              {!stats || stats.recentReviews.length === 0 ? (
                <EmptyState
                  title="No code reviews yet"
                  description="Create your first project, paste a JavaScript, Python, Java, C++, or C snippet into the Monaco editor, and run an AI review."
                  action={
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Create first project</span>
                    </button>
                  }
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[640px] text-left text-sm">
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
                          Reviewed
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.recentReviews.map((review) => {
                        const rating = getScoreCategory(review.score);
                        const langLabel =
                          LANGUAGE_MAP[review.language]?.label ?? review.language;
                        return (
                          <tr
                            key={review.id}
                            className="transition-colors hover:bg-slate-50"
                          >
                            <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                              <Link
                                to={`/reviews/${review.id}`}
                                className="hover:text-blue-700 focus-visible:underline"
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
                              <span className="ml-1 text-xs text-slate-400">
                                {rating.label}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap tabular-nums">
                              {formatRelativeDate(review.createdAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <ProjectModal
        open={modalOpen}
        mode="create"
        submitting={creating}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </AppLayout>
  );
}
