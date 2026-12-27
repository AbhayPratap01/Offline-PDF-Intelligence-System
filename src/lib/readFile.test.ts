import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { joinBrokenWords, readFile } from "./readFile";

// Vite turns this import into a web address. In Node, PDF.js needs a module path instead.
vi.mock("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url", () => ({
  default: "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
}));

const sample = () => new File([readFileSync("public/sample.pdf")], "sample.pdf");

describe("readFile", () => {
  it("reads a real PDF page by page", async () => {
    const { name, pages } = await readFile(sample());
    expect(name).toBe("sample.pdf");
    expect(pages.map(({ number }) => number)).toEqual([1, 2, 3]);
    expect(pages[1].text).toContain("fifty rupees");
  });

  it("reads text files", async () => {
    const { pages } = await readFile(new File(["hello world"], "note.TXT"));
    expect(pages).toEqual([{ number: 1, text: "hello world" }]);
  });

  it("explains files that cannot be used", async () => {
    await expect(readFile(new File(["x"], "photo.png"))).rejects.toThrow("Only PDF");
    await expect(readFile(new File(["  "], "blank.txt"))).rejects.toThrow("No text was found");
    await expect(readFile(new File(["broken"], "broken.pdf"))).rejects.toThrow("could not be read");
  });

  it("joins words that were split at the end of a line", () => {
    expect(joinBrokenWords("infor-\nmation, Anglo-\nIndian")).toBe("information, Anglo-\nIndian");
  });
});
