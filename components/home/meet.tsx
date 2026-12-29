import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { ShutteredWindow } from "@/components/ui/shuttered-window";
import { settings } from "@/lib/settings";

/** Shot 3 as a plain section. In the walk the 3D window takes the place of the flat one. */
export function Meet() {
  const t = useTranslations("meet");
  return (
    <section className="meet" aria-labelledby="meet-title">
      <div className="meet-inner">
        <ShutteredWindow alt={t("portraitAlt")} />
        <div data-meet-text className="meet-text">
          <h2 id="meet-title" className="type-title">
            {t("title")}
          </h2>
          <p className="mt-3 max-w-text">
            {t.rich("line", { nb: (words) => <span className="whitespace-nowrap">{words}</span> })}
          </p>
          {settings.story.map((lines) => (
            <p key={lines} className="mt-3 max-w-text">
              {lines}
            </p>
          ))}
          <p className="mt-4 lg:mt-6">
            <ButtonLink href="/about">{t("about")}</ButtonLink>
          </p>
        </div>
      </div>
    </section>
  );
}
