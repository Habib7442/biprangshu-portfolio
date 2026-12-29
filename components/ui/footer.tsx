import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { telLink, waLink } from "@/lib/contact";
import { footerLinks, policyLinks, serviceLinks } from "@/lib/navigation";
import { settings } from "@/lib/settings";

const linkClass = "inline-flex min-h-tap items-center underline-offset-4 hover:underline";

export function Footer() {
  const t = useTranslations();
  const locale = useLocale();

  const groups = [
    { title: t("footer.services"), links: serviceLinks },
    { title: t("footer.more"), links: footerLinks },
    { title: t("footer.policies"), links: policyLinks },
  ];

  const phoneHref = telLink();
  const whatsappHref = waLink({ intent: "general", locale });
  // Only details Biprangshu has confirmed are filled in, so the rest drop out.
  const contact = [
    { label: t("footer.phone"), text: settings.phone, href: phoneHref },
    { label: t("actions.whatsapp"), text: settings.whatsappNumber, href: whatsappHref },
    {
      label: t("footer.email"),
      text: settings.email,
      href: settings.email && `mailto:${settings.email}`,
    },
    { label: t("footer.address"), text: settings.officeAddress },
    { label: t("footer.hours"), text: settings.hours },
  ].filter((item) => item.text);

  const social = (["youtube", "instagram", "facebook", "googleBusiness"] as const).filter(
    (key) => settings.social[key],
  );

  return (
    <footer data-dark className="bg-neel text-paper">
      <div className="page-width section-space">
        <p className="type-subtitle">{t("site.name")}</p>
        <p className="mt-1">{t("site.tagline")}</p>

        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="type-label">{title}</h2>
              <ul className="mt-2">
                {links.map(({ key, href }) => (
                  <li key={key}>
                    <Link href={href} className={linkClass}>
                      {t(`nav.${key}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {contact.length + social.length > 0 && (
            <div>
              <h2 className="type-label">{t("footer.contact")}</h2>
              <dl className="mt-2">
                {contact.map(({ label, text, href }) => (
                  <div key={label} className="mb-2">
                    <dt className="type-small">{label}</dt>
                    <dd>
                      {href ? (
                        <a href={href} className={linkClass}>
                          {text}
                        </a>
                      ) : (
                        text
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <ul>
                {social.map((key) => (
                  <li key={key}>
                    <a href={settings.social[key]} className={linkClass}>
                      {t(`footer.${key}`)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="type-small mt-8 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-control pt-6">
          <p>{t("footer.copyright", { year: String(new Date().getFullYear()) })}</p>
          <p>{t("footer.credit")}</p>
        </div>
      </div>
    </footer>
  );
}
