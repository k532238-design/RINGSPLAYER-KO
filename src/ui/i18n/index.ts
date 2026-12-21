// Korean display layer (1단계 MVP). The English source string is the key: game data and engine logic keep reading English,
// only what is drawn is translated. A missing or empty Korean entry falls back to the English source, so an untranslated
// string can never break a screen. Entries may carry {0} / {name} placeholders; a composed sentence ("3 cards") matches
// the "{0} cards" entry and the captured pieces are put back in the Korean order.
import { useSyncExternalStore } from "react";

import { tableSettings } from "../table-settings.ts";
import { CARD_REVERSE, cardReverseLookup } from "./cards.ts";
import glossary from "./ko/glossary.json";
import placeNames from "./ko/names.json";
import rules from "./ko/rules.json";
import ui from "./ko/ui.json";
import play from "./ko/play.json";

export type Language = "ko" | "en";
export const LANGUAGE_OPTIONS = ["ko", "en"] as const;

type Dict = Readonly<Record<string, string>>;
// names.json holds the official Korean names of the campaigns and scenarios (data/campaigns, data/scenarios). An exact
// entry wins over every placeholder pattern, so a name like "Fellowship of the Ring" is never split at its " of ".
// play.json holds the 3.0단계 play-sentence entries (src/play dynamic lines); card strings come last.
const DICT: Dict = { ...(glossary as Dict), ...(placeNames as Dict), ...(rules as Dict), ...(ui as Dict), ...(play as Dict), ...CARD_REVERSE };

// A pattern made only of placeholders and a short connector is risky: "{0} of {1}" used to turn the English title
// "Fellowship of the Ring" into "the Ring 중 Fellowship". Such bare patterns match numbers only ("3 of 10" -> "10 중 3").
const NUMBER_ONLY_PATTERNS: ReadonlySet<string> = new Set(["{0} of {1}"]);

// 3.5단계: the play dictionary also holds short fragments ("{0} card", "{0} is", "The {0}", "{0} to {1}"). Left
// unguarded, such a fragment would swallow any longer English sentence that happens to fit it and return gibberish (a
// whole line ending in " card" turned into "... 카드"). A fragment with only a few literal letters is meant for a short
// fill (a card name, a count), so each capture may not carry more than three words, forty characters, or sentence
// punctuation (a fragment never takes a clause), and the whole source must stay short.
const LOOSE_LITERAL_LIMIT = 12;
const LOOSE_CAPTURE_WORDS = 3;
const LOOSE_CAPTURE_CHARS = 40;
const LOOSE_SOURCE_CHARS = 48;
// A fragment whose literal words are all connectors ("{0} {1} to {2} {3}", "{0} {1} on {2}") carries no sentence of
// its own: it may only take single words (a number, a card name) or a name the dictionary knows whole, so it cannot
// turn an English sentence into Korean word order with English clauses left inside ("8 퀘스트 포인트에서 ...로").
const CONNECTOR_WORDS: ReadonlySet<string> = new Set([
  "the", "a", "an", "of", "to", "in", "on", "at", "by", "for", "from", "with", "and", "or", "is", "are", "be", "as",
  "it", "its", "this", "that", "these", "those", "your", "their", "his", "her", "our", "my", "no", "not",
]);
function isConnectorPattern(en: string): boolean {
  const words = en.replace(/\{[A-Za-z0-9_]+\}/g, " ").match(/[A-Za-z]+/g) ?? [];
  return words.length > 0 && words.every((word) => CONNECTOR_WORDS.has(word.toLowerCase()));
}

// Source strings reach the screen with original spacing/newlines; dictionary keys are whitespace-normalized.
const NORMALIZED: Record<string, string> = {};
for (const [key, value] of Object.entries(DICT)) NORMALIZED[key.replace(/\s+/g, " ").trim()] = value;

