// The app's Text and TextInput on the web and the desktop (../text.tsx is the phone's, unchanged; metro.config.js serves this file from this web folder in its place on the web platform only): the
// phone's, with the phone's "Tap" in an instruction worded "Click" for a mouse (ui/web/click-words.ts). It is a copy of the phone's file from its first function on (it holds
// the face hooks the phone's file keeps to itself), held to it by scripts/checks/web-copies.test.ts.
import { useSyncExternalStore, type ComponentProps } from "react";
import { Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps } from "react-native";

import { translateText, useLanguage, type Language } from "../i18n/index.ts";
import { accessibility, subscribeAccessibility } from "../accessibility.ts";
import { off, usePlainTitles } from "../display-prefs.ts";
import { faceClass } from "../faces.ts";
import { clickChildren } from "./click-words.ts";

// Bold Text (the phone's, read from the one accessibility store) and the Title font setting decide the face (faces.ts). Each is one boolean
// snapshot, so a text re-renders only when its own answer changes.
const boldOn = () => accessibility().boldText;

function useFaceClass(className: string | undefined): string {
  const bold = useSyncExternalStore(subscribeAccessibility, boldOn, off);
  const plain = usePlainTitles();
  return faceClass(className, { bold, plain });
}

// Korean display layer: every drawn string passes through here, so translating direct string children (and the
// accessibility label/hint) here covers the screens and the table chrome without touching call sites or game data.
// Nested elements are left alone: a nested Text translates its own children. In Korean the face is Pretendard
// (font-korean), because Barlow/Marcellus have no Hangul glyphs; weights still pick the family's file.
function koreanFace(face: string, language: Language): string {
  if (language !== "ko") return face;
  const tokens = face.split(/\s+/).filter(Boolean).filter((token) => token !== "font-body" && token !== "font-display");
  return ["font-korean", ...tokens].join(" ");
}

function translateChildren(children: TextProps["children"], language: Language): TextProps["children"] {
  if (language === "en") return children;
  if (typeof children === "string") return translateText(children, language);
  if (Array.isArray(children)) return children.map((child) => (typeof child === "string" ? translateText(child, language) : child));
  return children;
}

// `ref` reaches the native text through the props (React 19); it is typed so a screen reader's focus can be sent to a title (use-reader-focus.ts).
export function Text({ className, children, accessibilityLabel, accessibilityHint, ...props }: TextProps & { className?: string; ref?: ComponentProps<typeof NativeText>["ref"] }) {
  const face = useFaceClass(className);
  const language = useLanguage();
  return (
    <NativeText
      className={koreanFace(face, language)}
      accessibilityLabel={accessibilityLabel === undefined ? undefined : translateText(accessibilityLabel, language)}
      accessibilityHint={accessibilityHint === undefined ? undefined : translateText(accessibilityHint, language)}
      {...props}
    >
      {clickChildren(translateChildren(children, language))}
    </NativeText>
  );
}

export function TextInput({ className, placeholder, accessibilityLabel, accessibilityHint, ...props }: TextInputProps & { className?: string }) {
  const face = useFaceClass(className);
  const language = useLanguage();
  return (
    <NativeTextInput
      className={koreanFace(face, language)}
      placeholder={placeholder === undefined ? undefined : translateText(placeholder, language)}
      accessibilityLabel={accessibilityLabel === undefined ? undefined : translateText(accessibilityLabel, language)}
      accessibilityHint={accessibilityHint === undefined ? undefined : translateText(accessibilityHint, language)}
      {...props}
    />
  );
}
