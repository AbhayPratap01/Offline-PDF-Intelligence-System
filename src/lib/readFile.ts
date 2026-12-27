import type { Document, Page } from "./retrieval";

const MAX_BYTES = 50 * 1024 * 1024;
const TEXT_FILE = /\.(txt|md|csv|json)$/i;

export const ACCEPTED_FILES = ".pdf,.txt,.md,.csv,.json";

/** Reads a file in the browser. Throws an Error whose message can be shown to the user. */
export async function readFile(file: File): Promise<Document> {
  if (file.size > MAX_BYTES) throw new Error("The file is larger than 50 MB.");

  let pages: Page[];
  if (/\.pdf$/i.test(file.name)) pages = await readPdf(file);
  else if (TEXT_FILE.test(file.name)) pages = [{ number: 1, text: await file.text() }];
  else throw new Error("Only PDF, TXT, MD, CSV and JSON files are supported.");

  if (pages.every(({ text }) => !text.trim())) {
    throw new Error("No text was found. If this is a scan, it contains only images.");
  }

  return { id: crypto.randomUUID(), name: file.name, pages };
}

async function readPdf(file: File): Promise<Page[]> {
  // PDF.js is large, so it is loaded only when the first PDF is opened.
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const worker = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
  GlobalWorkerOptions.workerSrc = worker.default;

  const task = getDocument({ data: await file.arrayBuffer() });

  try {
    const pdf = await task.promise;
    const pages: Page[] = [];

    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      const text = items
        .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""))
        .join("");
      pages.push({ number, text: joinBrokenWords(text) });
      page.cleanup();
    }

    return pages;
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === "PasswordException"
        ? "This PDF is protected by a password."
        : "This PDF could not be read. It may be damaged.",
      { cause: error }
    );
  } finally {
    await task.destroy();
  }
}

/** "infor-\nmation" becomes "information". */
export function joinBrokenWords(text: string): string {
  return text.replace(/(\p{Ll})-\n(\p{Ll})/gu, "$1$2");
}
