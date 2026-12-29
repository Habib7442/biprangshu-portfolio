/** The public content, with the field names of docs/schema.sql, so the database can replace local.ts later. */
import type { Locale } from "@/messages";

/** A jsonb text column: {"en": "...", "bn": "...", "hi": "..."}. */
export type Localized<T = string> = { en: T } & Partial<Record<Locale, T>>;

export type Package = {
  slug: string;
  format: "quick_call" | "online_review" | "onsite_local" | "onsite_outstation" | "plot_new_build" | "commercial_quote";
  mode: "online" | "onsite";
  name: Localized;
  description?: Localized;
  inclusions?: Localized<string[]>;
  price_paise: number | null;
  price_display: "fixed" | "from" | "on_request";
  /** false means "request a quote". */
  bookable: boolean;
  sort: number;
  is_live: boolean;
};

export type City = {
  slug: string;
  name: Localized;
  is_office: boolean;
  /** On the home page: the type of visit. */
  travel_note: Localized;
  sort: number;
  is_live: boolean;
};

export type CityVisit = {
  id: string;
  /** The slug of the city, until the database gives cities an id. */
  city_id: string;
  /** Days in India, such as 2027-01-10. */
  start_date: string;
  end_date: string;
  note: Localized;
  is_live: boolean;
};

export type DailyTip = {
  /** null is the pool, used when no tip is set for the day. */
  tip_date: string | null;
  body: Localized;
  is_live: boolean;
};

export type Testimonial = {
  author_name: string;
  author_city?: string;
  body: Localized;
  client_permission: boolean;
  sort: number;
  is_live: boolean;
};

export type Faq = {
  scope: "global" | "service" | "package" | "city" | "booking";
  question: Localized;
  answer: Localized;
  sort: number;
  is_live: boolean;
};

export type Content = {
  packages: Package[];
  cities: City[];
  city_visits: CityVisit[];
  daily_tips: DailyTip[];
  testimonials: Testimonial[];
  faqs: Faq[];
};
