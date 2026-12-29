import { useLocale, useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { waLink } from "@/lib/contact";

// Temporary home page. Step 4 of docs/BUILD-PLAN.md replaces it.
export default function HomePage() {
  const t = useTranslations();
  const whatsappHref = waLink({ intent: "general", locale: useLocale() });

  return (
    <section className="flex h-full items-center bg-wall">
      <div className="page-width section-space">
        <h1 className="type-display">{t("home.title")}</h1>
        <p className="type-lead mt-4">{t("site.name")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/book" variant="book" size="main">
            {t("actions.book")}
          </ButtonLink>
          {whatsappHref && (
            <ButtonLink href={whatsappHref} variant="whatsapp" size="main">
              {t("actions.whatsapp")}
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  );
}
