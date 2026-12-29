import type { Locale, Messages } from "@/messages";

// Makes a misspelled text key a type error.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
