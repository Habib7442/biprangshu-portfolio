import Link from "next/link";
import { useTranslations } from "next-intl";
import { serviceLinks } from "@/lib/navigation";

/**
 * Shot 4. As a plain section it is a plan with five rooms. In the walk the same texts share
 * one panel and walk/index.ts shows one at a time; the marks lead to the stops.
 */
export function Lane() {
  const t = useTranslations("lane");
  const names = useTranslations("nav");
  return (
    <section className="lane" aria-labelledby="lane-title">
      <div data-lane-panel className="lane-panel">
        <h2 id="lane-title" data-lane-text className="lane-text type-title">
          {t("title")}
        </h2>
        <ul className="lane-rooms">
          {serviceLinks.map(({ key, href }) => (
            <li key={key} data-lane-text data-plot={key === "plot" || undefined} className="lane-text lane-room">
              <h3 className="type-subtitle">{names(key)}</h3>
              <p className="mt-2">{t(key)}</p>
              <Link href={href} className="lane-link type-label">
                {t("details")}
                <span className="sr-only">: {names(key)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div role="group" aria-label={t("marks")} className="lane-marks">
          {serviceLinks.map(({ key }) => (
            <button key={key} type="button" data-word={t(`short.${key}`)} className="lane-mark type-small">
              {t(`short.${key}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
