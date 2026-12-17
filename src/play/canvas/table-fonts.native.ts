// The faces the table canvas draws with (docs/design-system.md, Type): names and small words in Barlow Semi Condensed, numbers in
// Marcellus SC (Barlow semibold under the Title font setting's Plain), both embedded; the system face stands in for the moment a font file takes to load. The combat spotlight's faces
// (`useSpotFonts`) are loaded once by its layer, not once for each attack it plays; they are null while the file loads. Every file and size is loaded
// once for the app and shared by the canvas, its token layer and the spotlight's layer (table-assets.native.ts).
// Every size is Medium's times the UI scale (ui-scale.ts, user request, 2026-10-28), which the canvas root passes in.
import { matchFont, type SkFont } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { Platform } from "react-native";

import { useLanguage } from "../../ui/i18n/index.ts";
import type { Fonts } from "./pieces.native.tsx";
import { SPOT } from "../spotlight/shape.ts";
import { useSharedFont } from "./table-assets.native.ts";

export const MARCELLUS = require("../../../assets/fonts/MarcellusSC-Regular.ttf") as number;
const BARLOW = require("../../../assets/fonts/BarlowSemiCondensed-SemiBold.ttf") as number;
const BARLOW_BOLD = require("../../../assets/fonts/BarlowSemiCondensed-Bold.ttf") as number;
// Korean: Skia has no font fallback, so words drawn on the canvas use Pretendard (Hangul glyphs) in Korean.
// Numbers keep Marcellus SC. The result word of the spotlight is a word, so it follows the language too.
const PRETENDARD = require("../../../assets/fonts/Pretendard-SemiBold.ttf") as number;
const PRETENDARD_BOLD = require("../../../assets/fonts/Pretendard-Bold.ttf") as number;

/**
 * The spotlight's faces: the attack value and the matchup line's numbers (Marcellus SC 30), the damage count in the target's corner and
 * the gauge's counts (Marcellus SC 19), the "+n" (Marcellus SC 14), the result (Marcellus SC 40), the matchup line's word (Barlow
 * semibold 22) and the note (Barlow Bold 15).
 */
export type SpotFonts = { pill: SkFont | null; count: SkFont | null; word: SkFont | null; result: SkFont | null; matchup: SkFont | null; note: SkFont | null };

/** The title file: Marcellus SC, or Barlow semibold under the Title font setting's Plain (display-prefs.ts). */
export const titleFile = (plain: boolean): number => (plain ? BARLOW : MARCELLUS);

/** The spotlight's faces at a UI scale; each is null while its file loads. `plain` draws the numbers and the result word in Barlow semibold. */
export function useSpotFonts(scale = 1, plain = false): SpotFonts {
  const korean = useLanguage() === "ko";
  const title = korean ? PRETENDARD : titleFile(plain);
  const pill = useSharedFont(titleFile(plain), SPOT.attackSize * scale);
  const count = useSharedFont(titleFile(plain), 19 * scale);
  const word = useSharedFont(titleFile(plain), 14 * scale);
  const result = useSharedFont(title, SPOT.resultSize * scale);
  const matchup = useSharedFont(korean ? PRETENDARD : BARLOW, SPOT.matchupWord * scale);
  const note = useSharedFont(korean ? PRETENDARD_BOLD : BARLOW_BOLD, SPOT.noteSize * scale);
  return useMemo(() => ({ pill, count, word, result, matchup, note }), [pill, count, word, result, matchup, note]);
}

export function useTableFonts(scale = 1, plain = false): Fonts {
  const korean = useLanguage() === "ko";
  const family = Platform.select({ ios: "Helvetica", default: "sans-serif" });
  const systemNames = useMemo(() => matchFont({ fontFamily: family, fontSize: 11 * scale }), [family, scale]);
  const systemSmall = useMemo(() => matchFont({ fontFamily: family, fontSize: 10 * scale, fontWeight: "bold" }), [family, scale]);
  const systemBadge = useMemo(() => matchFont({ fontFamily: family, fontSize: 11 * scale, fontWeight: "bold" }), [family, scale]);
  const systemLabel = useMemo(() => matchFont({ fontFamily: family, fontSize: 14 * scale }), [family, scale]);
  const names = useSharedFont(korean ? PRETENDARD : BARLOW, 12 * scale);
  const label = useSharedFont(korean ? PRETENDARD : BARLOW, 15 * scale);
  const small = useSharedFont(korean ? PRETENDARD_BOLD : BARLOW_BOLD, 11 * scale);
  const badge = useSharedFont(korean ? PRETENDARD_BOLD : BARLOW_BOLD, 12 * scale);
  const marcellus = useSharedFont(titleFile(plain), 12 * scale);
  return { names: names ?? systemNames, numbers: marcellus ?? systemNames, small: small ?? systemSmall, badge: badge ?? systemBadge, label: label ?? systemLabel };
}
