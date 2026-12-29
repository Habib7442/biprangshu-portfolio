/**
 * Made-up rows, only for judging the design with "npm run dev". They fill a list that is still
 * empty and say "Sample" in their own text. index.ts never loads this file in a production build,
 * and tests/e2e/facts.spec.ts looks for the mark below in the finished build.
 */
import type { Content } from "./types";

export const sampleMark = "sample-content-never-in-production";

const day = (from: Date, days: number) => new Date(from.getTime() + days * 864e5).toISOString().slice(0, 10);

export function samples(now: Date): Pick<Content, "city_visits" | "daily_tips" | "testimonials"> {
  return {
    city_visits: [
      {
        id: sampleMark,
        city_id: "guwahati",
        start_date: day(now, 10),
        end_date: day(now, 12),
        note: { en: "Sample: visiting Guwahati, Jan 10 to 12" },
        is_live: true,
      },
    ],
    daily_tips: [
      {
        tip_date: null,
        body: { en: "Sample tip. Biprangshu's own words for the day will stand here, in one or two short sentences." },
        is_live: true,
      },
    ],
    testimonials: ["Silchar", "Guwahati"].map((city, i) => ({
      author_name: `Sample client ${i + 1}`,
      author_city: city,
      body: { en: "Sample review. A real client's words will stand here, once they have agreed to it in writing." },
      client_permission: true,
      sort: i,
      is_live: true,
    })),
  };
}
