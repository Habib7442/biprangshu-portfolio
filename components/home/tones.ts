import type { Tone } from "@/components/ui/section";
import type { HomeContent } from "@/lib/content";

type Sections = Pick<HomeContent, "packages" | "tip" | "cities" | "testimonials" | "faqs">;

/** White and pale blue take turns, whichever sections are hidden. After the indigo tip it starts at white again. */
export function sectionTones({ packages, tip, cities, testimonials, faqs }: Sections) {
  const alternate = (shown: boolean[]) => {
    let count = 0;
    return shown.map((on): Tone => (on && count++ % 2 === 1 ? "pale" : "paper"));
  };
  const has = [packages.length > 0 && !tip, cities.length > 0, testimonials.length > 0, faqs.length > 0];
  const [, cityTone, reviewTone, faqTone] = alternate(has);
  return { packages: "paper" as Tone, cities: cityTone, testimonials: reviewTone, faqs: faqTone };
}
