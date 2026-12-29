# Design

The visual rules for the whole site. The live version, with a sample home page and working components, is the "Biprangshu vastu design system" artifact: https://claude.ai/artifact/W4c189h1268cNn9mWhdFgA (private to Habib; this file has everything needed to build).

## 1. The idea

**The floor plan is the brand.** On the home page the plan stands up into a house (`EXPERIENCE.md`). Elsewhere the same drawing style carries on: services are rooms, the process is a dimension line, corners are square like walls.

- Spend the boldness on the home page. Every other page is quiet, quick and easy to read.
- No gods, lotuses, mandalas, crystals or glowing houses.
- No cream, brass, gold, gradients, soft shadows, or rows of identical rounded cards.

## 2. Colour

One light theme. Colours come from old Bengali houses: indigo-washed walls, red-oxide floors, green slatted shutters.

| Token | Hex | Job |
|---|---|---|
| `neel` | `#17307a` | Text, plan walls, dark sections, footer |
| `neel-deep` | `#0e1f55` | Pressed state of neel; the dusk scene |
| `wall` | `#bfddf2` | Hero and closing section |
| `wall-soft` | `#e9f4fb` | Quiet sections, hover |
| `paper` | `#ffffff` | Page, and text on neel, floor, shutter |
| `floor` | `#bd2f1d` | Book buttons only, and floors in drawings |
| `floor-deep` | `#96220f` | Pressed state; error text and borders; booking text links |
| `shutter` | `#12684f` | WhatsApp, confirmed and success; shutters in drawings |
| `shutter-deep` | `#0c4d3a` | Pressed state of shutter |
| `marigold` | `#ffbf3c` | The chosen direction, date or time; visit strip; the front door; lit windows at dusk |
| `muted` | `#475483` | Secondary text |
| `line` | `#c5d5e6` | Thin dividers |
| `control` | `#6c7aa6` | Input and control borders |
| `model-ground` | `#9cc3e0` | 3D walk only: the ground, and the hero behind it, once the house stands |
| `model-wood` | `#b9824f` | 3D walk only: tables, chairs, bed frame, shelf, sofa legs |
| `model-leaf` | `#55923f` | 3D walk only: plants |

Checked contrast: muted on wall 5.2, white on floor 5.9, floor-deep on wall 5.9, white on shutter 6.7, neel on marigold 7.3. Never put white text on marigold.

Red means "book". Errors use `floor-deep` with words, never colour alone.

## 3. Type

| Role | Family | Notes |
|---|---|---|
| Headings, prices, names | Tiro Bangla; Tiro Devanagari Hindi for Hindi | One weight, 400. Never fake a bold |
| Text, buttons, forms | Anek Latin, Anek Bangla, Anek Devanagari | Weights 400, 500, 600 |

All are on Google Fonts. Self-host with `next/font` and load only the script a page needs.

| Style | Desktop | Phone | Line height |
|---|---|---|---|
| Display (home H1) | 72px, on two lines; smaller on narrow desktops so it keeps two | 44px | 1.04 |
| Title (H1, H2) | 46px | 34px | 1.1 |
| Subtitle (H3) | 28px | 26px | 1.2 |
| Lead | 21px | 19px | 1.45 |
| Body | 18px | 18px | 1.55 |
| Label | 17px, weight 600 | 17px | 1.3 |
| Small | 15px | 15px | 1.45 |

- Bengali and Hindi: headings at 1.35 line height, body at 1.75.
- Sentence case. The page H1s fixed for search ("Vastu Consultant in Silchar") keep their capitals.
- Nothing smaller than 15px. Body lines no longer than 65 characters.
- Prices use lining, equal-width numbers.

## 4. Space, shape, lines

- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96px.
- Sections: 96px above and below on desktop, 48px on phones. Side margin: 5% of the width, at least 16px. Content up to 1240px wide.
- Corners: 0 for rooms, sections and images; 4px for buttons, inputs and slots; round only for the compass and step numbers.
- Lines: 6px walls, 2px strong rules and outline buttons, 1px dividers.
- No shadows in the interface. The 3D walk has real light and shadow; the page doesn't imitate it.

Widths: phone under 640px, tablet 640 to 1023px, desktop 1024px and up. Design at 360px first.

## 5. Components

