import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { projectsApi } from '../api/projects';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog, EmptyState, PageLoader } from '../components/Loader';
import { ProjectCard } from '../components/ProjectCard';
import { ProjectModal } from '../components/ProjectModal';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_OPTIONS, type Project, type SupportedLanguage } from '../types';

export function ProjectsPage() {
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState<'all' | SupportedLanguage>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const list = await projectsApi.list();
      setProjects(list);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to load projects.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesLang =
        languageFilter === 'all' || project.defaultLanguage === languageFilter;
      const matchesQuery =
        !query ||
        project.name.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query);
      return matchesLang && matchesQuery;
    });
  }, [projects, searchQuery, languageFilter]);

  const openCreateModal = () => {
    setEditingProject(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setModalMode('edit');
    setModalOpen(true);
  };

  const handleSaveProject = async (values: {
    name: string;
    description: string;
    defaultLanguage: SupportedLanguage;
  }) => {
    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        const created = await projectsApi.create(values);
        setProjects((prev) => [created, ...prev]);
        showToast(`Created project "${created.name}".`, 'success');
      } else if (editingProject) {
        const updated = await projectsApi.update(editingProject.id, values);
        setProjects((prev) =>
          prev.map((item) =>
            item.id === updated.id
              ? {
                  ...updated,
                  reviewCount: item.reviewCount,
                  averageScore: item.averageScore,
                }
              : item
          )
        );
        showToast(`Updated "${updated.name}".`, 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to save project.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    setDeleting(true);
    try {
      await projectsApi.remove(deletingProject.id);
      setProjects((prev) => prev.filter((item) => item.id !== deletingProject.id));
      showToast(`Deleted "${deletingProject.name}" and its reviews.`, 'success');
      setDeletingProject(null);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Could not delete project.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout
      breadcrumbs={[{ label: 'Projects' }]}
      action={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New project</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Projects
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Organize code reviews by repository, service, or coursework assignment.
          </p>
        </div>

        {/* Search + Language Filter Toolbar */}
        {projects.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search projects"
                placeholder="Search projects..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div
              role="group"
              aria-label="Filter projects by language"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
            >
              <button
                type="button"
                onClick={() => setLanguageFilter('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  languageFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.value}
                  type="button"
                  onClick={() => setLanguageFilter(lang.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    languageFilter === lang.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <PageLoader message="Loading projects..." />
        ) : projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create a project to start reviewing source code and saving structured Gemini reports."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create first project</span>
              </button>
            }
          />
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            title="No matching projects"
            description="Try clearing your search term or switching the language filter."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLanguageFilter('all');
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={openEditModal}
                onDelete={setDeletingProject}
              />
            ))}
          </div>
        )}
      </div>

      <ProjectModal
        open={modalOpen}
        mode={modalMode}
        initialProject={editingProject}
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveProject}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        title={`Delete "${deletingProject?.name ?? ''}"?`}
        description="This permanently removes the project and all saved AI code reviews inside it. This action cannot be undone."
        confirmLabel="Delete project"
        loading={deleting}
        onCancel={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  );
}
