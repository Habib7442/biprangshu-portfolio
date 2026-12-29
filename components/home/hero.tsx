import { useLocale, useMessages, useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { CompassDisc, FloorPlan } from "@/components/ui/floor-plan";
import { waLink } from "@/lib/contact";
import { settings } from "@/lib/settings";
import { BookButton } from "./book-button";
import { HomeCompass } from "./home-compass";
import { Lane } from "./lane";
import { Meet } from "./meet";
import { WalkLoader } from "./walk-loader";

/**
 * The still hero. It is complete on its own. The 3D walk is added on top by
 * WalkLoader, which finds the parts it moves by their data-walk names.
 */
export function Hero() {
  const t = useTranslations();
  const messages = useMessages();
  const whatsappHref = waLink({ intent: "general", locale: useLocale() });

  return (
    <>
      {/* Only seen when reached with the keyboard. */}
      <a href="#packages" className="type-label sr-only z-30 bg-paper focus:not-sr-only focus:absolute focus:m-2 focus:p-3">
        {t("actions.skipWalk")}
      </a>
      {/* data-blue-header makes the header the same colour (see globals.css). */}
      <section data-blue-header data-walk-section className="hero relative">
        <div data-walk-stage className="hero-stage isolate">
          <canvas
            data-walk-canvas
            aria-hidden="true"
            className="walk-canvas pointer-events-none absolute inset-0 z-10 size-full"
          />
          <div data-walk-content className="hero-content page-width gap-x-8 pb-6 pt-6 lg:py-3">
            <div className="contents lg:block">
              <h1 data-walk-title className="hero-title type-display">
                {t("home.title")}
              </h1>
              <p data-walk-fade="early" className="type-lead mt-3 max-w-text lg:mt-6">
                {t.rich("home.line", { nb: (words) => <span className="whitespace-nowrap">{words}</span> })}
              </p>
              <div
                data-walk-fade="early"
                className="relative z-20 mb-8 mt-6 flex flex-wrap gap-3 lg:mb-0 lg:mt-8"
              >
                <BookButton>{t("home.book")}</BookButton>
                {whatsappHref && (
                  <ButtonLink href={whatsappHref} variant="whatsapp" size="main">
                    {t("actions.whatsapp")}
                  </ButtonLink>
                )}
              </div>
            </div>
            <HomeCompass
              question={t("home.question")}
              text={messages.directions}
              disc={<CompassDisc />}
              plan={<FloorPlan />}
            />
          </div>
        </div>
        <div className="walk-places">
          <div className="walk-panel">
            <p>{t("home.places")}</p>
          </div>
        </div>
        <Meet />
        <Lane />
      </section>
      <WalkLoader walk={settings.cinematicHome} />
    </>
  );
}
