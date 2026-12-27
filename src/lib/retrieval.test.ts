import { describe, expect, it } from "vitest";
import { buildIndex, search, splitPassages, tokenize, type Document } from "./retrieval";

const doc = (name: string, ...pages: string[]): Document => ({
  id: name,
  name,
  pages: pages.map((text, i) => ({ number: i + 1, text })),
});

const ask = (documents: Document[], question: string) => search(buildIndex(documents), question);

describe("search", () => {
  const library = doc(
    "library.pdf",
    "The library opens at nine in the morning. Bring your card.",
    "Late books cost five rupees a day. Fines are paid at the desk.",
    "Books can be renewed twice."
  );

  it("finds the right passage and page", () => {
    const [best] = ask([library], "What is the fine for late books?");
    expect(best).toMatchObject({ documentName: "library.pdf", page: 2 });
    expect(best.matched).toEqual(["fine", "late", "book"]);
  });

  it("names the right document when there are several", () => {
    const hostel = doc("hostel.pdf", "The hostel gate closes at ten at night.");
    expect(ask([library, hostel], "When does the gate close?")[0].documentName).toBe("hostel.pdf");
  });

  it("ranks a rare word above a common one", () => {
    const pages = ["Exam rules. Exam dates.", "Exam hall. Exam seats.", "Exam scholarship."];
    expect(ask([doc("exam.pdf", ...pages)], "exam scholarship")[0].page).toBe(3);
  });

  it("returns nothing when no word matches or the question is empty", () => {
    expect(ask([library], "quantum physics")).toEqual([]);
    expect(ask([library], "what is the")).toEqual([]);
    expect(ask([library], "")).toEqual([]);
    expect(ask([], "books")).toEqual([]);
  });

  it("works for scripts other than Latin", () => {
    const hindi = doc("hindi.txt", "पुस्तकालय सुबह नौ बजे खुलता है।");
    expect(ask([hindi], "पुस्तकालय")[0].page).toBe(1);
  });

  it("answers quickly from a long document", () => {
    const pages = Array.from({ length: 1000 }, (_, i) => `Section ${i} describes rule ${i}. `.repeat(20));
    const index = buildIndex([doc("long.pdf", ...pages)]);
    const startedAt = performance.now();
    expect(search(index, "rule 777")[0].page).toBe(778);
    expect(performance.now() - startedAt).toBeLessThan(500);
  });
});

describe("text handling", () => {
  it("joins plurals and drops filler words", () => {
    expect(tokenize("What are the Policies on fines?")).toEqual(["policy", "fine"]);
    expect(tokenize("class status analysis")).toEqual(["class", "status", "analysis"]);
  });

  it("keeps passages short without losing words, even with no full stops", () => {
    const text = Array.from({ length: 400 }, (_, i) => `cell${i}`).join(" ");
    const passages = splitPassages(text);
    expect(Math.max(...passages.map((p) => p.length))).toBeLessThanOrEqual(451);
    expect(passages.join(" ").split(/\s+/)).toEqual(text.split(" "));
  });
});
