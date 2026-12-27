# Offline PDF Query

[![CI](https://github.com/AbhayPratap01/Offline-PDF-Intelligence-System/actions/workflows/ci.yml/badge.svg)](https://github.com/AbhayPratap01/Offline-PDF-Intelligence-System/actions/workflows/ci.yml)

Ask a question about your PDFs and get the exact passage, with its file name and page number. Everything runs in the browser: there is no server, no account and no AI service, and it works without internet.

**[Try the live demo](https://offline-pdf-intelligence-system.vercel.app)**. It includes a sample PDF.

![A question answered from a sample PDF while offline](docs/screenshot.png)

## What it does

- Reads PDF, TXT, MD, CSV and JSON files on your device
- Searches all open documents together and shows the three best passages
- Highlights the words that matched, so you can see why a passage was chosen
- Works offline after the first visit, and can be installed as an app

## How it works

```mermaid
flowchart LR
    F[Your file] --> P[PDF.js<br/>text of each page]
    P --> S[Short passages<br/>cut at sentence ends]
    S --> I[Word index]
    Q[Your question] --> B[BM25 ranking]
    I --> B
    B --> R[Passages with<br/>file and page]
```

The search is about 100 lines with no libraries, in [`src/lib/retrieval.ts`](src/lib/retrieval.ts). BM25 is the ranking method behind many search engines: rare words count more than common ones, repeated words help less each time, and long passages get no unfair advantage.

## Decisions and trade-offs

**Showing passages instead of writing answers.** A language model could write a smoother answer, but it could also make one up. Here you always see the original text and can check the page.

**BM25 instead of embeddings.** It needs no model download, works on any device and can explain each result. The cost is that it matches words, not meaning: a question about "salary" will not find "pay".

**Privacy that the browser enforces.** A [Content Security Policy](vercel.json) blocks connections to any other server. Even a bug or a harmful library could not upload your file with a normal web request.

**Offline from the first visit.** A service worker stores the whole app at once, including the PDF reader, not only the parts you have already used.

## Run it

You need Node.js 22.12 or later.

```bash
git clone https://github.com/AbhayPratap01/Offline-PDF-Intelligence-System.git
cd Offline-PDF-Intelligence-System
npm install
npm run dev
```

Offline mode works in the production build: `npm run build`, then `npm run preview`.

## Tests

```bash
npm run check   # lint, tests, types and build
```

There are 12 tests. They cover ranking, page numbers, several documents, Hindi text, documents of 1,000 pages, and reading a real PDF.

## Limits

- Scanned PDFs are images, so no text can be read from them. The app tells you when this happens.
- Languages written without spaces between words, such as Chinese, are not supported well.
- Documents are kept only until you close or reload the page.

## Background

This project began as Sankalan, my team's entry in Smart India Hackathon 2025, where we reached the national finals as a team of four. The first interface was generated with Lovable. In December 2026, I rebuilt it with an AI coding assistant, which wrote most of the new code: page numbers, highlighting, real offline support, the security policy and the tests.

## License

[MIT](LICENSE)
