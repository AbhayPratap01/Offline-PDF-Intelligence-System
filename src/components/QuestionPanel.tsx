import { useState, type FormEvent } from "react";
import { search, tokenize, type SearchIndex } from "../lib/retrieval";
import { ResultCard } from "./ResultCard";

interface Props {
  index: SearchIndex;
  hasDocuments: boolean;
}

export function QuestionPanel({ index, hasDocuments }: Props) {
  const [draft, setDraft] = useState("");
  const [question, setQuestion] = useState("");

  // Worked out from the current documents, so a removed file never stays in the results.
  const results = question ? search(index, question) : [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setQuestion(draft.trim());
  };

  return (
    <section aria-labelledby="question-title" className="min-w-0">
      <h2 id="question-title" className="mb-3 text-lg font-bold">
        Question
      </h2>

      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={!hasDocuments}
          aria-labelledby="question-title"
          placeholder={hasDocuments ? "What is the fine for late books?" : "Add a document first"}
          className="min-w-0 flex-1 rounded-lg border border-stone-400 bg-white px-4 py-3 text-lg placeholder:text-stone-500 focus:outline-2 focus:outline-offset-1 focus:outline-stone-900 disabled:bg-stone-100"
        />
        <button
          type="submit"
          disabled={!hasDocuments || !draft.trim()}
          className="rounded-lg bg-stone-900 px-6 py-3 font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Search
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {!question && (
          <p className="text-stone-600">
            You get the original text with its page number, not a rewritten answer, so you can check
            it yourself.
          </p>
        )}

        {question && hasDocuments && results.length === 0 && (
          <p>
            {tokenize(question).length === 0 ? (
              <>
                <strong>“{question}”</strong> has no key word to search for. Add the topic, such as
                “why was the project delayed”.
              </>
            ) : (
              <>
                Nothing in your documents matches <strong>“{question}”</strong>. Try words that the
                document itself would use.
              </>
            )}
          </p>
        )}

        {results.length > 0 && (
          <>
            <p className="mb-4 text-stone-600">
              Best passages for <strong className="text-stone-900">“{question}”</strong>
            </p>
            <ol className="space-y-4">
              {results.map((result, i) => (
                <ResultCard key={`${result.documentId}-${result.page}-${i}`} result={result} />
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}
