import type { Package } from "./content/types";

const inRupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹5,000 or ₹1,25,000. null when the price is only given on request. */
export function formatPrice({ price_paise, price_display }: Pick<Package, "price_paise" | "price_display">) {
  return price_display === "on_request" || price_paise === null ? null : inRupees.format(price_paise / 100);
}
