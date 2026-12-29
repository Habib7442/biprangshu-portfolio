import { useLocale, useTranslations } from "next-intl";
import { localized } from "@/lib/content";
import type { Package } from "@/lib/content/types";
import { formatPrice } from "@/lib/price";
import { ButtonLink } from "./button";

/** Packages as rows of a printed price list, not as cards. */
export function RateCard({ packages }: { packages: Package[] }) {
  const t = useTranslations("packages");
  const locale = useLocale();
  return (
    <ul className="rows mt-8 lg:mt-12">
      {packages.map((one) => {
        const price = formatPrice(one);
        const name = localized(one.name, locale);
        return (
          <li key={one.slug}>
            <div className="row grid gap-x-8 gap-y-3 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_300px] lg:items-center">
              <h3 className="type-subtitle">{name}</h3>
              <div>
                {one.description && <p>{localized(one.description, locale)}</p>}
                {one.inclusions && (
                  <ul className="dashes text-muted">
                    {localized(one.inclusions, locale).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="mt-1 flex items-center justify-between gap-4 lg:mt-0">
                <p className="type-subtitle type-price">
                  {price ? (one.price_display === "from" ? t("from", { price }) : price) : t("onRequest")}
                </p>
                <ButtonLink href={`/book?package=${one.slug}`} variant={one.bookable ? "book" : "outline"}>
                  {one.bookable ? t("book") : t("quote")}
                  <span className="sr-only">: {name}</span>
                </ButtonLink>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
