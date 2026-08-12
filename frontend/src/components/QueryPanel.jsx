import { useState } from "react";
import { api } from "../api/client.js";

export function QueryPanel({ onResult }) {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState("idle"); // idle | asking | error
  const [errorMessage, setErrorMessage] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;

    setStatus("asking");
    setErrorMessage(null);
    onResult?.(null); // clear previous answer while the new one loads
    try {
      const result = await api.query(trimmed);
      setStatus("idle");
      onResult?.({ question: trimmed, ...result });
    } catch (err) {
      setStatus("error");
      setErrorMessage(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask something about what you've saved…"
        rows={3}
        className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted focus:border-navy"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={status === "asking" || !question.trim()}
          className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status === "asking" ? "Thinking…" : "Ask"}
        </button>
        {status === "error" && <p className="text-sm text-red-700">{errorMessage}</p>}
      </div>
    </form>
  );
}
