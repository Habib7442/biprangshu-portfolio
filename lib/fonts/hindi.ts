import { Anek_Devanagari, Tiro_Devanagari_Hindi } from "next/font/google";

// Import only from pages that show Hindi.
const tiroHindi = Tiro_Devanagari_Hindi({
  weight: "400",
  subsets: ["devanagari"],
  variable: "--font-tiro-hindi",
});

const anekDevanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-anek-devanagari",
});

export const hindiFonts = `${tiroHindi.variable} ${anekDevanagari.variable}`;
