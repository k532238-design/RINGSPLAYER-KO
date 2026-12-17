// Korean display layer (1단계 MVP). The English source string is the key: game data and engine logic keep reading English,
// only what is drawn is translated. A missing or empty Korean entry falls back to the English source, so an untranslated
// string can never break a screen. Entries may carry {0} / {name} placeholders; a composed sentence ("3 cards") matches
// the "{0} cards" entry and the captured pieces are put back in the Korean order.
import { useSyncExternalStore } from "react";

import { tableSettings } from "../table-settings.ts";
import glossary from "./ko/glossary.json";
import rules from "./ko/rules.json";
import ui from "./ko/ui.json";

export type Language = "ko" | "en";
export const LANGUAGE_OPTIONS = ["ko", "en"] as const;

type Dict = Readonly<Record<string, string>>;
const DICT: Dict = { ...(glossary as Dict), ...(rules as Dict), ...(ui as Dict) };

// Source strings reach the screen with original spacing/newlines; dictionary keys are whitespace-normalized.
const NORMALIZED: Record<string, string> = {};
for (const [key, value] of Object.entries(DICT)) NORMALIZED[key.replace(/\s+/g, " ").trim()] = value;

// Placeholder entries, longest first so a specific sentence wins over a short pattern.
const PATTERNS: readonly { re: RegExp; ko: string; names: readonly string[] }[] = Object.entries(DICT)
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
          return "(.+?)";
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("");
    return { re: new RegExp(`^${source}$`), ko, names };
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

function fill(template: string, params: Readonly<Record<string, string | number>> | readonly (string | number)[] | undefined): string {
  if (!params) return template;
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (whole, name: string) => {
    const value = Array.isArray(params) ? params[Number(name)] : (params as Record<string, string | number>)[name];
    return value === undefined ? whole : String(value);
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
  if (language === "en") return fill(source, params);
  const exact = DICT[source] ?? NORMALIZED[source.replace(/\s+/g, " ").trim()];
  if (exact) return fill(exact, params);
  if (!params) {
    for (const pattern of PATTERNS) {
      const m = pattern.re.exec(source);
      if (!m) continue;
      const values: Record<string, string> = {};
      pattern.names.forEach((name, i) => {
        values[name] = m[i + 1] as string;
      });
      return fill(pattern.ko, values);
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

/** Korean card-name lookup for deck-builder search (2단계 fills this; empty means English-only search for now). */
export const CARD_NAME_KO: Readonly<Record<string, string>> = {};

/** True when a card matches a search query by its English name or (once translated) its Korean name. */
export function cardNameMatches(code: string, englishName: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  if (englishName.toLowerCase().includes(q)) return true;
  const ko = CARD_NAME_KO[code];
  return ko !== undefined && ko.toLowerCase().includes(q);
}
