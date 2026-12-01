import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FileCode2, Loader2, Play } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { projectsApi } from '../api/projects';
import { reviewsApi } from '../api/reviews';
import { AppLayout } from '../components/AppLayout';
import { CodeEditor } from '../components/CodeEditor';
import { LanguageSelect } from '../components/LanguageSelect';
import { EmptyState, PageLoader } from '../components/Loader';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_MAP, type Project, type SupportedLanguage } from '../types';

const MAX_CODE_CHARS = 20_000;

export function EditorPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const [language, setLanguage] = useState<SupportedLanguage>('javascript');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    setLoadingProject(true);
    projectsApi
      .getById(projectId)
      .then(({ project: loaded }) => {
        if (!active) return;
        setProject(loaded);
        setLanguage(loaded.defaultLanguage);
        setCode(LANGUAGE_MAP[loaded.defaultLanguage]?.sampleCode ?? '');
      })
      .catch((err) => {
        if (!active) return;
        showToast(extractApiErrorMessage(err, 'Project not found.'), 'error');
      })
      .finally(() => {
        if (active) setLoadingProject(false);
      });

    return () => {
      active = false;
    };
  }, [projectId, showToast]);

  const charCount = code.length;
  const isTooLong = charCount > MAX_CODE_CHARS;
  const isEmpty = code.trim().length === 0;

  const handleLoadSample = () => {
    setCode(LANGUAGE_MAP[language]?.sampleCode ?? '');
  };

  const handleReviewCode = async () => {
    if (!project) return;
    if (isEmpty) {
      showToast('Please paste or write some code before requesting a review.', 'error');
      return;
    }
    if (isTooLong) {
      showToast(
        `Code exceeds the ${MAX_CODE_CHARS.toLocaleString()}-character limit. Trim the snippet and retry.`,
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await reviewsApi.create({
        projectId: project.id,
        language,
        code,
      });
      showToast('Code review completed and saved.', 'success');
      navigate(`/reviews/${created.id}`);
    } catch (err) {
      showToast(
        extractApiErrorMessage(err, 'AI review failed. Your code has been kept in the editor.'),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout
      breadcrumbs={[
        { label: 'Projects', to: '/projects' },
        { label: project?.name || 'Project', to: project ? `/projects/${project.id}` : '/projects' },
        { label: 'Code Editor' },
      ]}
      action={
        project && (
          <button
            type="button"
            onClick={handleReviewCode}
            disabled={submitting || isEmpty || isTooLong}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Reviewing your code...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Review code</span>
              </>
            )}
          </button>
        )
      }
    >
      {loadingProject ? (
        <PageLoader message="Preparing editor..." />
      ) : !project ? (
        <EmptyState
          title="Project not found"
          description="Select an existing project to open the Monaco code editor."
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
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-slate-900">
                Code Editor
              </h1>
              <p className="mt-0.5 text-sm text-slate-600">
                Paste source code below and run an automated review for readability, performance,
                and best practices.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LanguageSelect
                value={language}
                onChange={setLanguage}
                disabled={submitting}
              />
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
              >
                <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load sample</span>
              </button>
            </div>
          </div>

          {/* Monaco Editor Frame */}
          <div className="rounded-xl border border-slate-300 bg-[#1e1e1e] shadow-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-300">
              <span className="font-mono">
                snippet.{LANGUAGE_MAP[language]?.extension ?? 'txt'}
              </span>
              <span
                className={`font-mono tabular-nums ${
                  isTooLong ? 'text-red-400 font-semibold' : 'text-slate-400'
                }`}
              >
                {charCount.toLocaleString()} / {MAX_CODE_CHARS.toLocaleString()} chars
              </span>
            </div>

            <CodeEditor
              language={language}
              value={code}
              onChange={setCode}
              height="60vh"
              ariaLabel="Source code to review"
            />
          </div>

          {submitting && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
            >
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" aria-hidden="true" />
              <span>
                Reviewing your {LANGUAGE_MAP[language]?.label} code with Gemini. This usually takes
                3 to 15 seconds...
              </span>
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
