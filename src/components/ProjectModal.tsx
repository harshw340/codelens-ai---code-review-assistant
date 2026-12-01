import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { LANGUAGE_OPTIONS, type Project, type SupportedLanguage } from '../types';

interface ProjectModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialProject?: Project | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    description: string;
    defaultLanguage: SupportedLanguage;
  }) => Promise<void>;
}

export function ProjectModal({
  open,
  mode,
  initialProject,
  submitting,
  onClose,
  onSubmit,
}: ProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>('javascript');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(initialProject?.name ?? '');
      setDescription(initialProject?.description ?? '');
      setDefaultLanguage(initialProject?.defaultLanguage ?? 'javascript');
      setError('');
    }
  }, [open, initialProject]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Project name is required.');
      return;
    }
    if (trimmedName.length > 80) {
      setError('Project name must be 80 characters or fewer.');
      return;
    }
    setError('');
    await onSubmit({
      name: trimmedName,
      description: description.trim(),
      defaultLanguage,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="project-modal-title" className="font-display text-base font-semibold text-slate-900">
            {mode === 'create' ? 'Create project' : 'Edit project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="project-name-input" className="block text-sm font-medium text-slate-700">
              Project name
            </label>
            <input
              id="project-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              placeholder="e.g. Payment API Service"
              required
              autoFocus
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label htmlFor="project-desc-input" className="block text-sm font-medium text-slate-700">
              Description <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="project-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
              placeholder="Brief summary of the codebase or module being reviewed"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label htmlFor="project-lang-select" className="block text-sm font-medium text-slate-700">
              Default language
            </label>
            <select
              id="project-lang-select"
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value as SupportedLanguage)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              {submitting
                ? mode === 'create'
                  ? 'Creating...'
                  : 'Saving...'
                : mode === 'create'
                  ? 'Create project'
                  : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
