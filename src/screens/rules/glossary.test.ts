import { describe, expect, it } from "vitest";

import { bookPage, glossary, glossaryEntry, glossaryIn, glossarySource, paragraphs, ruleParagraphs, ruleTip, ruleTitle, scenarioRuleDoc, searchGlossary, seeAlso, seeAlsoIn } from "./glossary.ts";
import { KEYWORD_RULES, TIMING_RULES } from "../../play/cards/keyword-rules.ts";
import { translateText } from "../../ui/i18n/index.ts";
import koreanRules from "../../ui/i18n/ko/rules-glossary.json";

const GLOSSARY = glossary();

describe("GLOSSARY", () => {
  it("holds the rule books' spans and leaves out decklists, setups and stages", () => {
    const docs = new Set(GLOSSARY.map((entry) => entry.doc));
    expect([...docs].sort()).toEqual(["bts", "dcce", "easy-mode", "emce", "faq", "fos", "hoem", "jtr", "kd", "learn-to-play", "mec108", "mec109", "mec112", "mec113", "rr", "rtm", "rtr", "saf", "tdm", "tdom", "tld", "trg", "witw"]);
    expect(GLOSSARY.some((entry) => /^(decklist\.|mec109\.(starter-|setup-|stage-)|dcce\.(campaign-)?setup-|emce\.setup-|mec108\.(campaign-)?setup-|mec11[23]\.setup-|(?:sotm|dwd)\.setup-)/.test(entry.id))).toBe(false);
    expect(glossaryEntry("dcce.gaining-xp")?.source).toBe("Dream-chaser campaign rulebook · page 29");
    expect(glossaryEntry("mec109.hide-tests")?.source).toBe("Fellowship of the Ring campaign book · page 4");
    expect(glossaryEntry("emce.treasure")?.source).toBe("Ered Mithrin campaign rulebook · page 3");
    expect(glossaryEntry("mec112.campaign-mode-aragorn")?.source).toBe("The Two Towers campaign rulebook · page 4");
    expect(glossaryEntry("sotm.escape-test")?.source).toBe("The Dead Marshes rules · page 1");
    expect(glossaryEntry("mec113.campaign-mode-aragorn")?.source).toMatch(/^The Return of the King campaign rulebook · page \d+$/);
  });

  it("sorts by title without entry numbers, step numbers or quote marks", () => {
    const ids = GLOSSARY.map((entry) => entry.id);
    expect(ids.indexOf("faq.limitations-on-attacks")).toBeGreaterThan(ids.indexOf("rr.action"));
    expect(ids.indexOf("faq.first-player-elimination")).toBeGreaterThan(ids.indexOf("rr.action"));
    expect(ids.indexOf("rr.step-1-2")).toBeGreaterThan(ids.indexOf("rr.action"));
    expect(GLOSSARY[0]?.title).toMatch(/^A/);
  });
});

describe("the lazy glossary", () => {
  it("is parsed once and the entries are kept", () => {
    expect(glossary()).toBe(glossary());
    expect(glossaryEntry("rr.action")).toBe(glossary().find((entry) => entry.id === "rr.action"));
    expect(glossaryEntry("no.such.rule")).toBeNull();
  });

  it("finds the same entries when the same query is asked again (the folded fields are kept)", () => {
    const first = searchGlossary(GLOSSARY, "attachment").map((entry) => entry.id);
    expect(first.length).toBeGreaterThan(1);
    expect(searchGlossary(GLOSSARY, "attachment").map((entry) => entry.id)).toEqual(first);
    // Two letters search titles and terms only; three also reach the text.
    expect(searchGlossary(GLOSSARY, "at").length).toBeLessThan(searchGlossary(GLOSSARY, "att").length + GLOSSARY.length);
  });
});

