import { useRef, useState, type DragEvent } from "react";
import { ACCEPTED_FILES } from "../lib/readFile";
import type { Document } from "../lib/retrieval";

export interface FileProblem {
  name: string;
  message: string;
}

interface Props {
  documents: Document[];
  problems: FileProblem[];
  reading: string | null;
  onAdd: (files: File[]) => void;
  onAddSample: () => void;
  onRemove: (id: string) => void;
}

export function DocumentPanel(props: Props) {
  const { documents, problems, reading, onAdd, onAddSample, onRemove } = props;
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    if (!reading) onAdd([...event.dataTransfer.files]);
  };

  return (
    <section aria-labelledby="documents-title" className="min-w-0">
      <h2 id="documents-title" className="mb-3 text-lg font-bold">
        Documents
      </h2>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILES}
        className="hidden"
        aria-label="Choose documents"
        onChange={(event) => {
          onAdd([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={reading !== null}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={`w-full rounded-lg border-2 border-dashed px-4 py-8 text-center transition disabled:cursor-wait ${
          dragging ? "border-stone-900 bg-yellow-100" : "border-stone-400 bg-white hover:border-stone-900"
        }`}
      >
        <span className="block break-words font-semibold">
          {reading ? `Reading ${reading}...` : "Choose files or drop them here"}
        </span>
        <span className="mt-1 block text-sm text-stone-600">PDF, TXT, MD, CSV or JSON, up to 50 MB</span>
      </button>

      {documents.length === 0 && !reading && (
        <button
          type="button"
          onClick={onAddSample}
          className="mt-3 text-sm font-medium underline hover:text-stone-600"
        >
          No file to hand? Try a sample PDF
        </button>
      )}

      {problems.length > 0 && (
        <ul role="alert" className="mt-4 space-y-2">
          {problems.map(({ name, message }, i) => (
            <li
              key={`${name}-${i}`}
              className="break-words rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"
            >
              <strong>{name}:</strong> {message}
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-4 divide-y divide-stone-200">
        {documents.map(({ id, name, pages }) => (
          <li key={id} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{name}</p>
              <p className="text-sm text-stone-600">
                {pages.length} {pages.length === 1 ? "page" : "pages"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(id)}
              aria-label={`Remove ${name}`}
              className="shrink-0 text-sm text-stone-600 underline hover:text-red-700"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
