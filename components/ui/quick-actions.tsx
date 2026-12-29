import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { telLink, waLink } from "@/lib/contact";
import { BookIcon, CallIcon, ChatIcon, RoomsIcon } from "./icons";

const colours = {
  book: "border-floor bg-floor text-paper hover:border-floor-deep hover:bg-floor-deep",
  whatsapp: "border-shutter bg-shutter text-paper hover:border-shutter-deep hover:bg-shutter-deep",
  plain: "border-neel bg-paper text-neel hover:bg-wall-soft",
};

/** Book, WhatsApp, Call and Services in one row. One without a number is left out and the others fill the row. */
export function QuickActions() {
  const t = useTranslations("actions");
  const items = [
    { key: "book", href: "/book", colour: colours.book, icon: <BookIcon /> },
    { key: "whatsapp", href: waLink({ intent: "general", locale: useLocale() }), colour: colours.whatsapp, icon: <ChatIcon /> },
    { key: "call", href: telLink(), colour: colours.plain, icon: <CallIcon /> },
    { key: "services", href: "/vastu-consultation", colour: colours.plain, icon: <RoomsIcon /> },
  ] as const;
  return (
    <nav aria-label={t("quick")}>
      <ul className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">
        {items.map(
          ({ key, href, colour, icon }) =>
            href && (
              <li key={key}>
                <Link
                  href={href}
                  className={`type-small flex h-full min-h-button-main flex-col items-center justify-center gap-1 rounded-control border-strong py-2 text-center font-semibold transition-colors sm:flex-row sm:gap-2 ${colour}`}
                >
                  {icon}
                  {t(key)}
                </Link>
              </li>
            ),
        )}
      </ul>
    </nav>
  );
}
