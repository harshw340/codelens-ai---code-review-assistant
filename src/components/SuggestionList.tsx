interface SuggestionListProps {
  title: string;
  subtitle: string;
  items: string[];
  emptyMessage: string;
}

export function SuggestionList({
  title,
  subtitle,
  items,
  emptyMessage,
}: SuggestionListProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">{emptyMessage}</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {items.map((item, idx) => (
            <li key={`${idx}-${item.slice(0, 24)}`} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
              <span className="mt-0.5 font-mono text-xs font-medium text-slate-400 tabular-nums shrink-0">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
