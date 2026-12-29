import { describe, expect, it } from "vitest";
import { telLink, waLink, type WaLinkOptions } from "@/lib/contact";

// Not a real number.
const number = "+00 00000 00000";

function message(options: WaLinkOptions) {
  return new URL(waLink(options, number)!).searchParams.get("text");
}

describe("waLink", () => {
  it("returns null when there is no number", () => {
    expect(waLink({ intent: "general", locale: "en" }, "")).toBeNull();
    expect(waLink({ intent: "general", locale: "en" }, "  ")).toBeNull();
  });

  it("uses only the digits of the number", () => {
    const link = waLink({ intent: "general", locale: "en" }, number);
    expect(link).toMatch(/^https:\/\/wa\.me\/000000000000\?text=Hello%20Biprangshu/);
  });

  // The wording comes from appendix A of docs/PRD.md.
  it.each<[WaLinkOptions, string]>([
    [
      { intent: "general", locale: "en" },
      "Hello Biprangshu ji, I would like to know about a vastu consultation.",
    ],
    [
      { intent: "service", service: "home", city: "Silchar", locale: "en" },
      "Hello Biprangshu ji, I would like to book a home vastu consultation in Silchar.",
    ],
    [
      { intent: "city", city: "Silchar", locale: "en" },
      "Hello Biprangshu ji, I am in Silchar and would like a vastu consultation.",
    ],
    [
      { intent: "visit", city: "Guwahati", dates: "Jan 10 to 12", locale: "en" },
      "Hello Biprangshu ji, I saw you are visiting Guwahati on Jan 10 to 12. I would like to book a visit.",
    ],
    [
      { intent: "tip", tip: "A & B {c}?", locale: "en" },
      'Hello Biprangshu ji, about today\'s vastu tip: "A & B {c}?". I have a question about my home.',
    ],
    [
      { intent: "package", package: "Test", locale: "en" },
      "Hello Biprangshu ji, I am interested in the Test package.",
    ],
    [
      { intent: "booking", ref: "TEST-1", locale: "en" },
      "Hello Biprangshu ji, my booking reference is TEST-1. I am sending my floor plan here.",
    ],
    [
      { intent: "reschedule", ref: "TEST-1", locale: "en" },
      "Hello Biprangshu ji, my booking reference is TEST-1. I would like to change my slot.",
    ],
  ])("writes the message for %o", (options, expected) => {
    expect(message(options)).toBe(expected);
  });

  it("sends a review request to the customer, not to Biprangshu", () => {
    const link = waLink(
      { intent: "review_request", to: "+11 1", reviewLink: "https://example.com/r", locale: "en" },
      number,
    )!;
    expect(link).toContain("wa.me/111?");
    expect(new URL(link).searchParams.get("text")).toBe(
      "Thank you for your consultation. If it helped, a short Google review would mean a lot: https://example.com/r",
    );
  });

  it("keeps Bengali and Hindi text intact", () => {
    expect(message({ intent: "city", city: "শিলচর", locale: "bn" })).toContain("শিলচর");
    expect(message({ intent: "city", city: "सिलचर", locale: "hi" })).toContain("सिलचर");
  });
});

describe("telLink", () => {
  it("returns null when there is no number", () => {
    expect(telLink("")).toBeNull();
  });
  it("removes spaces", () => {
    expect(telLink(number)).toBe("tel:+000000000000");
  });
});
