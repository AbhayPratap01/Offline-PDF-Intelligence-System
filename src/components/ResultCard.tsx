import { normalizeWord, type SearchResult } from "../lib/retrieval";

export function ResultCard({ result }: { result: SearchResult }) {
  const { documentName, page, text, matched, terms } = result;
  // Splitting with a capture group keeps the words, so no text is lost.
  const parts = text.split(/([\p{L}\p{M}\p{N}]+)/u);

  return (
    <li className="rounded-lg border border-stone-200 bg-white p-5">
      <p className="text-lg leading-relaxed [overflow-wrap:anywhere]">
        {parts.map((part, i) =>
          matched.includes(normalizeWord(part)) ? (
            <mark key={i} className="rounded-sm bg-yellow-200 px-0.5">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </p>
      <p className="mt-3 break-words text-sm text-stone-600">
        <strong className="text-stone-900">
          {documentName}, page {page}
        </strong>{" "}
        · {matched.length} of {terms.length} key {terms.length === 1 ? "word" : "words"} found
      </p>
    </li>
  );
}
