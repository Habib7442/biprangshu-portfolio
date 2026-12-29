import Link from "next/link";
import { useTranslations } from "next-intl";
import { mainLinks, serviceLinks } from "@/lib/navigation";
import { ButtonLink } from "./button";
import { Disclosure } from "./disclosure";
import { ChevronIcon, CloseIcon, MenuIcon } from "./icons";

const itemClass =
  "type-label flex min-h-tap items-center px-3 py-2 transition-colors hover:bg-wall-soft active:bg-wall";

export function Header() {
  const t = useTranslations();

  const services = (
    <ul>
      <li>
        <Link href="/vastu-consultation" className={itemClass}>
          {t("nav.allServices")}
        </Link>
      </li>
      {serviceLinks.map(({ key, href }) => (
        <li key={key}>
          <Link href={href} className={itemClass}>
            {t(`nav.${key}`)}
          </Link>
        </li>
      ))}
    </ul>
  );

  const pages = mainLinks.map(({ key, href }) => (
    <li key={key}>
      <Link href={href} className={itemClass}>
        {t(`nav.${key}`)}
      </Link>
    </li>
  ));

  return (
    <header className="site-header border-b">
      <div className="page-width flex items-center gap-2 py-3 lg:gap-6">
        <Link href="/" className="mr-auto min-w-0">
          <span className="block font-heading text-lead-phone leading-subtitle lg:text-lead">
            {t("site.name")}
          </span>
          <span className="site-tagline type-small block">{t("site.tagline")}</span>
        </Link>

        <nav aria-label={t("nav.main")} className="hidden lg:block">
          <ul className="flex items-center">
            <li>
              <Disclosure
                className="relative"
                summaryClassName={itemClass}
                summary={
                  <>
                    {t("nav.services")}
                    <ChevronIcon className="group-open:rotate-180" />
                  </>
                }
              >
                <div className="absolute left-0 top-full z-20 w-max border-strong border-neel bg-paper py-2">
                  {services}
                </div>
              </Disclosure>
            </li>
            {pages}
          </ul>
        </nav>

        <span className="header-book">
          <ButtonLink href="/book" variant="book">
            {t("actions.book")}
          </ButtonLink>
        </span>

        <Disclosure
          className="lg:hidden"
          summaryClassName="flex size-tap items-center justify-center"
          summary={
            <>
              <span className="sr-only">{t("nav.menu")}</span>
              <MenuIcon className="group-open:hidden" />
              <CloseIcon className="hidden group-open:block" />
            </>
          }
        >
          <nav
            aria-label={t("nav.main")}
            className="absolute inset-x-0 top-full z-20 border-y border-line bg-paper py-4"
          >
            <div className="page-width">
              <p className="type-small px-3 text-muted">{t("nav.services")}</p>
              {services}
              <ul className="mt-3 border-t border-line pt-3">{pages}</ul>
            </div>
          </nav>
        </Disclosure>
      </div>
    </header>
  );
}
