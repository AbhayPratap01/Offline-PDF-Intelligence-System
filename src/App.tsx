import { useMemo, useState } from "react";
import { DocumentPanel, type FileProblem } from "./components/DocumentPanel";
import { OfflineStatus } from "./components/OfflineStatus";
import { QuestionPanel } from "./components/QuestionPanel";
import { readFile } from "./lib/readFile";
import { buildIndex, type Document } from "./lib/retrieval";

function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  const [reading, setReading] = useState<string | null>(null);
  const index = useMemo(() => buildIndex(documents), [documents]);

  const addFiles = async (files: File[]) => {
    setProblems([]);

    // One at a time, so several large PDFs do not fill the memory together.
    for (const file of files) {
      setReading(file.name);
      try {
        const document = await readFile(file);
        // Opening a file with the same name again replaces the old copy.
        setDocuments((current) => [...current.filter(({ name }) => name !== file.name), document]);
      } catch (error) {
        const message = error instanceof Error ? error.message : "The file could not be read.";
        setProblems((current) => [...current, { name: file.name, message }]);
      }
    }
    setReading(null);
  };

  const addSample = async () => {
    try {
      const response = await fetch("/sample.pdf");
      await addFiles([new File([await response.blob()], "sample-college-handbook.pdf")]);
    } catch {
      setProblems([{ name: "Sample", message: "The sample could not be loaded." }]);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-4 px-5 pb-8 pt-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Offline PDF Query</h1>
          <p className="mt-2 max-w-xl text-stone-600">
            Ask questions about your documents and see the exact passage and page. Your files never
            leave this device.
          </p>
        </div>
        <OfflineStatus />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-6 px-5 pb-12 lg:grid-cols-[20rem_1fr]">
        <DocumentPanel
          documents={documents}
          problems={problems}
          reading={reading}
          onAdd={addFiles}
          onAddSample={addSample}
          onRemove={(id) => setDocuments((current) => current.filter((item) => item.id !== id))}
        />
        <QuestionPanel index={index} hasDocuments={documents.length > 0} />
      </main>

      <footer className="border-t border-stone-200 px-5 py-6 text-center text-sm text-stone-600">
        Built by Abhay Pratap Singh ·{" "}
        <a
          href="https://github.com/AbhayPratap01/Offline-PDF-Intelligence-System"
          className="underline hover:text-stone-900"
        >
          Source code
        </a>
      </footer>
    </div>
  );
}

export default App;