describe("searchGlossary", () => {
  it("puts a title that starts with the query first, then names, then text", () => {
    const ids = searchGlossary(GLOSSARY, "Surge").map((entry) => entry.id);
    expect(ids.slice(0, 2).sort()).toEqual(["ltp.surge", "rr.surge"]);
    expect(ids).toContain("rr.keywords");
  });

  it("folds accents and curly quotes, and returns everything for an empty query", () => {
    expect(searchGlossary(GLOSSARY, "ring-bearer's life").map((entry) => entry.id)).toContain("mec109.ringbearers-life");
    expect(searchGlossary(GLOSSARY, "  ")).toHaveLength(GLOSSARY.length);
  });
});

describe("paragraphs", () => {
  it("drops the heading, joins wrapped lines and opens a paragraph at each bullet and step", () => {
    const action = paragraphs(glossaryEntry("rr.action")!);
    expect(action[0]).toBe(
      "Some abilities are labeled by the word “Action” followed by ability text. These abilities can only be initiated by a player during an action window. For details on when action windows occur during each round, see Appendix I on page 20.",
    );
    expect(action.filter((paragraph) => paragraph.startsWith("◊"))).toHaveLength(4);
    expect(action.at(-1)).toBe("See also: Ability, Triggered Ability, Appendix I");
    expect(paragraphs(glossaryEntry("rr.setup")!).filter((paragraph) => /^\d\. /.test(paragraph))).toHaveLength(7);
  });

  it("drops a heading wrapped over two lines", () => {
    expect(paragraphs(glossaryEntry("rr.attacks-outside-the-combat-phase")!)[0]).toMatch(/^If an enemy makes an attack/);
  });
});

describe("seeAlso", () => {
  it("shows a quoted name without its quote marks and comma", () => {
    expect(seeAlso(glossaryEntry("rr.attachment-cards")!, GLOSSARY).map((link) => link.name)).toContain("Cannot have attachments");
  });

  it("links each name to an entry of the same book, and keeps a name with none", () => {
    const links = seeAlso(glossaryEntry("rr.action")!, GLOSSARY);
    expect(links.map((link) => [link.name, link.entry?.id ?? null])).toEqual([
      ["Ability", null],
      ["Triggered Ability", "rr.triggered-ability"],
      ["Appendix I", null],
    ]);
  });
});

describe("bookPage", () => {
  it("opens each bundled book (the campaign books, Learn to Play, the Rules Reference) on the rule's page, and no other book", () => {
    expect(bookPage(glossaryEntry("mec109.hide-tests")!)).toEqual({ id: "fellowship-of-the-ring", name: "Fellowship of the Ring campaign book", page: 4 });
    expect(bookPage(glossaryEntry("ltp.surge")!)).toEqual({ id: "learn-to-play", name: "Learn to Play", page: 22 });
    expect(bookPage(glossaryEntry("rr.surge")!)).toEqual({ id: "rules-reference", name: "Rules Reference", page: 17 });
    expect(bookPage(glossaryEntry("tdom.mirkwood-paths")!)).toEqual({ id: "the-dark-of-mirkwood", name: "The Dark of Mirkwood rulebook", page: 7 });
    expect(bookPage(glossaryEntry("dcce.gaining-xp")!)).toEqual({ id: "dream-chaser", name: "Dream-chaser campaign rulebook", page: 29 });
    expect(bookPage(glossaryEntry("emce.treasure")!)).toEqual({ id: "ered-mithrin", name: "Ered Mithrin campaign rulebook", page: 3 });
    expect(bookPage(glossaryEntry("mec112.aragorn")!)).toEqual({ id: "the-two-towers", name: "The Two Towers campaign rulebook", page: 3 });
    expect(bookPage(glossaryEntry("faq.limitations-on-attacks")!)).toBeNull();
  });
});

describe("scenario setup spans", () => {
  it("are read on the briefing, not looked up: the glossary leaves out mec109, ltp and tdom setup spans", () => {
    expect(GLOSSARY.filter((entry) => /^(mec109|ltp|tdom)\.setup-/.test(entry.id))).toEqual([]);
    expect(glossaryEntry("tdom.campaign-mode")).not.toBeNull();
  });
});

