import { Link } from 'react-router-dom';
import { Code2, Pencil, Trash2 } from 'lucide-react';
import { formatRelativeDate, LANGUAGE_MAP, type Project } from '../types';

interface ProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export function ProjectCard({ project, onEdit, onDelete }: ProjectCardProps) {
  const langLabel = LANGUAGE_MAP[project.defaultLanguage]?.label ?? project.defaultLanguage;
  const reviewCount = project.reviewCount ?? 0;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-3">
          <Link
            to={`/projects/${project.id}`}
            className="font-display text-base font-semibold text-slate-900 hover:text-blue-700 transition-colors line-clamp-1"
          >
            {project.name}
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(project)}
              aria-label={`Edit ${project.name}`}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600 transition-colors"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(project)}
              aria-label={`Delete ${project.name}`}
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-blue-600 transition-colors"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="mt-2 min-h-[2.5rem] text-sm leading-relaxed text-slate-600 line-clamp-2">
          {project.description || 'No description added yet.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
          <span className="font-medium text-slate-700">{langLabel}</span>
          <span aria-hidden="true">·</span>
          <span>
            {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
          </span>
          {project.averageScore !== null && project.averageScore !== undefined && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700">Avg {project.averageScore}/100</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatRelativeDate(project.createdAt)}</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <Link
          to={`/projects/${project.id}`}
          className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          View details
        </Link>
        <Link
          to={`/projects/${project.id}/editor`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Review code</span>
        </Link>
      </div>
    </article>
  );
}
