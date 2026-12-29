import { getRequestConfig } from "next-intl/server";
import { getMessages, type Locale } from "@/messages";

// English is the only language until phase 2, which adds /bn and /hi addresses.
const locale: Locale = "en";

export default getRequestConfig(async () => ({
  locale,
  messages: getMessages(locale),
  timeZone: "Asia/Kolkata",
}));
