import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { LANGUAGE_MAP, type SupportedLanguage } from '../types';

interface CodeEditorProps {
  language: SupportedLanguage;
  value: string;
  onChange?: (nextValue: string) => void;
  readOnly?: boolean;
  height?: string;
  ariaLabel?: string;
}

export function CodeEditor({
  language,
  value,
  onChange,
  readOnly = false,
  height = '60vh',
  ariaLabel = 'Source code editor',
}: CodeEditorProps) {
  const [monacoReady, setMonacoReady] = useState(false);
  const [fallbackToTextarea, setFallbackToTextarea] = useState(false);

  const monacoLang = LANGUAGE_MAP[language]?.monacoId ?? 'javascript';

  useEffect(() => {
    if (monacoReady) return;
    const timer = setTimeout(() => {
      if (!monacoReady) {
        setFallbackToTextarea(true);
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, [monacoReady]);

  if (fallbackToTextarea) {
    return (
      <div className="overflow-hidden rounded-b-xl bg-[#1e1e1e]" style={{ height }}>
        <textarea
          aria-label={ariaLabel}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
          spellCheck={false}
          className="h-full w-full resize-none bg-[#1e1e1e] p-4 font-mono text-sm leading-6 text-slate-100 focus:outline-none"
        />
      </div>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-b-xl bg-[#1e1e1e]"
      data-testid="monaco-editor-container"
    >
      <Editor
        height={height}
        language={monacoLang}
        value={value}
        onChange={(v) => onChange?.(v ?? '')}
        onMount={() => setMonacoReady(true)}
        theme="vs-dark"
        loading={
          <div className="flex h-full min-h-[280px] items-center justify-center bg-[#1e1e1e] text-xs text-slate-400">
            Loading editor...
          </div>
        }
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
          lineNumbersMinChars: 3,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          automaticLayout: true,
          padding: { top: 14, bottom: 14 },
          ariaLabel,
        }}
      />
    </div>
  );
}
