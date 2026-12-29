import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { waLink } from "@/lib/contact";
import { ButtonLink } from "./button";
import { Footer } from "./footer";
import { Header } from "./header";
import { PhoneBar } from "./phone-bar";

/** Header, page, footer and phone bar, shared by public pages and "page not found". */
export function SiteShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const whatsappHref = waLink({ intent: "general", locale: useLocale() });

  return (
    <>
      <a
        href="#main"
        className="type-label sr-only z-30 bg-paper focus:not-sr-only focus:absolute focus:m-2 focus:p-3"
      >
        {t("actions.skip")}
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="grow outline-none">
        {children}
      </main>
      <Footer />
      <PhoneBar label={t("nav.quickActions")}>
        <ButtonLink href="/book" variant="book">
          {t("actions.book")}
        </ButtonLink>
        {whatsappHref && (
          <ButtonLink href={whatsappHref} variant="whatsapp">
            {t("actions.whatsapp")}
          </ButtonLink>
        )}
      </PhoneBar>
    </>
  );
}
