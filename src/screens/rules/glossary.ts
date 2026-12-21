// The Rules tab's glossary: the rule spans of data/rules/entries.json a player looks up mid-game, searchable by title and
// term. The text is the span as read from its PDF column, so its line breaks are the column's; `paragraphs` joins them back.
import entries from "../../../data/rules/entries.json";

import { parseRuleEntries, type RuleEntry } from "../../catalog/rule-entry";
import { bookletName, type BookletId } from "../booklets/books";
import { fold } from "../kit/fold";
import { KEYWORD_RULES, LOCAL_RULE, type KeywordKey } from "../../play/cards/keyword-rules";
import type { RuleTip } from "../../play/cards/keyword-tip-types";
import { currentLanguage, translateText, type Language } from "../../ui/i18n/index.ts";
import koreanRules from "../../ui/i18n/ko/rules-glossary.json";

export type GlossaryEntry = RuleEntry & { source: string };

// 4.0단계: the Korean glossary (src/ui/i18n/ko/rules-glossary.json), one entry per glossary id: its title, Korean search
// terms and body paragraphs (the span's text without the "See also:" line). The English entries stay the source of
// truth for ids, order, slugs and See also links; this layer only decides what a Korean screen shows and what a
// Korean query finds.
type KoreanRule = { readonly title: string; readonly terms?: readonly string[]; readonly paragraphs: readonly string[] };
type KoreanGlossary = {
  readonly documents: Readonly<Record<string, string>>;
  readonly seeAlso?: Readonly<Record<string, string>>;
  readonly entries: Readonly<Record<string, KoreanRule>>;
};
const KOREAN = koreanRules as KoreanGlossary;

function koreanOf(id: string): KoreanRule | null {
  return KOREAN.entries[id] ?? null;
}

const DOC_NAMES: Readonly<Record<string, string>> = {
  rr: "Rules Reference",
  "learn-to-play": "Learn to Play",
  faq: "FAQ",
  "easy-mode": "Easy Mode",
  mec109: bookletName("fellowship-of-the-ring"),
  tdom: bookletName("the-dark-of-mirkwood"),
  dcce: bookletName("dream-chaser"),
  emce: bookletName("ered-mithrin"),
  mec108: bookletName("angmar-awakened"),
  mec112: bookletName("the-two-towers"),
  mec113: bookletName("the-return-of-the-king"),
  jtr: "A Journey to Rhosgobel rules",
  hoem: "The Hills of Emyn Muil rules",
  tdm: "The Dead Marshes rules",
  rtm: "Return to Mirkwood rules",
  // Rulesheets the app does not carry as books: their rules open in the Rules tab, with no page to turn to.
  kd: "Khazad-dûm rules insert",
  trg: "The Redhorn Gate rules",
  rtr: "Road to Rivendell rules",
  witw: "The Watcher in the Water rules",
  tld: "The Long Dark rules",
  fos: "Foundations of Stone rules",
  saf: "Shadow and Flame rules",
  bts: "Beneath the Sands rules",
};

// A decklist, a scenario's setup or one scenario's stage is read on its own screen (deck import, briefing), not looked up.
function inGlossary(entry: RuleEntry): boolean {
  if (!(entry.doc in DOC_NAMES)) return false;
  return !/^(decklist\.|mec109\.(starter-|setup-|stage-)|ltp\.setup-|tdom\.setup-|dcce\.(campaign-)?setup-|emce\.setup-|mec108\.(campaign-)?setup-|mec11[23]\.setup-|(?:sotm|dwd)\.setup-)/.test(entry.id);
}