describe("the rules a keyword chip quotes", () => {
  it("find the book of the scenario in play: its setup span, else its campaign's book, else none", () => {
    expect(scenarioRuleDoc("the-passing-of-the-grey-company", "the-return-of-the-king")).toBe("mec113");
    expect(scenarioRuleDoc("a-journey-to-rhosgobel", undefined)).toBe("jtr");
    expect(scenarioRuleDoc("the-hunt-for-gollum", undefined)).toBe("htg");
    expect(scenarioRuleDoc("conflict-at-the-carrock", undefined)).toBe("cac");
    expect(scenarioRuleDoc("a-scenario-with-no-span", undefined)).toBeNull();
    expect(scenarioRuleDoc("no-such-scenario", "the-two-towers")).toBe("mec112");
    expect(scenarioRuleDoc("no-such-scenario", undefined)).toBeNull();
  });

  it("give a span's paragraphs without See also, its source, and whether the Rules tab opens it", () => {
    const tip = ruleTip("rr.surge");
    expect(tip?.source).toBe("Rules Reference, page 17");
    expect(tip?.openable).toBe(true);
    expect(tip?.paragraphs.length).toBeGreaterThan(0);
    expect(tip?.paragraphs.some((line) => line.startsWith("See also:"))).toBe(false);
    // Not a document the app carries as a book: named, and opened in the Rules tab all the same.
    expect(ruleTip("trg.secrecy")).toMatchObject({ source: "The Redhorn Gate rules, page 1", openable: true });
    // The Honour of the Rohirrim spans are in no glossary document.
    expect(ruleTip("hon.siege")?.openable).toBe(false);
    expect(ruleTip("local:burn")).toMatchObject({ source: "Quest Companion (community source)", openable: false });
    expect(ruleTip("local:nothing")).toBeNull();
    expect(ruleTip("no.such.rule")).toBeNull();
  });

  it("키워드 팝업이 규칙 참조서 본문을 한국어로 보여준다", () => {
    const sentinel = ruleTip("rr.sentinel");
    expect(sentinel?.paragraphs.join(" ")).toMatch(/파수꾼은 키워드 능력/);
    expect(sentinel?.source).toBe("Rules Reference, page 15");
    expect(ruleTip("hon.siege")?.paragraphs.join(" ")).toMatch(/공성 키워드/);
    expect(ruleTip("alep.devoted")?.paragraphs.join(" ")).toMatch(/헌신 키워드/);
    expect(translateText(ruleTip("local:burn")!.paragraphs[0], "ko")).toMatch(/[가-힣]/);
    // Every keyword and timing word the table can offer quotes a Korean span.
    for (const word of [...Object.values(KEYWORD_RULES), ...Object.values(TIMING_RULES)]) {
      for (const id of word.rules) {
        const tip = ruleTip(id);
        if (tip) expect(tip.paragraphs.join(" "), id).toMatch(/[가-힣]/);
      }
    }
  });
});

