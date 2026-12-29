import { Anek_Latin, Tiro_Bangla } from "next/font/google";

// next/font downloads these at build time and serves them from this site.
// Only the Latin files are preloaded. Tiro Bangla's Bengali file is fetched
// by the browser only if a page contains Bengali letters.
const tiroBangla = Tiro_Bangla({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-tiro-bangla",
});

const anekLatin = Anek_Latin({
  subsets: ["latin"],
  variable: "--font-anek-latin",
});

export const baseFonts = `${tiroBangla.variable} ${anekLatin.variable}`;
