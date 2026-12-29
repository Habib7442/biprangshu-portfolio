import portrait from "./portrait.json";

/**
 * Contact details, all still to be confirmed by Biprangshu.
 * Leave a value empty until he confirms it: anything empty is hidden on the site.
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
  phone: "",
  whatsappNumber: "",
  email: "",
  officeAddress: "",
  hours: "",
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
