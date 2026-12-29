import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";
import { SiteShell } from "@/components/ui/site-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("metaTitle") };
}

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <SiteShell>
      <div className="page-width section-space">
        <h1 className="type-title">{t("title")}</h1>
        <p className="mt-4 max-w-text">{t("text")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">{t("home")}</ButtonLink>
          <ButtonLink href="/book" variant="book">
            {t("book")}
          </ButtonLink>
        </div>
      </div>
    </SiteShell>
  );
}
