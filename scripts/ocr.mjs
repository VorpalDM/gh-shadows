import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import english from "@tesseract.js-data/eng";
import { createWorker } from "tesseract.js";

const [pdf, output, ...selectors] = process.argv.slice(2);
if (!pdf || !output || !selectors.length || selectors.some(s => !/^\d+(?:-\d+)?$/.test(s))) {
  throw new Error("Usage: node scripts/ocr.mjs PDF OUTPUT PAGE [PAGE|FIRST-LAST ...]");
}
const pages = new Set();
for (const selector of selectors) {
  const [first, last = first] = selector.split("-").map(Number);
  if (first < 1 || last < first) throw new Error(`Invalid page selection ${selector}`);
  for (let page = first; page <= last; page++) pages.add(page);
}
await mkdir(output, { recursive: true });
const worker = await createWorker("eng", 1, {
  langPath: english.langPath,
  cachePath: path.resolve(output)
});
const index = [];
try {
  for (const page of [...pages].sort((a, b) => a - b)) {
    const stem = `page-${String(page).padStart(4, "0")}`;
    const target = path.join(output, stem);
    execFileSync("pdftoppm", ["-f", String(page), "-l", String(page), "-singlefile",
      "-r", "260", "-png", pdf, target]);
    const { data } = await worker.recognize(`${target}.png`, {}, { text: true, tsv: true });
    await writeFile(`${target}.txt`, data.text, "utf8");
    await writeFile(`${target}.tsv`, data.tsv, "utf8");
    const terms = data.tsv.split("\n").slice(1).flatMap(row => {
      const [level, , , , , , x, y, width, height, confidence, word] = row.split("\t");
      if (level !== "5" || !word?.trim()) return [];
      return [{ word, confidence: Number(confidence), bbox: [x, y, width, height].map(Number) }];
    });
    index.push({
      pdfPage: page, printedPage: null, text: `${stem}.txt`, tsv: `${stem}.tsv`,
      confidence: data.confidence, wordCount: terms.length,
      uncertainWords: terms.filter(term => term.confidence < 80),
      visuallyReviewed: false
    });
    await writeFile(path.join(output, "ocr-index.json"), JSON.stringify(index, null, 2) + "\n");
    console.log(`Indexed PDF page ${page} (${terms.length} words)`);
  }
} finally {
  await worker.terminate();
}
