const CITATION_RE = /\[(\d+)\]/g;

function renderAnswerWithCitations(text) {
  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = CITATION_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={key++}>{text.slice(lastIndex, match.index)}</span>);
    }
    const ref = match[1];
    parts.push(
      <a
        key={key++}
        href={`#source-${ref}`}
        className="mx-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-navy/10 px-1 align-super font-mono text-[10px] font-medium text-navy no-underline hover:bg-navy/20"
      >
        {ref}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }
  parts.push(<span key={key++}>{text.slice(lastIndex)}</span>);
  return parts;
}

function SourceStub({ source }) {
  return (
    <li
      id={`source-${source.ref}`}
      className="scroll-mt-4 rounded-md border border-dashed border-line bg-surface px-3 py-2.5"
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-navy font-mono text-[11px] font-medium text-white">
          {source.ref}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-display text-sm text-ink">{source.title || source.source || "Note"}</p>
            <span className="shrink-0 font-mono text-[10px] text-muted">
              chunk {source.chunkIndex} · {(source.score * 100).toFixed(1)}%
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{source.snippet}</p>
        </div>
      </div>
    </li>
  );
}

export function AnswerDisplay({ result }) {
  if (!result) return null;

  return (
    <div className="space-y-4">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted">You asked</p>
        <p className="mt-1 font-display text-base text-ink">{result.question}</p>
      </div>

      <div className="rounded-md border border-line bg-surface p-4">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
          {renderAnswerWithCitations(result.answer)}
        </p>
      </div>

      {result.sources.length > 0 && (
        <div>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">Sources</p>
          <ul className="space-y-2">
            {result.sources.map((source) => (
              <SourceStub key={source.ref} source={source} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