// Placeholder entries, longest first so a specific sentence wins over a short pattern.
const PATTERNS: readonly { re: RegExp; ko: string; names: readonly string[]; loose: boolean; connector: boolean }[] = Object.entries(DICT)
  .filter(([en, ko]) => ko !== "" && /\{[A-Za-z0-9_]+\}/.test(en))
  .sort((a, b) => b[0].length - a[0].length)
  .map(([en, ko]) => {
    const names: string[] = [];
    const source = en
      .split(/(\{[A-Za-z0-9_]+\})/g)
      .map((part) => {
        const m = /^\{([A-Za-z0-9_]+)\}$/.exec(part);
        if (m) {
          names.push(m[1] as string);
          return NUMBER_ONLY_PATTERNS.has(en) ? "(\\d+)" : "(.+?)";
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("");
    const literalLetters = (en.replace(/\{[A-Za-z0-9_]+\}/g, "").match(/[A-Za-z]/g) ?? []).length;
    return { re: new RegExp(`^${source}$`), ko, names, loose: literalLetters <= LOOSE_LITERAL_LIMIT, connector: isConnectorPattern(en) };
  });

export function currentLanguage(): Language {
  return tableSettings.getState().settings.language === "en" ? "en" : "ko";
}

export function setLanguage(language: Language): void {
  tableSettings.getState().update({ language });
}

const subscribe = (onChange: () => void) => tableSettings.subscribe(onChange);

/** The chosen language, re-rendering the caller when it changes (Settings toggle, no restart). */
export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, currentLanguage, () => "ko" as Language);
}

// Korean particles after a filled value ("{0}을", "{0}이", "{0}은", "{0}로", "{0}와") depend on the final sound of
// whatever the placeholder became: a name, a number or a card title. The dictionary keeps one plain particle and fill()
// picks the right form from the last character of the value, so no screen ever shows "을(를)" or "이(가)".
const PARTICLES: Readonly<Record<string, (batchim: boolean, rieul: boolean) => string>> = {
  을: (batchim) => (batchim ? "을" : "를"),
  를: (batchim) => (batchim ? "을" : "를"),
  이: (batchim) => (batchim ? "이" : "가"),
  가: (batchim) => (batchim ? "이" : "가"),
  은: (batchim) => (batchim ? "은" : "는"),
  는: (batchim) => (batchim ? "은" : "는"),
  과: (batchim) => (batchim ? "과" : "와"),
  와: (batchim) => (batchim ? "과" : "와"),
  으로: (batchim, rieul) => (batchim && !rieul ? "으로" : "로"),
  로: (batchim, rieul) => (batchim && !rieul ? "으로" : "로"),
};
const PLACEHOLDER_PARTICLE = /\{([A-Za-z0-9_]+)\}(으로|을|를|이|가|은|는|과|와|로)(?![가-힣])/g;

// Last sound of a filled value: Hangul syllables from their final consonant, digits from their Korean reading (일 삼 육
// 칠 팔 영 end in a consonant, 이 사 오 구 do not), Latin letters from how the final letter is read in Korean.
function endingSound(value: string): { batchim: boolean; rieul: boolean } | null {
  const trimmed = value.replace(/[\s"'”’)\]}>.,!?;:…·]+$/u, "");
  if (trimmed === "") return null;
  const ch = trimmed[trimmed.length - 1] as string;
  const code = ch.codePointAt(0) as number;
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    return { batchim: jong !== 0, rieul: jong === 8 };
  }
  if (ch >= "0" && ch <= "9") return { batchim: !"2459".includes(ch), rieul: ch === "1" || ch === "7" || ch === "8" };
  const latin = ch.toLowerCase();
  if (latin >= "a" && latin <= "z") {
    const batchim = "nmlkgdb".includes(latin);
    return { batchim, rieul: latin === "l" };
  }
  return null;
}

function fill(template: string, params: Readonly<Record<string, string | number>> | readonly (string | number)[] | undefined, language: Language = "ko"): string {
  if (!params) return template;
  const valueOf = (name: string): string | undefined => {
    const value = Array.isArray(params) ? params[Number(name)] : (params as Record<string, string | number>)[name];
    if (value === undefined) return undefined;
    const text = String(value);
    // A filled value may itself be a known word (a scenario name, a count): translate it when the screen is Korean.
    return language === "ko" ? t(text, undefined, "ko") : text;
  };
  const withParticles = template.replace(PLACEHOLDER_PARTICLE, (whole, name: string, particle: string) => {
    const value = valueOf(name);
    if (value === undefined) return whole;
    const sound = endingSound(value);
    const chosen = sound ? (PARTICLES[particle] as (batchim: boolean, rieul: boolean) => string)(sound.batchim, sound.rieul) : particle;
    return `${value}${chosen}`;
  });
  return withParticles.replace(/\{([A-Za-z0-9_]+)\}/g, (whole, name: string) => {
    const value = valueOf(name);
    return value === undefined ? whole : value;
  });
}

/**
 * Translate an English source string (the key) into the chosen language.
 * `t("Settings")`, `t("{0} cards", [3])`, `t("{name} is ready", { name })`.
 * English mode and missing entries return the source with placeholders filled.
 */
export function t(
  source: string,
  params?: Readonly<Record<string, string | number>> | readonly (string | number)[],
  language: Language = currentLanguage(),
): string {
  if (language === "en") return fill(source, params, "en");
  const exact = DICT[source] ?? NORMALIZED[source.replace(/\s+/g, " ").trim()];
  if (exact) return fill(exact, params);
  if (!params) {
    for (const pattern of PATTERNS) {
      const m = pattern.re.exec(source);
      if (!m) continue;
      if (pattern.loose) {
        // A short fragment only takes short fills; see LOOSE_LITERAL_LIMIT.
        if (source.length > LOOSE_SOURCE_CHARS) continue;
        let shortFill = true;
        for (let i = 1; i < m.length && shortFill; i += 1) {
          const piece = (m[i] as string).trim();
          if (piece === "") continue;
          // A clause, not a fill: sentence punctuation inside a capture means the fragment swallowed a sentence.
          if (/[.!?;]/.test(piece)) shortFill = false;
          else if (piece.length > LOOSE_CAPTURE_CHARS) shortFill = false;
          else if (piece.split(/\s+/).length > (pattern.connector ? 1 : LOOSE_CAPTURE_WORDS)) shortFill = false;
          else if (pattern.connector && /\s/.test(piece) && DICT[piece] === undefined && NORMALIZED[piece] === undefined) shortFill = false;
        }
        if (!shortFill) continue;
      }
      const values: Record<string, string> = {};
      pattern.names.forEach((name, i) => {
        // A captured piece may itself be a known word (a campaign or scenario name in "{0} is complete", a count in
        // "New playthrough of {0}, {1}"): translate it once so composed sentences do not fall back to English.
        values[name] = t(m[i + 1] as string, undefined, language);
      });
      return fill(pattern.ko, values);
    }
  }
  // A source the machine capitalized ("Stage 1 of 3", "Passed") still finds its lower-case dictionary entry.
  if (params === undefined && source.length > 1 && source[0] === source[0]?.toUpperCase() && source[1] === source[1]?.toLowerCase()) {
    const lower = `${source[0]?.toLowerCase() ?? ""}${source.slice(1)}`;
    if (lower !== source) {
      const translated = t(lower, params, language);
      if (translated !== lower) return translated;
    }
  }
  return fill(source, params);
}

/** Translate a drawn string, keeping its surrounding whitespace. Non-strings pass through untouched. */
export function translateText(text: string, language: Language = currentLanguage()): string {
  if (language === "en" || text === "") return text;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!m || m[2] === "") return text;
  const core = m[2] as string;
  // A lone number, punctuation or a card code is never a UI sentence.
  if (!/[A-Za-z]{2,}/.test(core)) return text;
  const translated = t(core, undefined, language);
  return translated === core ? text : `${m[1]}${translated}${m[3]}`;
}

/** Korean card-name lookup for deck-builder search (2.0단계: filled from ko/cards/player-cards.json). */
export { CARD_NAME_KO, cardNameMatches } from "./cards.ts";

/**
 * Translate a card's printed text (or back/shadow text, or one side of a two-sided contract) with the Korean card data. A
 * string the card data knows (English → Korean in ko/cards/player-cards-reverse.json) becomes its Korean text; anything
 * else (a rule's words, errata, an encounter card's text) falls through to translateText, so untranslated text stays English.
 */
export function translateCardText(text: string, language: Language = currentLanguage()): string {
  if (language === "en" || text === "") return text;
  const card = cardReverseLookup(text);
  if (card !== undefined) return card;
  return translateText(text, language);
}
