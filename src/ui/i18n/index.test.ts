import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, parseSettings, restoreDefaults } from "../table-settings.ts";
import { cardSideTextKo, traitsLineKo } from "./cards.ts";
import { cardNameMatches, t, translateCardText, translateText } from "./index.ts";
import koreanRules from "./ko/rules-glossary.json";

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

describe("Korean names and particles (1.5단계)", () => {
  it("shows a campaign or scenario name whole, never split at its ' of '", () => {
    expect(t("Fellowship of the Ring", undefined, "ko")).toBe("반지 원정대");
    expect(t("The Return of the King", undefined, "ko")).toBe("왕의 귀환");
    expect(t("The Dark of Mirkwood", undefined, "ko")).toBe("어둠숲의 어둠");
    expect(t("The Oath (Campaign)", undefined, "ko")).toBe("맹세");
    expect(translateText("The Two Towers", "ko")).toBe("두 개의 탑");
  });

  it("keeps the bare '{0} of {1}' pattern for numbers only", () => {
    expect(t("3 of 10", undefined, "ko")).toBe("10 중 3");
    expect(t("Sword of Kings", undefined, "ko")).toBe("Sword of Kings");
  });

  it("counts scenarios and campaigns in Korean, singular included", () => {
    expect(t("5 scenarios", undefined, "ko")).toBe("5개 시나리오");
    expect(t("1 scenario", undefined, "ko")).toBe("1개 시나리오");
    expect(t("8 campaigns", undefined, "ko")).toBe("8개 캠페인");
  });

  it("translates a known name captured inside a longer sentence", () => {
    expect(t("New playthrough of {0}, {1}", ["Fellowship of the Ring", "6 scenarios"], "ko")).toBe("반지 원정대의 새 플레이 시작, 6개 시나리오");
    expect(t("{0} is coming soon.", ["The Two Towers"], "ko")).toBe("두 개의 탑은 곧 나옵니다.");
  });

  it("translates the card picture sheet, including the size phrase captured inside it", () => {
    const sentence =
      "Card pictures aren't built into the app, which keeps updates small. They download from ringsplayer.app (61 MB, so Wi-Fi is best) and stay on this device. Later updates only fetch new or changed ones. Until a picture arrives, its card shows as text.";
    expect(translateText(sentence, "ko")).toBe(
      "카드 그림은 앱에 내장되어 있지 않아 업데이트 용량이 작게 유지됩니다. 그림은 ringsplayer.app에서 다운로드되어 이 기기에 저장됩니다 (약 61 MB, Wi-Fi 환경 권장). 이후 업데이트에서는 새 그림이나 바뀐 그림만 받아옵니다. 그림이 도착하기 전까지 해당 카드는 텍스트로 표시됩니다.",
    );
    expect(translateText("You can start it in Settings, Storage.", "ko")).toBe("설정 > 저장 공간에서 언제든 시작할 수 있습니다.");
    expect(translateText("New playthrough", "ko")).toBe("새 플레이 시작");
  });

  it("picks the particle from the last sound of the filled value", () => {
    expect(t("Added {0} to favourites", ["Aragorn"], "ko")).toBe("아라곤을 즐겨찾기에 추가했습니다");
    expect(t("Added {0} to favourites", ["Frodo"], "ko")).toBe("Frodo를 즐겨찾기에 추가했습니다");
    expect(t("Added {0} to favourites", ["프로도"], "ko")).toBe("프로도를 즐겨찾기에 추가했습니다");
    expect(t("Added {0} to favourites", ["아라고른"], "ko")).toBe("아라고른을 즐겨찾기에 추가했습니다");
    expect(t("{0} is 0", [2], "ko")).toBe("2는 0입니다");
    expect(t("{0} is 0", [3], "ko")).toBe("3은 0입니다");
    expect(t("{0} leaves play", [5], "ko")).toBe("5가 플레이를 떠납니다");
    expect(t("{0} leaves play", [3], "ko")).toBe("3이 플레이를 떠납니다");
    expect(t("Moved {0} to {1}", ["덱", 3], "ko")).toBe("덱을 3으로 이동했습니다");
    expect(t("Moved {0} to {1}", ["덱", 2], "ko")).toBe("덱을 2로 이동했습니다");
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

  it("matches the Korean name as well (2.0단계)", () => {
    expect(cardNameMatches("01001", "Aragorn", "아라곤")).toBe(true);
    expect(cardNameMatches("01001", "Aragorn", "간달프")).toBe(false);
  });
});

describe("player card Korean data (2.0단계)", () => {
  it("translates a player card name, trait line and printed text", () => {
    expect(translateText("Aragorn", "ko")).toBe("아라곤");
    expect(translateText("Gandalf", "ko")).toBe("간달프");
    expect(translateText("Dúnedain. Noble. Ranger.", "ko")).toBe("두네다인. 귀족. 레인저.");
    const text = "Sentinel.\n<b>Response:</b> After Aragorn commits to a quest, spend 1 resource from his resource pool to ready him.";
    expect(translateCardText(text, "ko")).toBe(
      "파수꾼.\n<b>반응:</b> 아라곤이 퀘스트에 투입된 후, 그의 자원 풀에서 자원 1개를 지불하여 그를 준비시킨다.",
    );
  });

  it("keeps English as the fallback for text without Korean data, and in English mode", () => {
    expect(translateCardText("Qzxv plmokn zzz.", "ko")).toBe("Qzxv plmokn zzz.");
    expect(translateCardText("Aragorn", "en")).toBe("Aragorn");
    expect(traitsLineKo("Dúnedain. Noble. Ranger.")).toBe("두네다인. 귀족. 레인저.");
    expect(traitsLineKo(JSON.stringify(["Hobbit", "Unknown Trait"]))).toBe("호빗. Unknown Trait.");
    expect(cardSideTextKo("21074", "B")).toContain("동료를 플레이하거나 플레이 영역에 놓을 수 없다.");
  });
});

describe("quest and encounter card Korean data (3.0단계)", () => {
  it("translates an encounter card name, trait line and printed text", () => {
    expect(translateText("Goblin Sniper", "ko")).toBe("고블린 저격수");
    expect(traitsLineKo('["Goblin","Orc"]')).toBe("고블린. 오크.");
    expect(translateCardText("Shrine to Morgoth", "ko")).toBe("모르고스의 신전");
    expect(translateCardText("Shrine to Morgoth", "en")).toBe("Shrine to Morgoth");
    expect(t("The Ring Goes South", undefined, "ko")).toBe("반지는 남쪽으로");
  });

  it("has Korean data for a quest card and a location with a back face", () => {
    expect(cardSideTextKo("904702", "A")).toContain("모르고스의 신전이 활성 장소인 동안");
    expect(traitsLineKo('["Corsair"]')).toBe("해적.");
    expect(translateText("No progress can be placed on it while a Great Barrow is in play.", "ko")).not.toBe(
      "No progress can be placed on it while a Great Barrow is in play.",
    );
  });

  it("fills a play dictionary template with a translated card name and particle", () => {
    expect(translateText("Key moments", "ko")).toBe("주요 순간");
    expect(t("Damage on {0}:", ["Aragorn"], "ko")).toBe("아라곤의 피해:");
  });
});

describe("play sentences and fragments (3.5단계)", () => {
  it("translates a filled play sentence through its template", () => {
    expect(translateText("Tap again: Aragorn is destroyed", "ko")).toBe("다시 누르기: 아라곤이 파괴됩니다");
  });

  it("fills a placeholder that repeats in the same template with the same value", () => {
    const key = "Claim {card}: choose a ready hero you control to exhaust. {card} is attached to it.";
    expect(t(key, { card: "Aragorn" }, "ko")).toBe("아라곤 획득: 소진할 내 준비 상태 영웅을 고르세요. 아라곤이 그 영웅에게 장착됩니다.");
    expect(translateText("Claim Aragorn: choose a ready hero you control to exhaust. Aragorn is attached to it.", "ko")).toBe(
      "아라곤 획득: 소진할 내 준비 상태 영웅을 고르세요. 아라곤이 그 영웅에게 장착됩니다.",
    );
  });

  it("keeps a short fragment pattern from swallowing a longer sentence", () => {
    const sentence = "The players lose when the tower holds four tokens";
    expect(t(sentence, undefined, "ko")).toBe(sentence);
  });

  it("still matches a short fragment with a short fill", () => {
    expect(translateText("Under Aragorn", "ko")).toBe("아라곤 아래");
  });
});

describe("rules glossary Korean data (4.0단계)", () => {
  it("passes every Korean title, search term and paragraph through translateText and t unchanged", () => {
    let checked = 0;
    for (const [id, rule] of Object.entries(koreanRules.entries)) {
      for (const text of [rule.title, ...rule.terms, ...rule.paragraphs]) {
        checked += 1;
        expect(translateText(text, "ko"), id).toBe(text);
        expect(t(text, undefined, "ko"), id).toBe(text);
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it("keeps the Korean glossary document labels and see-also names as written", () => {
    for (const label of [...Object.values(koreanRules.documents), ...Object.values(koreanRules.seeAlso ?? {})]) {
      expect(translateText(label, "ko"), label).toBe(label);
    }
  });
});

describe("누락 문구 보완 패치 (5.0단계)", () => {
  it("읽기: 단계 표시와 완료까지 필요한 퀘스트 포인트가 문장 단위로 번역된다", () => {
    expect(translateText("Stage 1 of 3", "ko")).toBe("3단계 중 1단계");
    expect(translateText("Player 2 · Stage 3 of 4", "ko")).toBe("플레이어 2 · 4단계 중 3단계");
    expect(translateText("Back to stage 2 of 3", "ko")).toBe("3단계 중 2단계로 복귀");
    expect(translateText("8 quest points to complete it", "ko")).toBe("완료하려면 퀘스트 포인트 8이 필요합니다");
    expect(translateText("1 quest point to complete it", "ko")).toBe("완료하려면 퀘스트 포인트 1이 필요합니다");
  });

  it("읽기: 퀘스트 진행 화면의 버튼이 번역된다", () => {
    expect(t("Begin", undefined, "ko")).toBe("시작");
    expect(t("Continue", undefined, "ko")).toBe("계속");
    expect(t("Progress", undefined, "ko")).toBe("진행");
  });

  it("읽기: 프리빌트 덱 이름과 'In N decks' 행이 번역된다", () => {
    expect(t("Leadership Deck", undefined, "ko")).toBe("리더십 덱");
    expect(t("Stealth and Steadfastness", undefined, "ko")).toBe("은밀함과 굳건함");
    expect(t("Wisdom and Wizardry", undefined, "ko")).toBe("지혜와 마법");
    expect(t("In {0} decks · {1}", [3, "리더십 덱, 은밀함과 굳건함, 지혜와 마법"], "ko")).toBe(
      "덱 3개에 포함 · 리더십 덱, 은밀함과 굳건함, 지혜와 마법",
    );
  });

  it("보호: 짧은 조각 패턴이 문장을 삼키지 않는다", () => {
    expect(translateText("No connection. Try again.", "ko")).toBe("연결이 없습니다. 다시 시도하세요.");
    expect(t("The players lose when the tower holds four tokens", undefined, "ko")).toBe(
      "The players lose when the tower holds four tokens",
    );
  });
});
