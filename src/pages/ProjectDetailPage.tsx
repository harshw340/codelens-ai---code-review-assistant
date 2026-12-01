import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Code2, Pencil, Trash2 } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { projectsApi } from '../api/projects';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog, EmptyState, PageLoader } from '../components/Loader';
import { ProjectModal } from '../components/ProjectModal';
import { useToast } from '../context/ToastContext';
import {
  formatRelativeDate,
  getScoreCategory,
  LANGUAGE_MAP,
  type Project,
  type Review,
  type SupportedLanguage,
} from '../types';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    try {
      const data = await projectsApi.getById(id);
      setProject(data.project);
      setReviews(data.recentReviews);
    } catch (err) {
      setNotFound(true);
      showToast(extractApiErrorMessage(err, 'Project not found.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleUpdate = async (values: {
    name: string;
    description: string;
    defaultLanguage: SupportedLanguage;
  }) => {
    if (!project) return;
    setSaving(true);
    try {
      const updated = await projectsApi.update(project.id, values);
      setProject(updated);
      setEditOpen(false);
      showToast('Project details updated.', 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to update project.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!project) return;
    setDeleting(true);
    try {
      await projectsApi.remove(project.id);
      showToast(`Deleted "${project.name}".`, 'success');
      navigate('/projects', { replace: true });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to delete project.'), 'error');
      setDeleting(false);
    }
  };

  const avgScore =
    reviews.length > 0
      ? Math.round(reviews.reduce((sum, r) => sum + r.score, 0) / reviews.length)
      : null;

  return (
    <AppLayout
      breadcrumbs={[
        { label: 'Projects', to: '/projects' },
        { label: project?.name || 'Project' },
      ]}
      action={
        project && (
          <Link
            to={`/projects/${project.id}/editor`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <span>Open code editor</span>
          </Link>
        )
      }
    >
      {loading ? (
        <PageLoader message="Loading project..." />
      ) : notFound || !project ? (
        <EmptyState
          title="Project not found"
          description="This project may have been deleted or does not belong to your account."
          action={
            <Link
              to="/projects"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Back to projects
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Project Header Summary */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  {project.name}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                  {project.description || 'No description provided for this project.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
                  <span className="font-medium text-slate-700">
                    Default: {LANGUAGE_MAP[project.defaultLanguage]?.label ?? project.defaultLanguage}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                  </span>
                  {avgScore !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">Average score {avgScore}/100</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>Created {formatRelativeDate(project.createdAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </section>

          {/* Project Reviews Table */}
          <section aria-labelledby="project-reviews-heading" className="space-y-4">
            <h2
              id="project-reviews-heading"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Project reviews
            </h2>

            {reviews.length === 0 ? (
              <EmptyState
                title="No reviews in this project yet"
                description="Open the Monaco code editor to submit code and receive structured feedback."
                action={
                  <Link
                    to={`/projects/${project.id}/editor`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <Code2 className="h-4 w-4" aria-hidden="true" />
                    <span>Start first review</span>
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <tr>
                      <th scope="col" className="px-5 py-3">
                        Language
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Explanation
                      </th>
                      <th scope="col" className="px-5 py-3 text-right">
                        Score
                      </th>
                      <th scope="col" className="px-5 py-3 text-right">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reviews.map((review) => {
                      const rating = getScoreCategory(review.score);
                      const langLabel =
                        LANGUAGE_MAP[review.language]?.label ?? review.language;
                      return (
                        <tr key={review.id} className="transition-colors hover:bg-slate-50">
                          <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                            <Link
                              to={`/reviews/${review.id}`}
                              className="hover:text-blue-700"
                            >
                              {langLabel}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 max-w-md truncate">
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
        </div>
      )}

      <ProjectModal
        open={editOpen}
        mode="edit"
        initialProject={project}
        submitting={saving}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete "${project?.name ?? ''}"?`}
        description="Deleting this project will permanently remove all reviews saved under it."
        confirmLabel="Delete project"
        loading={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </AppLayout>
  );
}
