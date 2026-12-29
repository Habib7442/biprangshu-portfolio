import bn from "./bn.json";
import en from "./en.json";
import hi from "./hi.json";

export const locales = ["en", "bn", "hi"] as const;
export type Locale = (typeof locales)[number];
export type Messages = typeof en;

type Tree = { [key: string]: string | Tree };

function merge(base: Tree, over: Tree): Tree {
  const result: Tree = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const current = result[key];
    result[key] =
      typeof value === "object" && typeof current === "object"
        ? merge(current, value)
        : value;
  }
  return result;
}

const files: Record<Locale, Tree> = { en, bn, hi };

/** Text for a language. Anything not translated yet falls back to English. */
export function getMessages(locale: Locale): Messages {
  return merge(en, files[locale]) as Messages;
}
