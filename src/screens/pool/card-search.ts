// The card search: a query is words (a "quoted phrase" stays one), and every word must hit a field of the card. The ranking is
// exact name, name prefix, a word of the name, trait / type / sphere, the card text, then a one-letter slip in a name word.
import { traitTokens } from "../../catalog/deck-save";
import { koCard } from "../../ui/i18n/cards.ts";
import { CARD_NAME_KO, t } from "../../ui/i18n/index.ts";

import { searchFold, SLIP_MIN, withinOneEdit } from "../kit/fold";

/** What a pool row offers the search; a row without the type, sphere or text names (a test row) matches on what it has. */
export type SearchRow = {
  code?: string;
  name: string;
  traits: string | null;
  typeName?: string | null;
  sphereName?: string | null;
  text?: string | null;
  errata?: string | null;
};

export type SearchIndex = {
  name: string;
  /** The Korean card name once translated (2단계), folded; empty until then. English stays the RingsDB key. */
  nameKo: string;
  nameWords: readonly string[];
  /** Traits, type and sphere, folded and joined by spaces. */
  tags: string;
  text: string;
};

const indexes = new WeakMap<object, SearchIndex>();

/** The row's folded fields, worked out once per row (pool rows are the same objects for a catalog's life). */
export function searchIndexOf(row: SearchRow): SearchIndex {
  let found = indexes.get(row);
  if (!found) {
    const name = searchFold(row.name);
    // Korean mode: the Korean name, traits and text of a translated player card are searchable beside the English ones, so
    // "아라곤" and "Aragorn" both find Aragorn, and a Korean trait or phrase of the card text finds it too. A card without
    // Korean data (an encounter card, a quest) stays English-only.
    const ko = row.code ? koCard(row.code) : undefined;
    const koText = ko ? [ko.text, ko.shadowText ?? "", ko.backText ?? ""].join(" ") : "";
    found = {
      name,
      nameKo: searchFold((row.code ? CARD_NAME_KO[row.code] : undefined) ?? ""),
      nameWords: name.split(" "),
      tags: searchFold([...traitTokens(row.traits), ...(ko?.traits ?? []), row.typeName ?? "", row.sphereName ?? "", row.typeName ? t(row.typeName, undefined, "ko") : "", row.sphereName ? t(row.sphereName, undefined, "ko") : ""].join(" ")),
      text: searchFold([row.errata ?? row.text ?? "", koText].join(" ")),
    };
    indexes.set(row, found);
  }
  return found;
}

/** The query's words, folded: whitespace separates them, a quoted phrase is one. Empty when nothing searchable is typed. */
export function searchTerms(query: string): string[] {
  const terms: string[] = [];
  for (const match of query.matchAll(/"([^"]*)"|(\S+)/g)) {
    const term = searchFold(match[1] ?? match[2] ?? "");
    if (term.length > 0) terms.push(term);
  }
  return terms;
}

// Where a field has the term at the start of any of its words (a phrase starts at a word too).
function atWordStart(field: string, term: string): boolean {
  return field.startsWith(term) || field.includes(` ${term}`);
}

const EXACT = 0;
const NAME_PREFIX = 1;
const NAME_WORD = 2;
const TAG = 3;
const TEXT = 4;
const FUZZY = 5;

function termScore(index: SearchIndex, term: string): number | null {
  if (index.name.startsWith(term) || (index.nameKo !== "" && index.nameKo.startsWith(term))) return NAME_PREFIX;
  if (index.nameKo !== "" && atWordStart(index.nameKo, term)) return NAME_WORD;
  if (atWordStart(index.name, term)) return NAME_WORD;
  if (atWordStart(index.tags, term)) return TAG;
  if (index.text.includes(term)) return TEXT;
  if (term.length >= SLIP_MIN && !term.includes(" ") && index.nameWords.some((word) => withinOneEdit(term, word))) return FUZZY;
  return null;
}

/** The card's rank for the query (0 is best), or null when a word of it hits nothing. The terms may be passed worked out (searchTerms). */
export function matchCard(index: SearchIndex, query: string | readonly string[]): number | null {
  const terms = typeof query === "string" ? searchTerms(query) : query;
  if (terms.length === 0) return null;
  if (terms.join(" ") === index.name || (index.nameKo !== "" && terms.join(" ") === index.nameKo)) return EXACT;
  let worst = EXACT;
  for (const term of terms) {
    const score = termScore(index, term);
    if (score == null) return null;
    if (score > worst) worst = score;
  }
  return worst;
}
