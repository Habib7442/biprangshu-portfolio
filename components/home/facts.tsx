import { useLocale, useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { CityList } from "@/components/ui/city-list";
import { Questions } from "@/components/ui/questions";
import { QuickActions } from "@/components/ui/quick-actions";
import { RateCard } from "@/components/ui/rate-card";
import { Section } from "@/components/ui/section";
import { VisitStrip } from "@/components/ui/visit-strip";
import { waLink } from "@/lib/contact";
import { localized, type HomeContent } from "@/lib/content";
import { sectionTones } from "./tones";

/** The home page below the walk (docs/PRD.md section 9.1, part B). A section without content is left out. */
export function Facts({ content }: { content: HomeContent }) {
  const t = useTranslations();
  const locale = useLocale();
  const { packages, visits, tip, cities, testimonials, faqs } = content;
  const tipText = tip && localized(tip.body, locale);
  const askHref = tipText && waLink({ intent: "tip", tip: tipText, locale });
  const whatsappHref = waLink({ intent: "general", locale });

  const tones = sectionTones(content);

  return (
    <>
      <div className="quick-actions relative">
        <div className="page-width py-6 lg:py-8">
          <QuickActions />
        </div>
      </div>
      <div className="facts">
        <VisitStrip visits={visits} />

        {packages.length > 0 && (
          <Section id="packages" tone={tones.packages} title={t("packages.title")}>
            <p className="type-lead mt-3 max-w-text">{t("packages.line")}</p>
            <RateCard packages={packages} />
          </Section>
        )}

        {tipText && (
          <section data-dark aria-labelledby="tip-title" className="bg-neel text-paper">
            <div className="page-width section-space">
              <h2 id="tip-title" className="type-label">
                {t("tip.title")}
              </h2>
              <p className="type-title mt-4 max-w-tip text-pretty">{tipText}</p>
              {askHref && (
                <div className="mt-8">
                  <ButtonLink href={askHref} variant="fillOnDark" size="main">
                    {t("tip.ask")}
                  </ButtonLink>
                </div>
              )}
            </div>
          </section>
        )}

        {cities.length > 0 && (
          <Section id="cities" tone={tones.cities} title={t("cities.title")}>
            <CityList cities={cities} />
          </Section>
        )}

        {testimonials.length > 0 && (
          <Section id="reviews" tone={tones.testimonials} title={t("reviews.title")}>
            <ul className="rows mt-8 lg:mt-12">
              {testimonials.map((review) => (
                <li key={review.author_name} className="py-6">
                  <figure className="grid gap-x-8 gap-y-3 lg:grid-cols-12">
                    <blockquote className="type-subtitle lg:col-span-8">{localized(review.body, locale)}</blockquote>
                    <figcaption className="text-muted lg:col-span-4 lg:text-right">
                      {[review.author_name, review.author_city].filter(Boolean).join(", ")}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {faqs.length > 0 && (
          <Section id="questions" tone={tones.faqs} title={t("questions.title")}>
            <Questions faqs={faqs} />
          </Section>
        )}

        {/* The evening scene (docs/EXPERIENCE.md, shot 6) will replace the plain blue. */}
        <Section id="closing" tone="wall" title={t("closing.title")}>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/book" variant="book" size="main">
              {t("home.book")}
            </ButtonLink>
            {whatsappHref && (
              <ButtonLink href={whatsappHref} variant="whatsapp" size="main">
                {t("actions.whatsapp")}
              </ButtonLink>
            )}
          </div>
        </Section>
      </div>
    </>
  );
}
