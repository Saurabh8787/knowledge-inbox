import { useState } from "react";
import { api } from "../api/client.js";

const MODES = [
  { key: "note", label: "Note" },
  { key: "url", label: "URL" },
];

export function AddItemForm({ onAdded }) {
  const [mode, setMode] = useState("note");
  const [value, setValue] = useState("");
  const [status, setStatus] = useState("idle"); // idle | saving | error
  const [errorMessage, setErrorMessage] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;

    setStatus("saving");
    setErrorMessage(null);
    try {
      const result = mode === "note" ? await api.ingestNote(trimmed) : await api.ingestUrl(trimmed);
      setValue("");
      setStatus("idle");
      onAdded?.(result);
    } catch (err) {
      setStatus("error");
      setErrorMessage(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-1 rounded-md border border-line bg-paper p-1 w-fit">
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => {
              setMode(m.key);
              setErrorMessage(null);
              setStatus("idle");
            }}
            className={`rounded px-3 py-1 text-sm font-mono transition-colors ${
              mode === m.key ? "bg-navy text-white" : "text-muted hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === "note" ? (
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or write a note to save…"
          rows={4}
          className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted focus:border-navy"
        />
      ) : (
        <input
          type="url"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://example.com/article"
          className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted focus:border-navy"
        />
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={status === "saving" || !value.trim()}
          className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status === "saving" ? (mode === "url" ? "Fetching…" : "Saving…") : "Add to inbox"}
        </button>
        {status === "error" && <p className="text-sm text-red-700">{errorMessage}</p>}
      </div>
    </form>
  );
}
