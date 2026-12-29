import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { localized } from "@/lib/content";
import type { CityVisit } from "@/lib/content/types";

/** Coming trips, one line each. Shows nothing when there is none. */
export function VisitStrip({ visits }: { visits: CityVisit[] }) {
  const t = useTranslations("visits");
  const locale = useLocale();
  if (!visits.length) return null;
  return (
    <section aria-label={t("title")} className="bg-marigold">
      <ul className="page-width py-2">
        {visits.map((visit) => (
          <li key={visit.id} className="flex flex-wrap items-center gap-x-6">
            <p className="py-1">{localized(visit.note, locale)}</p>
            <Link
              href={`/book?visit=${encodeURIComponent(visit.id)}`}
              className="type-label inline-flex min-h-tap items-center underline underline-offset-4 hover:no-underline"
            >
              {t("book")}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
