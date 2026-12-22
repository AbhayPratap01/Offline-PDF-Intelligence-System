# Sankalan: Offline PDF Intelligence System

**Ask questions about your documents, privately, even with no internet connection.** Sankalan extracts text from PDFs and text files **entirely in the browser**, ranks passages with **BM25** and answers with the most relevant passage, citing its source. No document ever leaves your device, and no external AI API is called.

**Live demo:** https://offline-pdf-intelligence-system.vercel.app

![Sankalan upload screen](public/screenshot.png)

## Features
- **Private by design:** parsing, indexing and search all run client-side, with no backend and no API keys.
- **Works offline:** a service worker caches the app, and an online/offline banner shows the connection status.
- **PDF + text ingestion:** PDF.js (in a Web Worker) extracts text page by page. TXT, Markdown, CSV and JSON are also supported.
- **BM25 retrieval across all uploaded files:** documents are split into passages of a few sentences, scored with Okapi BM25 (IDF-weighted, length-normalised) and stripped of stop-words.
- **Cited, explainable answers:** every answer names its source file, shows the passage, and reports what share of the question's key terms it matched.
- **Voice input:** ask questions using the Web Speech API, where the browser supports it.
- **Polished UI:** React + TypeScript + Tailwind CSS + shadcn/ui, with tabs for Upload, Ask, Documents and a demo bot.

## How it works
```
File ──▶ PDF.js text extraction (Web Worker) ──▶ passages (≈1–3 sentences)
                                                    │
Question ──▶ tokenise + stop-word removal ──▶ BM25 ranking over all passages ──▶ top passage + source + term coverage
```
The retrieval code is in [`src/lib/retrieval.ts`](src/lib/retrieval.ts): about 100 lines with no dependencies.

**Why BM25 rather than embeddings?** It needs no model download, runs instantly on any device, works offline from the first visit and its results are explainable. Adding local embeddings (e.g. transformers.js) for hybrid search is the next step.

## Tech stack
| Area | Tools |
| --- | --- |
| UI | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), lucide-react |
| Documents | pdfjs-dist (Web Worker) |
| Search | Custom BM25 implementation |
| Offline | Service worker, `navigator.onLine` status |
| Hosting | Vercel |

## Run locally
```bash
git clone https://github.com/AbhayPratap01/Offline-PDF-Intelligence-System.git
cd Offline-PDF-Intelligence-System
npm install
npm run dev      # http://localhost:8080 (or the port Vite prints)
npm run build    # production build in dist/
```

## Roadmap
- Hybrid search: BM25 plus local embeddings (transformers.js) with reciprocal-rank fusion
- On-device answer generation with a small local LLM (WebLLM)
- Persist the document index in IndexedDB between visits
- Highlight the retrieved passage in a PDF viewer
- OCR for scanned PDFs (tesseract.js)
