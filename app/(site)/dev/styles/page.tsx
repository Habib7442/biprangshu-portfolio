import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { bengaliFonts } from "@/lib/fonts/bengali";
import { hindiFonts } from "@/lib/fonts/hindi";

export const metadata: Metadata = {
  title: "Styles (development only)",
  robots: { index: false },
};

// Class names are written out in full so Tailwind can find them.
const colours = [
  ["neel", "bg-neel"],
  ["neel-deep", "bg-neel-deep"],
  ["wall", "bg-wall"],
  ["wall-soft", "bg-wall-soft"],
  ["paper", "bg-paper"],
  ["floor", "bg-floor"],
  ["floor-deep", "bg-floor-deep"],
  ["shutter", "bg-shutter"],
  ["shutter-deep", "bg-shutter-deep"],
  ["marigold", "bg-marigold"],
  ["muted", "bg-muted"],
  ["line", "bg-line"],
  ["control", "bg-control"],
] as const;

const styles = [
  ["Display", "type-display"],
  ["Title", "type-title"],
  ["Subtitle", "type-subtitle"],
  ["Lead", "type-lead"],
  ["Body", "type-body max-w-text"],
  ["Label", "type-label"],
  ["Small", "type-small"],
] as const;

const samples = [
  {
    name: "English",
    lang: "en",
    fonts: "",
    text: "Which way does your main door face?",
  },
  {
    name: "Bengali",
    lang: "bn",
    fonts: bengaliFonts,
    text: "আপনার বাড়ির প্রধান দরজা কোন দিকে মুখ করে আছে?",
  },
  {
    name: "Hindi",
    lang: "hi",
    fonts: hindiFonts,
    text: "आपके घर का मुख्य दरवाज़ा किस दिशा में है?",
  },
] as const;

const spaces = [
  ["4", "w-1"],
  ["8", "w-2"],
  ["12", "w-3"],
  ["16", "w-4"],
  ["24", "w-6"],
  ["32", "w-8"],
  ["48", "w-12"],
  ["64", "w-16"],
  ["96", "w-24"],
] as const;

export default function StylesPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="page-width section-space flex flex-col gap-16">
      <h1 className="type-title">Styles</h1>

      <section>
        <h2 className="type-subtitle">Colours</h2>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {colours.map(([name, className]) => (
            <li key={name}>
              <div className={`h-24 border-divider border-line ${className}`} />
              <p className="type-small mt-1">{name}</p>
            </li>
          ))}
        </ul>
      </section>

      {samples.map(({ name, lang, fonts, text }) => (
        <section key={lang}>
          <h2 className="type-subtitle">{name}</h2>
          <dl className="mt-6 flex flex-col gap-6">
            {styles.map(([style, className]) => (
              <div key={style}>
                <dt className="type-small text-muted">{style}</dt>
                <dd lang={lang} className={fonts}>
                  <p className={className}>{text}</p>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <section>
        <h2 className="type-subtitle">Weights and price numbers</h2>
        <p className="mt-6">Regular 400</p>
        <p className="font-medium">Medium 500</p>
        <p className="font-semibold">Semibold 600</p>
        <p className="type-subtitle type-price mt-4">₹1,11,111</p>
        <p className="type-subtitle type-price">₹8,88,888</p>
        <p className="type-small text-muted">Number format only, not real prices</p>
      </section>

      <section>
        <h2 className="type-subtitle">Buttons</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="book" size="main">
            Book (main)
          </Button>
          <Button variant="book">Book</Button>
          <Button variant="whatsapp">WhatsApp</Button>
          <Button>Outline</Button>
          <Button variant="book" disabled>
            Disabled
          </Button>
          <Button variant="book" loadingLabel="Booking…">
            Book
          </Button>
        </div>
        <div data-dark className="mt-6 flex flex-wrap gap-3 bg-neel p-6">
          <Button variant="outlineOnDark">White outline</Button>
          <Button variant="fillOnDark">White fill</Button>
        </div>
      </section>

      <section>
        <h2 className="type-subtitle">Spacing</h2>
        <ul className="mt-6 flex flex-col gap-2">
          {spaces.map(([size, className]) => (
            <li key={size} className="flex items-center gap-4">
              <span className={`h-4 bg-neel ${className}`} />
              <span className="type-small">{size}px</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="type-subtitle">Corners and lines</h2>
        <div className="mt-6 flex flex-wrap gap-4">
          <div className="type-small flex size-24 items-center justify-center border-wall-line border-neel text-center">
            6px wall
          </div>
          <div className="type-small flex size-24 items-center justify-center border-strong border-neel text-center">
            2px, square
          </div>
          <div className="type-small flex size-24 items-center justify-center rounded-control border-strong border-neel text-center">
            4px corner
          </div>
          <div className="type-small flex size-24 items-center justify-center rounded-round border-strong border-neel text-center">
            Round
          </div>
          <div className="type-small flex size-24 items-center justify-center border-divider border-line text-center">
            1px divider
          </div>
        </div>
      </section>
    </div>
  );
}
