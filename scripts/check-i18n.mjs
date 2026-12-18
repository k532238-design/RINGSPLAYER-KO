// Korean translation checker: `pnpm check:i18n`.
// Errors: unreadable JSON, empty translation, a placeholder in the Korean that the English does not have,
// a placeholder the English has that the Korean dropped. Warnings: a glossary term whose Korean word is absent
// (a sentence may legitimately reword it, so this never fails the run by itself).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = ["glossary", "names", "rules", "ui", "play"];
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
for (const name of ["names", "rules", "ui"]) {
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

// 2.0단계: player card translations (src/ui/i18n/ko/cards/player-cards.json), checked against the English originals in
// data/cards (which stay untouched). Every player card must have a name, traits and text; empty translations, icon tokens
// ([willpower], [attack], …) whose kind or count differs from the English, and <b>/<i> tags whose count differs or that are
// unbalanced in the Korean are errors.
const cardNorm = (value) => (value ?? "").replace(/\r\n/g, "\n");
const cardNormTags = (text) => cardNorm(text).replace(/<b\./g, "<b>");
const cardIcons = (text) => {
  const counts = {};
  for (const match of cardNorm(text).matchAll(/\[([a-z0-9-]+)\]/gi)) {
    const name = match[1].toLowerCase();
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return JSON.stringify(Object.entries(counts).sort());
};
const cardTags = (text) => {
  const counts = {};
  for (const match of cardNormTags(text).matchAll(/<\/?[a-zA-Z][^>]*>/g)) {
    const tag = match[0].toLowerCase().replace(/\s+/g, "");
    counts[tag] = (counts[tag] ?? 0) + 1;
  }
  return JSON.stringify(Object.entries(counts).sort());
};
const cardBalanced = (text) => {
  const stack = [];
  for (const match of cardNormTags(text).matchAll(/<(\/?)([a-zA-Z]+)[^>]*>/g)) {
    const tag = match[2].toLowerCase();
    if (match[1] !== "/") {
      stack.push(tag);
    } else {
      if (stack.pop() !== tag) return false;
    }
  }
  return stack.length === 0;
};
const playerCard = (card) => card.backType === "player" || ["treasure", "contract", "player-side-quest", "player-objective"].includes(card.type);
const cardErrorsBefore = errors;
const cardDir = join(root, "data", "cards");
const sourceCards = [];
for (const file of readdirSync(cardDir).filter((name) => name.endsWith(".json")).sort()) {
  for (const card of JSON.parse(readFileSync(join(cardDir, file), "utf8"))) if (playerCard(card)) sourceCards.push(card);
}
let translatedCards = {};
try {
  translatedCards = JSON.parse(readFileSync(join(root, "src/ui/i18n/ko/cards/player-cards.json"), "utf8"));
} catch (error) {
  console.error(`ERROR player-cards.json: ${error.message}`);
  errors += 1;
}
let checkedCards = 0;
for (const card of sourceCards) {
  const ko = translatedCards[card.code];
  if (ko == null) {
    console.error(`ERROR player-cards.json missing card: ${card.code} ${card.name}`);
    errors += 1;
    continue;
  }
  checkedCards += 1;
  if (typeof ko.name !== "string" || ko.name.trim() === "" || !/[가-힣]/.test(ko.name)) {
    console.error(`ERROR player-cards.json empty name: ${card.code} ${card.name}`);
    errors += 1;
  }
  const traits = card.traits ?? [];
  if (!Array.isArray(ko.traits) || ko.traits.length !== traits.length || ko.traits.some((trait) => typeof trait !== "string" || trait.trim() === "")) {
    console.error(`ERROR player-cards.json traits mismatch: ${card.code} ${card.name} (${traits.length} expected)`);
    errors += 1;
  }
  const fields = [
    ["text", cardNorm(card.text), ko.text ?? ""],
    ["shadowText", cardNorm(card.shadowText), ko.shadowText ?? ""],
    ["backText", cardNorm(card.back && card.back.text), ko.backText ?? ""],
  ];
  for (const [field, source, korean] of fields) {
    if (source.trim() === "") {
      if (korean !== "") {
        console.error(`ERROR player-cards.json ${field} not empty but source is: ${card.code} ${card.name}`);
        errors += 1;
      }
      continue;
    }
    if (typeof korean !== "string" || korean.trim() === "") {
      console.error(`ERROR player-cards.json empty ${field}: ${card.code} ${card.name}`);
      errors += 1;
      continue;
    }
    if (cardIcons(source) !== cardIcons(korean)) {
      console.error(`ERROR player-cards.json icon tokens mismatch ${field}: ${card.code} ${card.name} ${cardIcons(source)} vs ${cardIcons(korean)}`);
      errors += 1;
    }
    if (cardTags(source) !== cardTags(korean)) {
      console.error(`ERROR player-cards.json tags mismatch ${field}: ${card.code} ${card.name} ${cardTags(source)} vs ${cardTags(korean)}`);
      errors += 1;
    }
    if (!cardBalanced(korean)) {
      console.error(`ERROR player-cards.json unbalanced tags ${field}: ${card.code} ${card.name}`);
      errors += 1;
    }
  }
}
const extraCards = Object.keys(translatedCards).filter((code) => !sourceCards.some((card) => card.code === code));
for (const code of extraCards) {
  console.error(`ERROR player-cards.json unknown card code: ${code}`);
  errors += 1;
}
const cardErrors = errors - cardErrorsBefore;

// 3.0단계: every remaining card (quest, encounter, location, enemy, treachery, objective, nightmare, campaign, ship,
// region …) is checked against its English original in data/cards with the same rules: Korean name, matching traits,
// icon tokens ([willpower] …) and <b>/<i>/<br> tags preserved and balanced, optional back-face title (backName).
const otherErrorsBefore = errors;
const otherSourceCards = [];
for (const file of readdirSync(cardDir).filter((name) => name.endsWith(".json")).sort()) {
  for (const card of JSON.parse(readFileSync(join(cardDir, file), "utf8"))) if (!playerCard(card)) otherSourceCards.push(card);
}
let otherCards = {};
try {
  otherCards = JSON.parse(readFileSync(join(root, "src/ui/i18n/ko/cards/other-cards.json"), "utf8"));
} catch (error) {
  console.error(`ERROR other-cards.json: ${error.message}`);
  errors += 1;
}
let checkedOther = 0;
const otherCodes = new Set(otherSourceCards.map((card) => card.code));
for (const card of otherSourceCards) {
  const ko = otherCards[card.code];
  if (ko == null) {
    console.error(`ERROR other-cards.json missing card: ${card.code} ${card.name}`);
    errors += 1;
    continue;
  }
  checkedOther += 1;
  if (typeof ko.name !== "string" || ko.name.trim() === "" || !/[가-힣]/.test(ko.name)) {
    console.error(`ERROR other-cards.json empty name: ${card.code} ${card.name}`);
    errors += 1;
  }
  const traits = card.traits ?? [];
  if (!Array.isArray(ko.traits) || ko.traits.length !== traits.length || ko.traits.some((trait) => typeof trait !== "string" || trait.trim() === "")) {
    console.error(`ERROR other-cards.json traits mismatch: ${card.code} ${card.name} (${traits.length} expected)`);
    errors += 1;
  }
  const back = card.back ?? {};
  if (back.name != null && (typeof ko.backName !== "string" || ko.backName.trim() === "" || !/[가-힣]/.test(ko.backName))) {
    console.error(`ERROR other-cards.json missing backName: ${card.code} ${card.name}`);
    errors += 1;
  }
  const fields = [
    ["text", cardNorm(card.text), ko.text ?? ""],
    ["shadowText", cardNorm(card.shadowText), ko.shadowText ?? ""],
    ["backText", cardNorm(back.text), ko.backText ?? ""],
  ];
  for (const [field, source, korean] of fields) {
    if (source.trim() === "") {
      if (korean !== "") {
        console.error(`ERROR other-cards.json ${field} not empty but source is: ${card.code} ${card.name}`);
        errors += 1;
      }
      continue;
    }
    if (typeof korean !== "string" || korean.trim() === "") {
      console.error(`ERROR other-cards.json empty ${field}: ${card.code} ${card.name}`);
      errors += 1;
      continue;
    }
    if (cardIcons(source) !== cardIcons(korean)) {
      console.error(`ERROR other-cards.json icon tokens mismatch ${field}: ${card.code} ${card.name}`);
      errors += 1;
    }
    if (cardTags(source) !== cardTags(korean)) {
      console.error(`ERROR other-cards.json tags mismatch ${field}: ${card.code} ${card.name}`);
      errors += 1;
    }
    if (!cardBalanced(korean)) {
      console.error(`ERROR other-cards.json unbalanced tags ${field}: ${card.code} ${card.name}`);
      errors += 1;
    }
  }
}
for (const code of Object.keys(otherCards)) {
  if (!otherCodes.has(code)) {
    console.error(`ERROR other-cards.json unknown card code: ${code}`);
    errors += 1;
  }
}
const otherErrors = errors - otherErrorsBefore;

// 3.0단계: play dictionary (src/ui/i18n/ko/play.json). Every key is a play sentence or template the display layer looks
// up by its English text: no empty value, Hangul required, and the placeholder set must match on both sides.
// 3.5단계: a key may repeat a placeholder name (e.g. "{card} ... {card}"): t() fills every occurrence of a name with the
// same value, so the check compares the multiset of placeholder names instead of rejecting repeats.
const playErrorsBefore = errors;
let playEntries = 0;
try {
  const playDict = JSON.parse(readFileSync(join(root, "src/ui/i18n/ko/play.json"), "utf8"));
  const dictNames = ["glossary", "names", "rules", "ui"];
  const otherDicts = Object.fromEntries(dictNames.map((name) => [name, dicts[name] ?? {}]));
  for (const [en, ko] of Object.entries(playDict)) {
    playEntries += 1;
    if (typeof ko !== "string" || ko.trim() === "") {
      console.error(`ERROR play.json empty translation: ${JSON.stringify(en)}`);
      errors += 1;
      continue;
    }
    if (!/[가-힣]/.test(ko)) {
      console.error(`ERROR play.json translation has no Hangul: ${JSON.stringify(en)} -> ${JSON.stringify(ko)}`);
      errors += 1;
    }
    if (en.includes("`") || en.startsWith(" ") || en.endsWith(" ")) {
      console.error(`ERROR play.json key is raw code or padded: ${JSON.stringify(en)}`);
      errors += 1;
    }
    const enPh = [...en.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1]);
    const koPh = [...ko.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1]);
    if ([...enPh].sort().join(",") !== [...koPh].sort().join(",")) {
      console.error(`ERROR play.json placeholder mismatch: ${JSON.stringify(en)} -> ${JSON.stringify(ko)}`);
      errors += 1;
    }
    for (const name of dictNames) {
      const existing = otherDicts[name][en];
      if (existing !== undefined && existing !== ko) {
        console.error(`ERROR play.json overrides ${name}.json key with a different translation: ${JSON.stringify(en)}`);
        errors += 1;
      }
    }
  }
  if (playEntries === 0) {
    console.error("ERROR play.json is empty");
    errors += 1;
  }
} catch (error) {
  console.error(`ERROR play.json: ${error.message}`);
  errors += 1;
}
const playErrors = errors - playErrorsBefore;

