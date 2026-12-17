import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, parseSettings, restoreDefaults } from "../table-settings.ts";
import { cardNameMatches, t, translateText } from "./index.ts";

describe("t", () => {
  it("translates a known string and falls back to English for a missing one", () => {
    expect(t("Settings", undefined, "ko")).toBe("설정");
    expect(t("A string nobody translated yet", undefined, "ko")).toBe("A string nobody translated yet");
    expect(t("Settings", undefined, "en")).toBe("Settings");
  });

  it("fills numbered and named placeholders", () => {
    expect(t("{0} cards", [3], "en")).toBe("3 cards");
    expect(t("{name} is ready", { name: "Gandalf" }, "en")).toBe("Gandalf is ready");
  });

  it("keeps surrounding whitespace and leaves numbers and codes alone", () => {
    expect(translateText("  Settings  ", "ko")).toBe("  설정  ");
    expect(translateText("42", "ko")).toBe("42");
    expect(translateText("01001", "ko")).toBe("01001");
    expect(translateText("Settings", "en")).toBe("Settings");
  });
});

describe("language setting and save compatibility", () => {
  it("defaults to Korean, reads English back, and rejects anything else", () => {
    expect(DEFAULT_SETTINGS.language).toBe("ko");
    expect(parseSettings({}).language).toBe("ko");
    expect(parseSettings({ language: "en" }).language).toBe("en");
    expect(parseSettings({ language: "fr" }).language).toBe("ko");
  });

  it("survives a JSON round trip without touching the rest of the settings", () => {
    const stored = JSON.parse(JSON.stringify({ ...DEFAULT_SETTINGS, language: "en", theme: "light" })) as unknown;
    const read = parseSettings(stored);
    expect(read.language).toBe("en");
    expect(read.theme).toBe("light");
    // An old save with no language key (pre-Korean build) loads with every other value intact.
    const old = { ...DEFAULT_SETTINGS, theme: "light" } as Record<string, unknown>;
    delete old.language;
    expect(parseSettings(old)).toMatchObject({ language: "ko", theme: "light" });
  });

  it("restore defaults keeps the chosen language", () => {
    expect(restoreDefaults({ ...DEFAULT_SETTINGS, language: "en" }).language).toBe("en");
  });
});

describe("cardNameMatches", () => {
  it("matches the English name (RingsDB import keys stay English)", () => {
    expect(cardNameMatches("01001", "Aragorn", "arag")).toBe(true);
    expect(cardNameMatches("01001", "Aragorn", "gandalf")).toBe(false);
    expect(cardNameMatches("01001", "Aragorn", "")).toBe(true);
  });
});
