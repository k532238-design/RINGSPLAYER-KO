// Korean translation checker: `pnpm check:i18n`.
// Errors: unreadable JSON, empty translation, a placeholder in the Korean that the English does not have,
// a placeholder the English has that the Korean dropped. Warnings: a glossary term whose Korean word is absent
// (a sentence may legitimately reword it, so this never fails the run by itself).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = ["glossary", "rules", "ui"];
let errors = 0;
let warnings = 0;
let total = 0;
const seen = new Map();
const dicts = {};

for (const name of files) {
  const path = join(root, "src/ui/i18n/ko", `${name}.json`);
  let dict;
  try {
    dict = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    console.error(`ERROR ${name}.json: ${error.message}`);
    errors += 1;
    continue;
  }
  dicts[name] = dict;
  for (const [en, ko] of Object.entries(dict)) {
    total += 1;
    if (typeof ko !== "string" || ko.trim() === "") {
      console.error(`ERROR ${name}.json empty translation: ${JSON.stringify(en)}`);
      errors += 1;
      continue;
    }
    const placeholders = (text) => new Set([...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1]));
    const enPh = placeholders(en);
    const koPh = placeholders(ko);
    for (const ph of koPh) {
      if (!enPh.has(ph)) {
        console.error(`ERROR ${name}.json placeholder {${ph}} not in English: ${JSON.stringify(en)} -> ${JSON.stringify(ko)}`);
        errors += 1;
      }
    }
    for (const ph of enPh) {
      if (!koPh.has(ph)) {
        console.error(`ERROR ${name}.json placeholder {${ph}} dropped: ${JSON.stringify(en)} -> ${JSON.stringify(ko)}`);
        errors += 1;
      }
    }
    if (seen.has(en) && seen.get(en) !== ko) {
      console.error(`ERROR duplicate key with different translations: ${JSON.stringify(en)}`);
      errors += 1;
    }
    seen.set(en, ko);
  }
}

const glossary = dicts.glossary ?? {};
for (const name of ["rules", "ui"]) {
  for (const [en, ko] of Object.entries(dicts[name] ?? {})) {
    for (const [term, word] of Object.entries(glossary)) {
      if (term.length < 4) continue;
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
      if (re.test(en) && !ko.includes(word)) {
        warnings += 1;
        if (warnings <= 20) console.warn(`WARN ${name}.json glossary ${term} -> ${word} absent: ${JSON.stringify(en)} -> ${JSON.stringify(ko)}`);
      }
    }
  }
}

console.log(`i18n: ${total} entries, ${errors} errors, ${warnings} glossary warnings`);
process.exit(errors === 0 ? 0 : 1);
