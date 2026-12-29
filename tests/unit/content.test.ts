import { afterEach, describe, expect, it, vi } from "vitest";
import { sectionTones } from "@/components/home/tones";
import { getHomeContent, selectHome } from "@/lib/content";
import { localContent } from "@/lib/content/local";
import { samples } from "@/lib/content/samples";
import type { Content } from "@/lib/content/types";
import { formatPrice } from "@/lib/price";

const now = new Date("2027-01-10T20:00:00Z"); // already Jan 11 in India
const nothing: Content = { packages: [], cities: [], city_visits: [], daily_tips: [], testimonials: [], faqs: [] };
const withSamples: Content = { ...localContent, ...samples(now) };

afterEach(() => vi.unstubAllEnvs());

describe("samples", () => {
  it("show in development only", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(JSON.stringify(await getHomeContent(now))).toMatch(/sample/i);
    vi.stubEnv("NODE_ENV", "production");
    expect(JSON.stringify(await getHomeContent(now))).not.toMatch(/sample/i);
  });

  it("say that they are samples, each one", () => {
    const { city_visits, daily_tips, testimonials } = samples(now);
    for (const { note } of city_visits) expect(note.en).toMatch(/^Sample/);
    for (const { body } of [...daily_tips, ...testimonials]) expect(body.en).toMatch(/^Sample/);
  });
});

describe("the content of the live site", () => {
  it("has no placeholder and nothing marked as a sample", () => {
    expect(JSON.stringify(localContent)).not.toMatch(/TBD|sample|lorem/i);
  });

  it("has a price for every package that can be booked, in whole paise", () => {
    for (const { price_paise, price_display, bookable } of localContent.packages) {
      expect(price_display === "on_request").toBe(price_paise === null);
      expect(bookable).toBe(price_paise !== null);
      if (price_paise !== null) expect(Number.isInteger(price_paise)).toBe(true);
    }
  });
});

describe("selectHome", () => {
  const visit = (id: string, start_date: string, end_date: string, is_live = true) => ({
    id, city_id: "x", start_date, end_date, note: { en: id }, is_live,
  });

  it("shows two coming visits at most, the earliest first, by the date in India", () => {
    const city_visits = [
      visit("third", "2027-03-01", "2027-03-02"),
      visit("over", "2027-01-08", "2027-01-10"),
      visit("second", "2027-02-01", "2027-02-02"),
      visit("last day", "2027-01-09", "2027-01-11"),
      visit("hidden", "2027-01-12", "2027-01-13", false),
    ];
    expect(selectHome({ ...nothing, city_visits }, now).visits.map(({ id }) => id)).toEqual(["last day", "second"]);
  });

  it("takes the tip set for the day in India, then one from the pool", () => {
    const tip = (tip_date: string | null, en: string) => ({ tip_date, body: { en }, is_live: true });
    const pool = [tip(null, "a"), tip(null, "b")];
    const set = [tip("2027-01-10", "yesterday"), tip("2027-01-11", "today")];
    expect(selectHome({ ...nothing, daily_tips: [...pool, ...set] }, now).tip?.body.en).toBe("today");
    expect(selectHome({ ...nothing, daily_tips: pool }, now).tip?.body.en).toMatch(/a|b/);
    expect(selectHome({ ...nothing, daily_tips: [set[0]] }, now).tip).toBeNull();
  });

  it("hides reviews without permission and questions without an answer", () => {
    const testimonials = [{ author_name: "x", body: { en: "x" }, client_permission: false, sort: 1, is_live: true }];
    const faqs = [{ scope: "global" as const, question: { en: "x" }, answer: { en: " " }, sort: 1, is_live: true }];
    const home = selectHome({ ...nothing, testimonials, faqs }, now);
    expect(home.testimonials).toEqual([]);
    expect(home.faqs).toEqual([]);
  });
});

describe("sectionTones", () => {
  it.each([
    ["today", localContent],
    ["with every section", withSamples],
    ["without reviews", { ...withSamples, testimonials: [] }],
    ["without cities", { ...localContent, cities: [] }],
  ])("never puts the same colour next to itself: %s", (_, content) => {
    const home = selectHome(content, now);
    const tones = sectionTones(home);
    const row = [
      home.packages.length && tones.packages,
      home.tip && "indigo",
      home.cities.length && tones.cities,
      home.testimonials.length && tones.testimonials,
      home.faqs.length && tones.faqs,
      "wall",
    ].filter(Boolean);
    row.forEach((tone, i) => i && expect(tone).not.toBe(row[i - 1]));
  });
});

describe("formatPrice", () => {
  it("writes Indian rupees without paise", () => {
    expect(formatPrice({ price_paise: 500000, price_display: "fixed" })).toBe("₹5,000");
    expect(formatPrice({ price_paise: 12500000, price_display: "from" })).toBe("₹1,25,000");
    expect(formatPrice({ price_paise: null, price_display: "on_request" })).toBeNull();
  });
});
