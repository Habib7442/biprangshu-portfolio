import type { Locale } from "@/messages";
import { localContent } from "./local";
import type { Content, Localized } from "./types";

/** Text in a language, or in English while there is no translation. */
export function localized<T>(value: Localized<T>, locale: Locale): T {
  return value[locale] ?? value.en;
}

const live = <T extends { is_live: boolean }>(rows: T[]) => rows.filter((row) => row.is_live);
const inOrder = <T extends { is_live: boolean; sort: number }>(rows: T[]) =>
  live(rows).sort((a, b) => a.sort - b.sort);

/** The date in India, such as 2027-01-10. */
export const dayInIndia = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

/** What a visitor may see on the home page at this moment. */
export function selectHome(content: Content, now: Date) {
  const today = dayInIndia(now);
  const tips = live(content.daily_tips);
  const pool = tips.filter((tip) => tip.tip_date === null);
  const dayNumber = Math.floor(Date.parse(today) / 864e5);
  return {
    packages: inOrder(content.packages),
    cities: inOrder(content.cities),
    visits: live(content.city_visits)
      .filter((visit) => visit.end_date >= today)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .slice(0, 2),
    tip: tips.find((tip) => tip.tip_date === today) ?? pool[dayNumber % pool.length] ?? null,
    testimonials: inOrder(content.testimonials).filter((review) => review.client_permission).slice(0, 6),
    faqs: inOrder(content.faqs).filter((faq) => faq.scope === "global" && faq.answer.en.trim()),
  };
}

export type HomeContent = ReturnType<typeof selectHome>;

export async function getHomeContent(now = new Date()): Promise<HomeContent> {
  let content = localContent;
  // Written out in full, so that the build drops the import and the samples with it.
  if (process.env.NODE_ENV === "development") {
    const { samples } = await import("./samples");
    const empty = Object.entries(samples(now)).filter(([list]) => !localContent[list as keyof Content].length);
    content = { ...localContent, ...Object.fromEntries(empty) };
  }
  return selectHome(content, now);
}
