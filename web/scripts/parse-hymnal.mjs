#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE = resolve(__dirname, "../../HINÁRIO NOVO CORRETO.docx (1).md");
const OUT = resolve(__dirname, "../src/data/hymns.json");

const raw = readFileSync(SOURCE, "utf8");

// A hymn header looks like one of:
//   **01- Convite gentil**
//   **02 \- Eu confesso**
//   **07- Misericórdia, Senhor, Misericórdia\!**
// distinguishing feature: the whole line is the bolded number+title, ending right after **
// Separator between number and title: `-`, `\-`, `\.`, or `–` (em-dash)
const HEADER_RE = /^\s*\*\*\s*(\d{1,3})\s*(?:\\?[-.]|–)\s*([^*]+?)\s*\*\*\s*$/;

const unescape = (s) =>
  s
    .replace(/\\([\-.!?:;,'"`/])/g, "$1")
    .replace(/ /g, " ")
    .trim();

const lines = raw.split(/\r?\n/);

const hymns = [];
let current = null;
let buffer = [];

const flush = () => {
  if (current) {
    current.lyrics = buffer
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    hymns.push(current);
  }
  current = null;
  buffer = [];
};

for (const line of lines) {
  const m = line.match(HEADER_RE);
  if (m) {
    flush();
    const number = parseInt(m[1], 10);
    const title = unescape(m[2]);
    current = { number, title };
    continue;
  }
  if (current) {
    // unescape inline characters for readability
    buffer.push(unescape(line.replace(/\s+$/g, "")));
  }
}
flush();

// Sanity checks
const seen = new Map();
const dupes = [];
for (const h of hymns) {
  if (seen.has(h.number)) dupes.push(h.number);
  else seen.set(h.number, h);
}

const min = Math.min(...hymns.map((h) => h.number));
const max = Math.max(...hymns.map((h) => h.number));
const missing = [];
for (let n = min; n <= max; n++) {
  if (!seen.has(n)) missing.push(n);
}

// Keep one entry per number (first occurrence wins) and sort
const unique = [...seen.values()].sort((a, b) => a.number - b.number);

writeFileSync(OUT, JSON.stringify(unique, null, 2) + "\n", "utf8");

console.log(`Parsed ${hymns.length} headers, ${unique.length} unique hymns.`);
console.log(`Range: ${min}..${max}`);
if (dupes.length) console.log(`Duplicate numbers (kept first): ${dupes.join(", ")}`);
if (missing.length) console.log(`Missing numbers in range: ${missing.join(", ")}`);
console.log(`Wrote ${OUT}`);
