import Link from "next/link";
import { useLocale } from "next-intl";
import { localized } from "@/lib/content";
import type { City } from "@/lib/content/types";

/** The page of a city (docs/PRD.md section 7). "Anywhere in India" has an address of its own. */
const cityHref = (slug: string) =>
  slug === "online-india" ? "/online-vastu-consultation-india" : `/vastu-consultant-in-${slug}`;

/** Large names in rows. The whole row is the link. */
export function CityList({ cities }: { cities: City[] }) {
  const locale = useLocale();
  return (
    <ul className="rows mt-8 lg:mt-12">
      {cities.map((city) => (
        <li key={city.slug}>
          <Link href={cityHref(city.slug)} className="row flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
            <span className="type-title">{localized(city.name, locale)}</span>
            <span className="text-muted">{localized(city.travel_note, locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
