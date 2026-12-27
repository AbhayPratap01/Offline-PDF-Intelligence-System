/**
 * Finds the passages that best answer a question, using BM25.
 *
 * BM25 is the ranking method behind many search engines. Rare words count more than common
 * ones, repeated words help less each time, and long passages get no unfair advantage.
 */

export interface Page {
  number: number;
  text: string;
}

export interface Document {
  id: string;
  name: string;
  pages: Page[];
}

export interface Passage {
  documentId: string;
  documentName: string;
  page: number;
  text: string;
}

export interface SearchResult extends Passage {
  score: number;
  /** Question words found in this passage, and all the words that were searched for. */
  matched: string[];
  terms: string[];
}

interface IndexedPassage {
  passage: Passage;
  length: number;
  counts: Map<string, number>;
}

export interface SearchIndex {
  passages: IndexedPassage[];
  averageLength: number;
  /** In how many passages each word appears. */
  frequency: Map<string, number>;
}

const MAX_PASSAGE_LENGTH = 450;

// Standard BM25 settings: how quickly repeats stop helping, and how much length matters.
const K1 = 1.5;
const B = 0.75;

const STOP_WORDS = new Set(
  ("a about an and any are as at be been but by can could did do does for from had has have how i if in " +
    "into is it its me my of on or our shall should so tell than that the their them then there these " +
    "they this those to was we were what when where which who whom whose why will with would you your").split(
    " "
  )
);

/** Joins simple plurals, so that "fines" also finds "fine". */
export function normalizeWord(word: string): string {
  const lower = word.toLowerCase();
  if (lower.length > 4 && lower.endsWith("ies")) return `${lower.slice(0, -3)}y`;
  if (lower.length > 3 && lower.endsWith("s") && !/(ss|us|is)$/.test(lower)) return lower.slice(0, -1);
  return lower;
}

export function tokenize(text: string): string[] {
  return (text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .filter((word) => !STOP_WORDS.has(word.toLowerCase()))
    .map(normalizeWord);
}

/** Splits a page at sentence ends into passages that are short enough to read at a glance. */
export function splitPassages(text: string): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .flatMap(splitLongSentence);

  const passages: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (current && current.length + sentence.length > MAX_PASSAGE_LENGTH) {
      passages.push(current);
      current = "";
    }
    current = current ? `${current} ${sentence}` : sentence;
  }
  if (current) passages.push(current);

  return passages;
}

/** Tables and lists may have no full stops, so very long text is cut between words. */
function splitLongSentence(sentence: string): string[] {
  return sentence.match(new RegExp(`.{1,${MAX_PASSAGE_LENGTH}}(?:\\s|$)|\\S+`, "gu")) ?? [];
}

/** Does the slow work once, so that each question is answered quickly. */
export function buildIndex(documents: Document[]): SearchIndex {
  const passages: IndexedPassage[] = [];
  const frequency = new Map<string, number>();

  for (const { id, name, pages } of documents) {
    for (const page of pages) {
      for (const text of splitPassages(page.text)) {
        const words = tokenize(text);
        if (words.length === 0) continue;

        const counts = new Map<string, number>();
        for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
        for (const word of counts.keys()) frequency.set(word, (frequency.get(word) ?? 0) + 1);

        passages.push({
          passage: { documentId: id, documentName: name, page: page.number, text: text.trim() },
          length: words.length,
          counts,
        });
      }
    }
  }

  const totalLength = passages.reduce((sum, { length }) => sum + length, 0);
  return { passages, frequency, averageLength: totalLength / (passages.length || 1) };
}

export function search(index: SearchIndex, question: string, limit = 3): SearchResult[] {
  const terms = [...new Set(tokenize(question))];
  const total = index.passages.length;

  return index.passages
    .map(({ passage, length, counts }) => {
      const matched = terms.filter((term) => counts.has(term));
      const lengthPenalty = 1 - B + (B * length) / index.averageLength;

      const score = matched.reduce((sum, term) => {
        const count = counts.get(term) ?? 0;
        const containing = index.frequency.get(term) ?? 0;
        const rarity = Math.log(1 + (total - containing + 0.5) / (containing + 0.5));
        return sum + (rarity * count * (K1 + 1)) / (count + K1 * lengthPenalty);
      }, 0);

      return { ...passage, score, matched, terms };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
