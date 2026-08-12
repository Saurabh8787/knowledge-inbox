function formatTimestamp(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function TypeTag({ type }) {
  const isUrl = type === "url";
  return (
    <span
      className={`inline-block rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
        isUrl ? "bg-stamp/15 text-stamp" : "bg-navy/10 text-navy"
      }`}
    >
      {type}
    </span>
  );
}

export function ItemsList({ items, loading, error }) {
  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading saved items…</p>;
  }
  if (error) {
    return <p className="text-sm text-red-700">Couldn't load items: {error}</p>;
  }
  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-line px-4 py-6 text-center">
        <p className="font-display text-base text-muted">Your inbox is empty.</p>
        <p className="mt-1 text-sm text-muted">Add a note or URL above to get started.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="rounded-md border border-line bg-surface px-3 py-2.5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-sm leading-snug text-ink">
              {item.title || (item.type === "note" ? "Untitled note" : item.source)}
            </p>
            <TypeTag type={item.type} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-muted">
            <span>{formatTimestamp(item.created_at)}</span>
            <span>{item.content_length.toLocaleString()} chars</span>
            {item.source && item.type === "url" && (
              <a href={item.source} target="_blank" rel="noreferrer" className="truncate text-navy hover:underline">
                {item.source}
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
