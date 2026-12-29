import portrait from "./portrait.json";

/**
 * Contact details, as published on the contact page of astrokraft.online (read Dec 29, 2026).
 * Biprangshu still has to confirm them for this site. Anything empty is hidden on the site.
 */
export type SiteSettings = {
  /** With country code, for example +91 and then 10 digits. */
  phone: string;
  /** With country code. Can differ from the phone number. */
  whatsappNumber: string;
  email: string;
  officeAddress: string;
  hours: string;
  social: {
    youtube: string;
    instagram: string;
    facebook: string;
    googleBusiness: string;
  };
  /** His real photo, made by "npm run portrait". null shows no picture anywhere. */
  portrait: { path: string; widths: number[]; width: number; height: number } | null;
  /** 3 to 4 lines in his own words, one paragraph each. Empty until he gives them. */
  story: string[];
  /** Turns the 3D walk on the home page on or off. Off shows the still page. */
  cinematicHome: boolean;
};

export const settings: SiteSettings = {
  phone: "+91 60017 30761",
  whatsappNumber: "+91 60017 30761",
  email: "vastubipra@gmail.com",
  officeAddress: "Rangirkhari, Silchar, Assam 788005",
  hours: "Monday to Saturday, 10 am to 8 pm",
  social: {
    youtube: "",
    instagram: "",
    facebook: "",
    googleBusiness: "",
  },
  portrait,
  story: [],
  cinematicHome: true,
};
