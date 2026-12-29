/**
 * The content of the public pages until the database is ready. Only real facts belong here.
 * An empty list hides its section. Prices, what is included and the answers come from
 * Biprangshu's listing on astrokraft.online (read Dec 29, 2026); he still has to confirm them.
 */
import type { Content } from "./types";

const rupees = (amount: number) => amount * 100;

export const localContent: Content = {
  packages: [
    {
      slug: "home-online",
      format: "online_review",
      mode: "online",
      name: { en: "Home and flat, online" },
      inclusions: {
        en: [
          "Directions and layout of your home",
          "Entrance, kitchen, bedrooms, toilets and puja room",
          "Corrections, many without breaking walls",
        ],
      },
      price_paise: rupees(3000),
      price_display: "fixed",
      bookable: true,
      sort: 1,
      is_live: true,
    },
    {
      slug: "floor-plan-check",
      format: "plot_new_build",
      mode: "online",
      name: { en: "Floor plan check, online" },
      description: { en: "Before you buy a flat or start building" },
      inclusions: { en: ["Main entrance, kitchen, bedrooms and toilets", "Suggested changes to the plan"] },
      price_paise: rupees(3000),
      price_display: "fixed",
      bookable: true,
      sort: 2,
      is_live: true,
    },
    {
      slug: "office-shop-online",
      format: "online_review",
      mode: "online",
      name: { en: "Office and shop, online" },
      inclusions: {
        en: [
          "Your shop, office or workspace",
          "Entrance, cash counter, seating and storage",
          "Practical guidance for small and new businesses",
        ],
      },
      price_paise: rupees(25000),
      price_display: "fixed",
      bookable: true,
      sort: 3,
      is_live: true,
    },
    {
      slug: "factory",
      format: "commercial_quote",
      mode: "onsite",
      name: { en: "Factory and warehouse" },
      description: { en: "Quoted by size after a short form" },
      price_paise: null,
      price_display: "on_request",
      bookable: false,
      sort: 4,
      is_live: true,
    },
    {
      slug: "site-visit",
      format: "onsite_outstation",
      mode: "onsite",
      name: { en: "Site visit in the North-East" },
      description: { en: "For homes, shops, factories and plots" },
      price_paise: null,
      price_display: "on_request",
      bookable: false,
      sort: 5,
      is_live: true,
    },
  ],
  cities: [
    ["silchar", "Silchar", "Office and site visits"],
    ["karimganj", "Karimganj", "Site visits"],
    ["hailakandi", "Hailakandi", "Site visits"],
    ["guwahati", "Guwahati", "Site visits"],
    ["shillong", "Shillong", "Site visits"],
    ["agartala", "Agartala", "Site visits"],
    ["online-india", "Anywhere in India, online", "Video call"],
  ].map(([slug, name, note], i) => ({
    slug,
    name: { en: name },
    is_office: slug === "silchar",
    travel_note: { en: note },
    sort: i + 1,
    is_live: true,
  })),
  city_visits: [],
  daily_tips: [],
  testimonials: [],
  faqs: [
    {
      scope: "global",
      question: { en: "Will I have to break walls?" },
      answer: {
        en: "Not usually. Practical corrections come first, such as changes in placement and traditional remedies, before any structural change is suggested.",
      },
      sort: 1,
      is_live: true,
    },
    {
      scope: "global",
      question: { en: "What do I need to send?" },
      answer: {
        en: "Your floor plan or layout, with north marked if possible, and a few photos. You will be told exactly what to share.",
      },
      sort: 2,
      is_live: true,
    },
    {
      scope: "global",
      question: { en: "Is the consultation online?" },
      answer: {
        en: "Yes, so you can book from anywhere in India. Site visits in the North-East are on request.",
      },
      sort: 3,
      is_live: true,
    },
  ],
};
