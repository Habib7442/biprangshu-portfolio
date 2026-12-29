// Addresses from section 7 of docs/PRD.md. Labels are in messages/, under "nav".
export const serviceLinks = [
  { key: "home", href: "/vastu-consultation/home" },
  { key: "officeShop", href: "/vastu-consultation/office-shop" },
  { key: "factory", href: "/vastu-consultation/factory" },
  { key: "plot", href: "/vastu-consultation/plot-new-construction" },
  { key: "online", href: "/vastu-consultation/online" },
] as const;

export const mainLinks = [
  { key: "packages", href: "/pricing" },
  { key: "areas", href: "/areas" },
  { key: "about", href: "/about" },
  { key: "contact", href: "/contact" },
] as const;

// Other city pages join this list when their content is ready.
export const footerLinks = [
  { key: "packages", href: "/pricing" },
  { key: "areas", href: "/areas" },
  { key: "silchar", href: "/vastu-consultant-in-silchar" },
  { key: "about", href: "/about" },
  { key: "faq", href: "/faq" },
  { key: "contact", href: "/contact" },
] as const;

export const policyLinks = [
  { key: "privacy", href: "/privacy" },
  { key: "terms", href: "/terms" },
  { key: "refund", href: "/refund-and-reschedule" },
  { key: "disclaimer", href: "/disclaimer" },
] as const;