describe("Korean rules glossary (4.0단계)", () => {
  it("has a Korean entry for every glossary entry and no other", () => {
    expect(Object.keys(koreanRules.entries).sort()).toEqual(GLOSSARY.map((entry) => entry.id).sort());
    expect(Object.keys(koreanRules.entries)).toHaveLength(507);
    expect(Object.keys(koreanRules.documents)).toHaveLength(23);
    for (const entry of GLOSSARY) {
      const korean = koreanRules.entries[entry.id];
      expect(korean.title, entry.id).toMatch(/[가-힣]/);
      expect(korean.terms.length, entry.id).toBeGreaterThan(0);
      expect(korean.paragraphs.length, entry.id).toBeGreaterThan(0);
      expect(korean.paragraphs.join(" "), entry.id).toMatch(/[가-힣]/);
    }
  });

  it("shows the Korean title, body and source in Korean, and the English ones in English", () => {
    const action = glossaryEntry("rr.action")!;
    expect(ruleTitle(action, "en")).toBe(action.title);
    expect(ruleTitle(action, "ko")).toBe("행동, 행동 능력");
    expect(glossarySource(action, "en")).toBe(action.source);
    expect(glossarySource(action, "ko")).toBe("규칙 참조서 · 3페이지");
    expect(glossarySource(glossaryEntry("dcce.gaining-xp")!, "ko")).toBe("드림체이서 캠페인 규칙서 · 29페이지");
    expect(glossarySource(glossaryEntry("sotm.escape-test")!, "ko")).toBe("죽은 자의 늪 규칙 · 1페이지");
    expect(ruleParagraphs(action, "en")[0]).toMatch(/^Some abilities are labeled/);
    expect(ruleParagraphs(action, "ko")[0]).toMatch(/^일부 능력은/);
    expect(ruleParagraphs(action, "ko").some((paragraph) => paragraph.startsWith("See also:"))).toBe(false);
    expect(ruleParagraphs(action, "en").some((paragraph) => paragraph.startsWith("See also:"))).toBe(false);
  });

  it("lists entries in Korean 가나다 order in Korean and keeps the English order in English", () => {
    const korean = glossaryIn(GLOSSARY, "ko").map((entry) => entry.id);
    expect(korean.indexOf("rr.guarded")).toBeLessThan(korean.indexOf("rr.attack-strength"));
    expect(korean.indexOf("rr.attack-strength")).toBeLessThan(korean.indexOf("rr.engagement-check"));
    expect(korean.indexOf("rr.exhausted")).toBeLessThan(korean.indexOf("rr.action-windows"));
    expect(korean.indexOf("rr.action-windows")).toBeLessThan(korean.indexOf("rr.action"));
    expect(glossaryIn(GLOSSARY, "en").map((entry) => entry.id)).toEqual(GLOSSARY.map((entry) => entry.id));
  });

  it("shows see-also links with Korean titles and Korean names for unlinked rules", () => {
    const action = glossaryEntry("rr.action")!;
    expect(seeAlsoIn(action, GLOSSARY, "en").map((link) => [link.name, link.entry?.id ?? null])).toEqual([
      ["Ability", null],
      ["Triggered Ability", "rr.triggered-ability"],
      ["Appendix I", null],
    ]);
    expect(seeAlsoIn(action, GLOSSARY, "ko").map((link) => [link.name, link.entry?.id ?? null])).toEqual([
      ["능력", null],
      ["발동 능력", "rr.triggered-ability"],
      ["부록 I", null],
    ]);
    expect(seeAlsoIn(glossaryEntry("rr.attachment-cards")!, GLOSSARY, "ko").map((link) => link.name)).toContain("장착 불가");
  });
});

describe("searchGlossary in Korean (4.0단계)", () => {
  it("finds entries by Korean title and term, title starts first", () => {
    const hourly = searchGlossary(GLOSSARY, "행동 기회").map((entry) => entry.id);
    expect(hourly[0]).toBe("rr.action-windows");
    expect(searchGlossary(GLOSSARY, "소진").map((entry) => entry.id)[0]).toBe("rr.exhausted");
    expect(searchGlossary(GLOSSARY, "파멸 X").map((entry) => entry.id)).toContain("rr.doomed-x");
  });

  it("reaches Korean body text from two Hangul syllables on", () => {
    expect(searchGlossary(GLOSSARY, "변수").map((entry) => entry.id)).toContain("rr.modifiers");
    expect(searchGlossary(GLOSSARY, "배정").map((entry) => entry.id)).toContain("rr.damage");
  });

  it("keeps English queries working, and keeps the English ranking when the list is in Korean order", () => {
    expect(searchGlossary(GLOSSARY, "Surge").map((entry) => entry.id).slice(0, 2).sort()).toEqual(["ltp.surge", "rr.surge"]);
    expect(searchGlossary(GLOSSARY, "exhausted").map((entry) => entry.id)).toContain("rr.exhausted");
    const koreanOrder = glossaryIn(GLOSSARY, "ko");
    expect(searchGlossary(koreanOrder, "행동 기회")[0].id).toBe("rr.action-windows");
  });
});
