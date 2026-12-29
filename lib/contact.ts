import { createTranslator } from "next-intl";
import { getMessages, type Locale } from "@/messages";
import { settings } from "./settings";

type WaMessage =
  | { intent: "general" }
  | { intent: "service"; service: string; city: string }
  | { intent: "city"; city: string }
  | { intent: "visit"; city: string; dates: string }
  | { intent: "tip"; tip: string }
  | { intent: "package"; package: string }
  | { intent: "booking"; ref: string }
  | { intent: "reschedule"; ref: string }
  // Sent by the admin to a customer, so it needs the customer's number.
  | { intent: "review_request"; to: string; reviewLink: string };

export type WaLinkOptions = WaMessage & { locale: Locale };

/** Builds every WhatsApp link on the site. Returns null when there is no number. */
export function waLink(
  options: WaLinkOptions,
  siteNumber: string = settings.whatsappNumber,
): string | null {
  const { intent, locale, ...values } = options;
  const number = options.intent === "review_request" ? options.to : siteNumber;
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;

  const t = createTranslator({
    locale,
    messages: getMessages(locale),
    namespace: "whatsapp",
  });
  const message = t(intent, values as Record<string, string>);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Returns null when there is no phone number. */
export function telLink(phone: string = settings.phone): string | null {
  const number = phone.replace(/[^\d+]/g, "");
  return number ? `tel:${number}` : null;
}
