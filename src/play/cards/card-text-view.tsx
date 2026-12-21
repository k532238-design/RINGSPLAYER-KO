// A card's printed text in React Native: one paragraph per line, the timing words bold, the stat and sphere icons inline in
// place of their bracket words, flavor text italic and muted (card-text.ts parses the catalog's markup).
import { View } from "react-native";

import { cardTextParagraphs, type TextRun } from "./card-text.ts";
import { GameIcon } from "../../ui/game-icon.tsx";
import { SPHERE_TINT } from "../../ui/icon-map.ts";
import { cardReverseLookup } from "../../ui/i18n/cards.ts";
import { useLanguage } from "../../ui/i18n/index.ts";
import type { TableToken } from "../../ui/tokens.ts";
import { useUiScale } from "../../ui/ui-scale.ts";
import { Text } from "../../ui/text.tsx";

const TONES = {
  night: { text: "text-bone", flavor: "text-muted", icon: "bone" },
  paper: { text: "text-cardInk", flavor: "text-cardInkMuted", icon: "cardInk" },
} as const satisfies Record<string, { text: string; flavor: string; icon: TableToken }>;


function Run({ run, icon }: { run: TextRun; icon: TableToken }) {
  const s = useUiScale();
  // An image inline in the line's Text, centred on the line's text: the web wrapper is an inline-flex box whose bottom
  // edge sits on the baseline, so `inline` lifts it with vertical-align: middle on the web (game-icon.tsx).
  if (run.kind === "icon") return <GameIcon name={run.name} size={15 * s} tint={SPHERE_TINT[run.name] ?? icon} label={run.word} inline />;
  const weight = run.bold ? "font-semibold" : "";
  const style = run.italic ? "italic" : "";
  return <Text className={`${weight} ${style}`.trim() || undefined}>{run.text}</Text>;
}

// `reading` sets the text larger, 18 on 28, for a rule read in a tablet's reading pane.
export function CardTextView({ text, tone = "night", testID, reading = false }: { text: string | null | undefined; tone?: keyof typeof TONES; testID?: string; reading?: boolean }) {
  const s = useUiScale();
  const language = useLanguage();
  // Korean mode: a player card's English printed text is swapped for its Korean text (ko/cards) before it is split into
  // styled runs; a string the card data does not know (errata, a rule's own words, an encounter card) stays as it is and
  // each run's Text translates it through the dictionary, then falls back to English as printed.
  const source = text && language === "ko" ? (cardReverseLookup(text) ?? text) : text;
  const paragraphs = cardTextParagraphs(source);
  if (paragraphs.length === 0) return null;
  const colors = TONES[tone];
  return (
    <View testID={testID} className="gap-3">
      {paragraphs.map((paragraph, index) => (
        <Text
          key={index}
          className={paragraph.flavor ? `text-center text-body italic ${colors.flavor}` : `text-body ${colors.text}`}
          style={reading ? { fontSize: 18 * s, lineHeight: 28 * s } : { lineHeight: 23 * s }}
        >
          {paragraph.runs.map((run, at) => (
            <Run key={at} run={run} icon={colors.icon} />
          ))}
        </Text>
      ))}
    </View>
  );
}
