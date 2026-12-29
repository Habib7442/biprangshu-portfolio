import { Anek_Bangla } from "next/font/google";

// Import only from pages that show Bengali. Headings use Tiro Bangla from base.ts.
const anekBangla = Anek_Bangla({
  subsets: ["bengali"],
  variable: "--font-anek-bangla",
});

export const bengaliFonts = anekBangla.variable;
