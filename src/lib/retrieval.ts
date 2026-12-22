/**
 * Client-side lexical retrieval with BM25.
 *
 * Documents are split into sentence-sized passages, and each passage is ranked against the
 * query with Okapi BM25. That rewards rare, informative terms and normalises for passage
 * length. Everything runs in the browser, so no document text ever leaves the device.
 */

export interface SourceDocument {
  name: string;
  text: string;
}

export interface Passage {
  docName: string;
  text: string;
  tokens: string[];
}

export interface SearchHit {
  docName: string;
  text: string;
  /** Raw BM25 score (unbounded). */
  score: number;
  /** Share of distinct query terms found in the passage, 0–1. Easy to show to users. */
  coverage: number;
}

const STOP_WORDS = new Set(
  "a an and are as at be but by for from has have how i if in into is it its of on or so that the their then there these this to was were what when where which who why will with you your does do did can".split(" "),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

/** Splits text into passages of roughly one to three sentences. */
export function splitPassages(doc: SourceDocument, maxChars = 400): Passage[] {
  const sentences = doc.text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const passages: Passage[] = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > maxChars) {
      passages.push({ docName: doc.name, text: current, tokens: tokenize(current) });
      current = "";
    }
    current = current ? `${current} ${sentence}` : sentence;
  }
  if (current) passages.push({ docName: doc.name, text: current, tokens: tokenize(current) });
  return passages.filter((p) => p.tokens.length > 0);
}

export function search(query: string, docs: SourceDocument[], limit = 3, k1 = 1.5, b = 0.75): SearchHit[] {
  const queryTerms = [...new Set(tokenize(query))];
  const passages = docs.flatMap((d) => splitPassages(d));
  if (queryTerms.length === 0 || passages.length === 0) return [];

  const avgLength = passages.reduce((sum, p) => sum + p.tokens.length, 0) / passages.length;
  const docFreq = new Map<string, number>();
  for (const term of queryTerms) {
    docFreq.set(term, passages.filter((p) => p.tokens.includes(term)).length);
  }

  const hits: SearchHit[] = [];
  for (const p of passages) {
    const tf = new Map<string, number>();
    for (const t of p.tokens) tf.set(t, (tf.get(t) ?? 0) + 1);

    let score = 0;
    let matched = 0;
    for (const term of queryTerms) {
      const f = tf.get(term) ?? 0;
      if (!f) continue;
      matched += 1;
      const n = docFreq.get(term) ?? 0;
      const idf = Math.log(1 + (passages.length - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * p.tokens.length) / avgLength)));
    }
    if (score > 0) hits.push({ docName: p.docName, text: p.text, score, coverage: matched / queryTerms.length });
  }

  return hits.sort((x, y) => y.score - x.score).slice(0, limit);
}