| Component | Rules |
|---|---|
| **Button** | Red books. Green opens WhatsApp. Outline is everything else. White outline or white fill on dark. 48px high, 56px for the main one. One red button per area, except the rate card. Loading: label changes ("Booking…") and the button is disabled |
| **Door compass** | A white disc with a `wall-soft` circle and small ticks. North at the top, the coloured plan turns, 8 plain letters with tap areas of at least 44px, a marigold circle behind the chosen one. Starts facing east. Text below reads "Main door faces east, Purba". Never says a direction is good or bad. In the booking form it has "I don't know" beside it |
| **Quick action bar** | Book, WhatsApp, Call, Services. One row at 360px. One without a number is hidden and the others fill the row |
| **Sticky phone bar** | Book and WhatsApp, white, 1px top line. Leaves room for the phone's home bar. Hidden on `/book` and `/admin`. On a page with its own main Book button it appears only once that button has gone, and the header's Book button is hidden on phones, so only one shows at a time |
| **Visit strip** | Marigold band, one line per trip, two at most |
| **Service rooms** | Five services as rooms of one plan with 6px walls and door gaps. The plot sits outside with a dashed green boundary. The whole room is the link. Used on `/vastu-consultation`, and on home for the still level |
| **Rate card** | Rows, not cards: name, what's included, price, button. Prices as ₹5,000 or ₹1,25,000 |
| **Steps** | A dimension line with numbered points. Only for real sequences |
| **Shuttered window** | Green shutters framing his portrait on `wall` blue, inside a 6px neel border. Shows nothing without a real photo. Used once per page at most |
| **City list** | Large names in rows, visit type on the right |
| **Questions** | Rows that open, plus and minus sign. They work without JavaScript |
| **Rows** | A 2px line on top, 1px lines between. Under the pointer a row turns `wall-soft`, or `wall` on a pale section |
| **Section colours (home)** | Packages white, tip indigo, then white and pale blue take turns, closing on `wall`. The turns follow what is shown (`components/home/tones.ts`), so neighbours never match when a section is hidden |
| **Slot picker** | Days in a row, times below. Chosen is marigold. Full days are struck through, not hidden. "Times shown in India time (IST)" |
| **Field** | Label above, always visible. 50px high, 18px text. Error below, says how to fix it |
| **File upload** | Drop area with a dashed neel line, list of files with size, progress and remove |
| **Progress (booking)** | "Step 3 of 6: About the space" with a thin neel line |
| **Dialog** | White, square, 6px neel border. Only for cancel and reschedule |

### States every component needs
Default, hover, pressed, keyboard focus (3px neel outline, 3px gap; marigold on dark), disabled, loading, empty, error.

- **Loading:** flat `wall-soft` blocks in the final shape. No spinners for whole pages, no shimmer.
- **Empty:** public pages hide the section. In booking: "No free times this week. Next free day is Tue 12 Jan." with a button to it.
- **Error:** what happened and what to do. "We couldn't save your booking. Your details are still here. Try again."
- **Page not found:** a plan with one empty room. "This room isn't in the plan." Links to home and booking.

## 6. Drawings, icons, photos

- Drawings are seen from above: 2.5px neel outline, flat fills, one marigold detail at most.
- Icons: 22px, outline, 2px line, square joins. Lucide is fine where it matches.
- Photos are real and in daylight: Biprangshu at work, compass readings, his office. No filters, no stock photos.
- Service and city pages use still pictures taken from the 3D walk, so they belong to the same world without loading 3D.

## 7. Motion

- The walk is the only large movement on the site.
- The compass turns in 700ms. Panels and rows open in 200ms. Buttons change colour in 120ms.
- No fade-up on every section, no parallax, no moving backgrounds, no custom cursor.
- With Reduce Motion on, changes are instant.

## 8. Admin

Same fonts and colours, calmer: white page, `wall-soft` side panel, body 16px, 4px corners. Red is used for destructive actions here, always with a word and a confirmation. Tables become stacked rows on phones. Biprangshu uses it one-handed, so the main action sits at the bottom of the screen.

## 9. Words

Plain, specific, kind. Say what he does, not what will magically happen.

| Write | Don't write |
|---|---|
| Send a plan from anywhere, talk on a video call. | Unlock prosperity and positive energy. |
| Confirm booking | Submit |
| That time was just booked. Please pick another. | Error 409: slot conflict |

Never promise results. Never write "best" or "No. 1". Never add a credential, price or review he hasn't confirmed.

## 10. Accessibility

WCAG 2.1 AA. Everything works with a keyboard. Real headings in order. Touch targets 44px or more. The compass, slot picker and upload announce changes to screen readers. Text can be enlarged to 200% without breaking.
