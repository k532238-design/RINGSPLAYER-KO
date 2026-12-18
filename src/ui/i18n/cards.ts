// Korean card data (2.0단계 player cards + 3.0단계 quest / encounter / other cards): every card in the catalog has its Korean
// name, traits, text and (where the card prints one) shadow and back text in ko/cards/player-cards.json (player cards) or
// ko/cards/other-cards.json (the remaining quest, encounter, nightmare, campaign, ship, region … cards), keyed by card code.
// The English originals in data/cards stay untouched: the rules engine reads printed.name and traits in English, and only the
// screens ask for Korean.
//
// ko/cards/player-cards-reverse.json and ko/cards/other-cards-reverse.json hold the English → Korean pairs the display layer
// looks up by the English string the catalog already carries (card name, trait line, printed text, back and shadow text,
// contract sides); index.ts folds these into its dictionary so every <Text> that draws a card name or text shows the Korean.
import koCards from "./ko/cards/player-cards.json";
import reverse from "./ko/cards/player-cards-reverse.json";
import koOtherCards from "./ko/cards/other-cards.json";
import otherReverse from "./ko/cards/other-cards-reverse.json";
import traitWords from "./ko/cards/traits.json";

export type KoreanCard = {
  name: string;
  traits: readonly string[];
  text?: string;
  shadowText?: string;
  backName?: string;
  backText?: string;
};

const KO: Readonly<Record<string, KoreanCard>> = {
  ...(koCards as unknown as Readonly<Record<string, KoreanCard>>),
  ...(koOtherCards as unknown as Readonly<Record<string, KoreanCard>>),
};
const REVERSE: Readonly<Record<string, string>> = {
  ...(reverse as unknown as Readonly<Record<string, string>>),
  ...(otherReverse as unknown as Readonly<Record<string, string>>),
};
const TRAIT_WORDS = traitWords as unknown as Readonly<Record<string, string>>;

/** English → Korean strings for the display layer (names, trait lines, printed texts, backs, shadows, contract sides). */
export const CARD_REVERSE: Readonly<Record<string, string>> = REVERSE;

/** Card code → Korean card name (deck-builder and card search use this, plus the English name). */
export const CARD_NAME_KO: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(KO).map(([code, card]) => [code, card.name]),
);

/** The Korean data for a card code, or undefined for a card that has no translation. */
export function koCard(code: string | null | undefined): KoreanCard | undefined {
  return code ? KO[code] : undefined;
}

/** The Korean name for a card code, else the English name it was handed. */
export function cardNameKo(code: string | null | undefined, englishName: string): string {
  return (code ? KO[code]?.name : undefined) ?? englishName;
}

/** One English trait word as the Korean trait word ("Dúnedain" → "두네다인"); unknown traits stay as they are. */
export function traitKo(trait: string): string {
  return TRAIT_WORDS[trait] ?? trait;
}

/** A trait line (catalog sentence "Noble. Ranger." or a JSON array) with every known trait word in Korean. */
export function traitsLineKo(traits: string | null | undefined): string | null {
  if (!traits) return null;
  let words: string[] = [];
  try {
    const parsed: unknown = JSON.parse(traits);
    if (Array.isArray(parsed)) words = parsed.filter((item): item is string => typeof item === "string");
  } catch {
    words = traits
      .split(".")
      .map((word) => word.trim())
      .filter((word) => word.length > 0);
  }
  if (words.length === 0) return null;
  return words.map((word) => `${traitKo(word)}.`).join(" ");
}

const SIDE_A = /<b>\s*([AB])\s*면\s*<\/b>/g;

/**
 * A player card's Korean side text (`side` "A" or "B"), when our data has it: side B is its printed back text, or the B half of
 * a two-sided contract / player objective printed with both sides under their headings; side A is the A half, or the whole text.
 * Undefined for a card we do not translate, so the caller keeps its English text.
 */
export function cardSideTextKo(code: string | null | undefined, side: "A" | "B"): string | undefined {
  const card = code ? KO[code] : undefined;
  if (!card) return undefined;
  const text = card.text ?? "";
  // Encounter / quest cards carry an optional back-face title (backName) with their back text.
  const marks = [...text.matchAll(SIDE_A)];
  const a = marks.find((mark) => mark[1] === "A");
  const b = marks.find((mark) => mark[1] === "B");
  const split = a?.index !== undefined && b?.index !== undefined && a.index < b.index;
  if (side === "B") {
    if (card.backText) return card.backText;
    if (split && b?.index !== undefined) return text.slice(b.index + b[0].length).trim();
    return undefined;
  }
  if (split && a?.index !== undefined && b?.index !== undefined) return text.slice(a.index + a[0].length, b.index).trim();
  return text;
}

const NORMALIZED_REVERSE: Readonly<Record<string, string>> = (() => {
  const map: Record<string, string> = {};
  for (const [en, ko] of Object.entries(REVERSE)) map[en.replace(/\s+/g, " ").trim()] = ko;
  return map;
})();

/** The Korean string for an English card string (raw match first, then whitespace-normalized), or undefined. */
export function cardReverseLookup(text: string): string | undefined {
  return CARD_REVERSE[text] ?? NORMALIZED_REVERSE[text.replace(/\s+/g, " ").trim()];
}

/** True when a card matches a search query by its English name or its Korean name. */
export function cardNameMatches(code: string, englishName: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  if (englishName.toLowerCase().includes(q)) return true;
  const ko = CARD_NAME_KO[code];
  return ko !== undefined && ko.toLowerCase().includes(q);
}
