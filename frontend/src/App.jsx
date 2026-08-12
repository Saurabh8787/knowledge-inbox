import { useState } from "react";
import { useItems } from "./hooks/useItems.js";
import { AddItemForm } from "./components/AddItemForm.jsx";
import { ItemsList } from "./components/ItemsList.jsx";
import { QueryPanel } from "./components/QueryPanel.jsx";
import { AnswerDisplay } from "./components/AnswerDisplay.jsx";

export default function App() {
  const { items, loading, error, refresh } = useItems();
  const [result, setResult] = useState(null);

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col">
      <header className="border-b border-line px-6 py-5">
        <div className="flex items-baseline gap-2">
          <h1 className="font-display text-2xl font-medium tracking-tight text-ink">Knowledge Inbox</h1>
          <span className="font-mono text-xs text-muted">{items.length} saved</span>
        </div>
        <p className="mt-0.5 text-sm text-muted">Save notes and pages, then ask questions over what you've kept.</p>
      </header>

      <main className="grid flex-1 grid-cols-1 md:grid-cols-2">
        {/* Left pane: the inbox — capture + review */}
        <section className="border-b border-line px-6 py-6 md:border-b-0 md:border-r">
          <h2 className="mb-3 font-mono text-xs uppercase tracking-wider text-muted">Inbox</h2>
          <AddItemForm onAdded={refresh} />
          <div className="mt-6">
            <ItemsList items={items} loading={loading} error={error} />
          </div>
        </section>

        {/* Right pane: the reading room — ask + read the answer */}
        <section className="px-6 py-6">
          <h2 className="mb-3 font-mono text-xs uppercase tracking-wider text-muted">Ask</h2>
          <QueryPanel onResult={setResult} />
          <div className="mt-6">
            {result === null ? (
              <p className="font-mono text-sm text-muted">Submit a question to receive an answer with supporting sources.</p>
            ) : (
              <AnswerDisplay result={result} />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