// 4.0단계: rules glossary (src/ui/i18n/ko/rules-glossary.json). The 507 rule spans the Rules tab lists (the same filter
// as src/screens/rules/glossary.ts) must each have a Korean title, search terms and body paragraphs; document labels
// must be Korean too, and icon tokens ([attack], [willpower] …) must match the English span's kind and count.
const glossaryErrorsBefore = errors;
const RULE_DOCS = new Set(["rr", "learn-to-play", "faq", "easy-mode", "mec109", "tdom", "dcce", "emce", "mec108", "mec112", "mec113", "jtr", "hoem", "tdm", "rtm", "kd", "trg", "rtr", "witw", "tld", "fos", "saf", "bts"]);
const RULE_EXCLUDED = /^(decklist\.|mec109\.(starter-|setup-|stage-)|ltp\.setup-|tdom\.setup-|dcce\.(campaign-)?setup-|emce\.setup-|mec108\.(campaign-)?setup-|mec11[23]\.setup-|(?:sotm|dwd)\.setup-)/;
const icounts = (text) => {
  const c = {};
  for (const m of (text ?? "").matchAll(/\[([a-z0-9-]+)\]/gi)) c[m[1].toLowerCase()] = (c[m[1].toLowerCase()] ?? 0) + 1;
  return JSON.stringify(Object.entries(c).sort());
};
let ruleEntries = 0;
let ruleDocCount = 0;
try {
  const sourceRules = JSON.parse(readFileSync(join(root, "data", "rules", "entries.json"), "utf8"));
  const expected = sourceRules.filter((entry) => RULE_DOCS.has(entry.doc) && !RULE_EXCLUDED.test(entry.id));
  const koRules = JSON.parse(readFileSync(join(root, "src/ui/i18n/ko/rules-glossary.json"), "utf8"));
  const entries = koRules.entries ?? {};
  const documents = koRules.documents ?? {};
  const expectedIds = new Set(expected.map((entry) => entry.id));
  const hasHangul = (text) => typeof text === "string" && /[가-힣]/.test(text);
  for (const entry of expected) {
    ruleEntries += 1;
    const ko = entries[entry.id];
    if (ko == null) {
      console.error(`ERROR rules-glossary.json missing entry: ${entry.id}`);
      errors += 1;
      continue;
    }
    if (!hasHangul(ko.title) || ko.title.trim() === "") {
      console.error(`ERROR rules-glossary.json empty or non-Korean title: ${entry.id}`);
      errors += 1;
    }
    if (!Array.isArray(ko.terms) || ko.terms.length === 0 || ko.terms.some((term) => typeof term !== "string" || term.trim() === "")) {
      console.error(`ERROR rules-glossary.json bad terms: ${entry.id}`);
      errors += 1;
    }
    if (!Array.isArray(ko.paragraphs) || ko.paragraphs.length === 0) {
      console.error(`ERROR rules-glossary.json missing paragraphs: ${entry.id}`);
      errors += 1;
      continue;
    }
    ko.paragraphs.forEach((paragraph, i) => {
      if (typeof paragraph !== "string" || paragraph.trim() === "" || !hasHangul(paragraph)) {
        console.error(`ERROR rules-glossary.json empty or non-Korean paragraph ${i + 1}: ${entry.id}`);
        errors += 1;
      }
    });
    const body = ko.paragraphs.join(" ");
    if (icounts(entry.text) !== icounts(body)) {
      console.error(`ERROR rules-glossary.json icon tokens mismatch: ${entry.id} ${icounts(entry.text)} vs ${icounts(body)}`);
      errors += 1;
    }
    if (icounts(entry.title) !== icounts(ko.title)) {
      console.error(`ERROR rules-glossary.json title icon tokens mismatch: ${entry.id}`);
      errors += 1;
    }
  }
  for (const id of Object.keys(entries)) {
    if (!expectedIds.has(id)) {
      console.error(`ERROR rules-glossary.json unknown entry id: ${id}`);
      errors += 1;
    }
  }
  const docsUsed = new Set(expected.map((entry) => entry.doc));
  for (const doc of docsUsed) {
    ruleDocCount += 1;
    if (!hasHangul(documents[doc])) {
      console.error(`ERROR rules-glossary.json missing Korean document label: ${doc}`);
      errors += 1;
    }
  }
  for (const [doc] of Object.entries(documents)) {
    if (!docsUsed.has(doc)) {
      console.error(`ERROR rules-glossary.json unknown document label: ${doc}`);
      errors += 1;
    }
  }
  for (const [en, ko] of Object.entries(koRules.seeAlso ?? {})) {
    if (!hasHangul(ko)) {
      console.error(`ERROR rules-glossary.json non-Korean seeAlso label: ${JSON.stringify(en)}`);
      errors += 1;
    }
  }
  if (ruleEntries === 0) {
    console.error("ERROR rules-glossary.json is empty");
    errors += 1;
  }
} catch (error) {
  console.error(`ERROR rules-glossary.json: ${error.message}`);
  errors += 1;
}
const glossaryErrors = errors - glossaryErrorsBefore;

console.log(`i18n: ${total} entries, ${errors} errors, ${warnings} glossary warnings`);
console.log(`player-cards: ${checkedCards}/${sourceCards.length} cards, ${cardErrors} card errors`);
console.log(`other-cards: ${checkedOther}/${otherSourceCards.length} cards, ${otherErrors} card errors`);
console.log(`cards total: ${checkedCards + checkedOther}/${sourceCards.length + otherSourceCards.length}`);
console.log(`play: ${playEntries} entries, ${playErrors} errors`);
console.log(`rules-glossary: ${ruleEntries} entries, ${ruleDocCount} documents, ${glossaryErrors} errors`);
process.exit(errors === 0 ? 0 : 1);
