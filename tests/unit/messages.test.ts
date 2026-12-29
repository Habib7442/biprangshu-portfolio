import { describe, expect, it } from "vitest";
import { getMessages, locales } from "@/messages";
import bn from "@/messages/bn.json";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";

function keys(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" ? keys(child, `${prefix}${key}.`) : `${prefix}${key}`,
  );
}

describe("messages", () => {
  it.each(locales)("has every text in %s, using English where needed", (locale) => {
    expect(keys(getMessages(locale)).sort()).toEqual(keys(en).sort());
  });

  it("has no translation without an English text", () => {
    expect(keys(en)).toEqual(expect.arrayContaining([...keys(bn), ...keys(hi)]));
  });
});