// A title's words without what opens it: an FAQ entry number ("(1.11) Limitations on Attacks"), a framework step number
// ("1.2 Gain resources", "6.4a Next enemy attack initiates"), "Q&A:", or a quote mark ("(1.30) “First Player” elimination" sorts under F).
function sortKey(title: string): string {
  return fold(title.replace(/^\(\d+\.\d+\)\s*/, "").replace(/^\d+(\.\d+)+[a-z]?\s+/, "").replace(/^Q&A:\s*/, "")).replace(/^["']/, "");
}

export function glossaryOf(rows: readonly RuleEntry[]): GlossaryEntry[] {
  // Each title's sort key is folded once, not once per comparison.
  return rows
    .filter(inGlossary)
    .map((entry) => ({ entry: { ...entry, source: `${DOC_NAMES[entry.doc]} · page ${entry.page}` }, key: sortKey(entry.title) }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.entry.id.localeCompare(b.entry.id))
    .map((row) => row.entry);
}

// The Korean title's order key: number prefixes and quote marks dropped the same way sortKey drops them, not folded
// (Hangul needs no case or accent folding; the comparison is by code point so it is the same on every engine).
function koreanSortKey(title: string): string {
  return title.replace(/^\(\d+\.\d+\)\s*/, "").replace(/^\d+(\.\d+)+[a-z]?\s+/, "").replace(/^Q&A:\s*/, "").replace(/^["']/, "");
}

function koreanFirst(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** An entry's title as the screen shows it: its Korean title when the screen reads Korean, else the English one. */
export function ruleTitle(entry: GlossaryEntry, language: Language = currentLanguage()): string {
  return (language === "ko" ? koreanOf(entry.id)?.title : undefined) ?? entry.title;
}

/** Where a rule is printed as the screen shows it: "규칙 참조서 · 3페이지" in Korean, the entry's English source otherwise. */
export function glossarySource(entry: GlossaryEntry, language: Language = currentLanguage()): string {
  const doc = language === "ko" ? KOREAN.documents[entry.doc] : undefined;
  return doc ? `${doc} · ${entry.page}페이지` : entry.source;
}

/** A rule's body as the screen shows it: Korean paragraphs in Korean, else the English span without its See also line. */
export function ruleParagraphs(entry: GlossaryEntry, language: Language = currentLanguage()): string[] {
  if (language === "ko") {
    const korean = koreanOf(entry.id);
    if (korean) return [...korean.paragraphs];
  }
  return paragraphs(entry).filter((paragraph) => !paragraph.startsWith("See also:"));
}

/** The entries in the order the screen lists them: Korean titles in 가나다 order in Korean, the title order otherwise. */
export function glossaryIn(rows: readonly GlossaryEntry[], language: Language = currentLanguage()): GlossaryEntry[] {
  if (language !== "ko") return [...rows];
  return [...rows].sort(
    (a, b) =>
      koreanFirst(koreanSortKey(ruleTitle(a, "ko")), koreanSortKey(ruleTitle(b, "ko"))) || a.id.localeCompare(b.id),
  );
}

/** A "See also" name as the screen shows it: the linked entry's Korean title, or the linked rule's Korean name. */
export function seeAlsoIn(
  entry: GlossaryEntry,
  rows: readonly GlossaryEntry[],
  language: Language = currentLanguage(),
): { name: string; entry: GlossaryEntry | null }[] {
  const links = seeAlso(entry, rows);
  if (language !== "ko") return links;
  return links.map((link) => ({
    name: link.entry ? ruleTitle(link.entry, "ko") : (KOREAN.seeAlso?.[link.name] ?? link.name),
    entry: link.entry,
  }));
}

// The rule spans are parsed (zod) on the first look-up, not when the module loads: the Rules tab and the table's Rules are the only readers.
type Glossary = { rows: readonly GlossaryEntry[]; byId: ReadonlyMap<string, GlossaryEntry> };
let parsed: readonly RuleEntry[] | null = null;
let book: Glossary | null = null;
let all: ReadonlyMap<string, RuleEntry> | null = null;

function parsedEntries(): readonly RuleEntry[] {
  parsed ??= parseRuleEntries(entries);
  return parsed;
}

function glossaryBook(): Glossary {
  if (!book) {
    const rows = glossaryOf(parsedEntries());
    book = { rows, byId: new Map(rows.map((row) => [row.id, row])) };
  }
  return book;
}

/** The glossary's entries in title order, parsed on the first call and kept. */
export function glossary(): readonly GlossaryEntry[] {
  return glossaryBook().rows;
}

// The rule books the app carries (src/screens/booklets/books.ts); a rule from one opens the reader on its page.
const BOOKS: Readonly<Partial<Record<string, BookletId>>> = {
  mec109: "fellowship-of-the-ring",
  "learn-to-play": "learn-to-play",
  tdom: "the-dark-of-mirkwood",
  dcce: "dream-chaser",
  emce: "ered-mithrin",
  mec108: "angmar-awakened",
  mec112: "the-two-towers",
  mec113: "the-return-of-the-king",
  rr: "rules-reference",
};

/** The stored book and page a rule is printed on, when the app carries that book; the FAQ and the Easy Mode sheet it does not. */
export function bookPage(entry: Pick<RuleEntry, "doc" | "page">): { id: BookletId; name: string; page: number } | null {
  const id = BOOKS[entry.doc];
  return id ? { id, name: bookletName(id), page: entry.page } : null;
}

/** Where a rule span is printed, as a player reads it: "Fellowship of the Ring rulebook, page 4" (the book the app carries, else the document's name). */
export function ruleSource(id: string): string | null {
  all ??= new Map(parsedEntries().map((entry) => [entry.id, entry]));
  const entry = all.get(id);
  if (!entry) return null;
  const book = bookPage(entry);
  return book ? `${book.name}, page ${book.page}` : `${DOC_NAMES[entry.doc] ?? entry.doc}, page ${entry.page}`;
}

/**
 * The document whose wording a keyword is quoted from first at this table: the one that holds the scenario's setup span
 * (`<set>.setup-<scenario id>`), else the book of the campaign's `bookletId`, else null (the Rules Reference then wins).
 */
export function scenarioRuleDoc(scenarioId: string, bookletId: string | undefined): string | null {
  const setup = parsedEntries().find((entry) => entry.id.endsWith(`.setup-${scenarioId}`));
  if (setup) return setup.doc;
  const own = Object.entries(BOOKS).find(([, id]) => id === bookletId && bookletId !== "rules-reference");
  return own?.[0] ?? null;
}

/**
 * What a keyword chip's bubble shows for a rule span: its paragraphs without the "See also:" line, where it is printed, and whether the
 * Rules tab can open it (a span of a document the glossary does not list cannot).
 */
export function ruleTip(id: string): RuleTip | null {
  const language = currentLanguage();
  // A keyword no rules span defines (Burn X) carries its own definition (play/cards/keyword-rules.ts). The source line
  // and the paragraphs go through the dictionary (ko/ui.json) on the screen, as the English ones do.
  if (id.startsWith(LOCAL_RULE)) {
    const own = KEYWORD_RULES[id.slice(LOCAL_RULE.length) as KeywordKey]?.text;
    if (!own) return null;
    if (language === "ko") {
      return { paragraphs: own.paragraphs.map((paragraph) => translateText(paragraph, "ko")), source: own.source, openable: false };
    }
    return { paragraphs: own.paragraphs, source: own.source, openable: false };
  }
  all ??= new Map(parsedEntries().map((entry) => [entry.id, entry]));
  const entry = all.get(id);
  const source = ruleSource(id);
  if (!entry || source == null) return null;
  const openable = glossaryEntry(id) != null;
  // Korean mode: the keyword bubble quotes the same Korean span the Rules tab shows (ko/rules-glossary.json). A span
  // outside the glossary (a scenario's own wording) falls back to the dictionary, then to its English words. The
  // source line stays English here and the screen's Text translates it ("규칙 참조서, 17쪽").
  if (language === "ko") {
    const korean = koreanOf(id);
    if (korean) return { paragraphs: [...korean.paragraphs], source, openable };
    return {
      paragraphs: ruleParagraphs(entry, "ko").map((paragraph) => translateText(paragraph, "ko")),
      source,
      openable,
    };
  }
  return { paragraphs: paragraphs(entry).filter((line) => !line.startsWith("See also:")), source, openable };
}


export function glossaryEntry(id: string): GlossaryEntry | null {
  return glossaryBook().byId.get(id) ?? null;
}

// What a search and a "See also" compare an entry by, folded once per entry: its title's sort key, its terms, and (the first time a
// search reaches the text rule) its text. 4.0단계: the Korean title, terms and paragraphs are kept beside them, so a
// Korean query and an English query each find the same entry whatever language the screen is set to.
type Folded = {
  title: string;
  terms: readonly string[];
  text: string | null;
  koTitle: string;
  koTerms: readonly string[];
  koText: string | null;
};
const foldedEntries = new WeakMap<GlossaryEntry, Folded>();

function foldedOf(entry: GlossaryEntry): Folded {
  let found = foldedEntries.get(entry);
  if (!found) {
    const korean = koreanOf(entry.id);
    found = {
      title: sortKey(entry.title),
      terms: entry.terms.map(fold),
      text: null,
      koTitle: korean ? fold(koreanSortKey(korean.title)) : "",
      koTerms: korean ? (korean.terms ?? []).map(fold) : [],
      koText: null,
    };
    foldedEntries.set(entry, found);
  }
  return found;
}

/** The entries whose title or term holds the query, title starts first; from three letters, the text is searched too (from two Hangul syllables in Korean). */
export function searchGlossary(rows: readonly GlossaryEntry[], query: string): GlossaryEntry[] {
  const needle = fold(query);
  if (!needle) return [...rows];
  // Hangul is folded into jamo by fold(), so look at the query itself: two syllables ("소진") are already a word.
  const minText = /[가-힣]{2}/.test(query) ? 2 : 3;
  const ranked: { entry: GlossaryEntry; rank: number }[] = [];
  for (const entry of rows) {
    const rank = rankOf(entry, needle, minText);
    if (rank != null) ranked.push({ entry, rank });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map((row) => row.entry);
}

// 0: the title starts with the query; 1: the title or a term holds it; 2: the text holds it; null: no match.
function rankOf(entry: GlossaryEntry, needle: string, minText: number): number | null {
  const folded = foldedOf(entry);
  if (folded.title.startsWith(needle) || (folded.koTitle !== "" && folded.koTitle.startsWith(needle))) return 0;
  if (
    folded.title.includes(needle) ||
    folded.terms.some((term) => term.includes(needle)) ||
    (folded.koTitle !== "" && folded.koTitle.includes(needle)) ||
    folded.koTerms.some((term) => term.includes(needle))
  ) {
    return 1;
  }
  if (needle.length < minText) return null;
  folded.text ??= fold(entry.text);
  if (folded.text.includes(needle)) return 2;
  if (folded.koText === null) {
    const korean = koreanOf(entry.id);
    folded.koText = korean ? fold(korean.paragraphs.join(" ")) : "";
  }
  return folded.koText.includes(needle) ? 2 : null;
}

// A line that opens its own paragraph: a bullet, a numbered step ("1. Shuffle Decks", "6.3 Resolve"), or See also.
const OPENS = /^(◊|•|\d+\.\s|\d+\.\d+\s|See also:)/;
// A line that can end a paragraph: it ends a sentence and stops short of the column's width.
const ENDS = /[.:!?][”)]?$/;
// How short of the span's longest line a sentence-ending line must stop to end its paragraph; a full line wraps on.
const SHORT_LINE = 0.85;

/** The span's text as paragraphs: the heading dropped, the column's wrapped lines joined. */
export function paragraphs(entry: Pick<RuleEntry, "title" | "text">): string[] {
  let lines = entry.text.split("\n").map((line) => line.trim());
  for (let count = 1; count <= 3; count += 1) {
    if (fold(lines.slice(0, count).join(" ")) === fold(entry.title)) {
      lines = lines.slice(count);
      break;
    }
  }
  const width = Math.max(...lines.map((line) => line.length));
  const out: string[] = [];
  let open: string[] = [];
  const close = () => {
    if (open.length > 0) out.push(open.join(" "));
    open = [];
  };
  for (const line of lines) {
    if (!line) {
      close();
      continue;
    }
    if (OPENS.test(line)) close();
    open.push(line);
    if (ENDS.test(line) && line.length < width * SHORT_LINE) close();
  }
  close();
  return out;
}

/** The entries a "See also:" paragraph names, in its order; a name with no entry stays a plain word. */
export function seeAlso(entry: GlossaryEntry, rows: readonly GlossaryEntry[]): { name: string; entry: GlossaryEntry | null }[] {
  const line = paragraphs(entry).find((paragraph) => paragraph.startsWith("See also:"));
  if (!line) return [];
  // A quoted name keeps the comma it closes on ("“Cannot have attachments,” Appendix II" names two).
  return (line.slice("See also:".length).match(/“[^”]*”|[^,“]+/g) ?? [])
    // A quoted name shows without its quote marks and the comma it closed on.
    .map((name) => name.trim().replace(/\.$/, "").replace(/^“(.*?),?”$/, "$1"))
    .filter((name) => name.length > 0)
    .map((name) => {
      const matches = namedBy(rows).get(fold(name))?.filter((row) => row.id !== entry.id) ?? [];
      return { name, entry: matches.find((row) => row.doc === entry.doc) ?? matches[0] ?? null };
    });
}

// The entries by their folded title and by each folded term, in the rows' order, built once per list of rows.
const names = new WeakMap<readonly GlossaryEntry[], Map<string, GlossaryEntry[]>>();

function namedBy(rows: readonly GlossaryEntry[]): Map<string, GlossaryEntry[]> {
  let found = names.get(rows);
  if (!found) {
    found = new Map();
    for (const row of rows) {
      const folded = foldedOf(row);
      for (const key of new Set([folded.title, ...folded.terms])) found.set(key, [...(found.get(key) ?? []), row]);
    }
    names.set(rows, found);
  }
  return found;
}
