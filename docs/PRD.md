# PRD: Biprangshu Bhattacharjee vastu and consultation website

| | |
|---|---|
| Client | Biprangshu Bhattacharjee (Locallify client) |
| Builder | Habib, Locallify |
| Version | 1.1, Dec 26, 2026 |
| Status | Draft for Habib's review |
| Based on | "Biprangshu Bhattacharjee vastu site: competitor review and build ideas" (Claude Doc, Dec 25, 2026), including the Live Vaastu section |
| Companion files | `schema.sql` (tested on Postgres 16), `DESIGN.md`, `EXPERIENCE.md`, `API.md`, `BUILD-PLAN.md` |

**Placeholder rule.** Anything written as `{{TBD: ...}}` is a fact only Biprangshu can give (prices, credentials, numbers, photos, testimonials, address). Do not ship a page with a `{{TBD}}` visible, and do not replace one with a guess. The full list is in section 20.

**What changed in 1.1**
- The home page is now a cinematic 3D walk through a house, driven by scroll (9.1, F-20, `EXPERIENCE.md`).
- Razorpay moves to phase 2. Until then a booking confirms at once and Biprangshu collects payment himself (section 11).
- The confirmation page is now the private booking link, because booking refs can be guessed.
- Editors no longer see customer data.
- Colours, fonts and components are settled in `DESIGN.md`. Route details are in `API.md`.

If two documents disagree: `schema.sql` wins on data, `API.md` on routes, `DESIGN.md` on looks, `EXPERIENCE.md` on the 3D walk, and this file on everything else.

---

## Contents

1. Summary
2. Goals and success measures
3. Users
4. Scope
5. Brand, tone and design direction
6. Tech stack and architecture
7. Sitemap and URLs
8. Global components
9. Page specifications
10. Features and acceptance criteria
11. Booking and payment flow
12. Admin panel
13. Data model
14. Security and privacy
15. SEO, local SEO, AEO and GEO
16. Integrations
17. Analytics and tracking
18. Non-functional requirements
19. Build phases
20. Open questions and content needed from Biprangshu
21. Appendix: message templates, env vars, launch checklist

---

## 1. Summary

A personal-brand website for Biprangshu Bhattacharjee, a vastu consultant based in Silchar, Assam, that turns visitors into booked consultations.

It leads with vastu (home, office and shop, factory, plot and new construction, online floor plan review), shows packages with prices, and lets a visitor book in one flow: form, floor plan upload, slot, and an instant confirmation by email. Biprangshu collects payment himself until Razorpay is added in phase 2. WhatsApp stays one tap away everywhere, with a ready-written message that names the service and town.

From Live Vaastu (Habib's reference) it borrows the name-led title, the quick action bar, pre-written WhatsApp messages, a daily vastu tip, city cards, an "upcoming visits" strip and a reels carousel. It skips Live Vaastu's hidden prices, WhatsApp-only booking and big remedies shop.

The home page is not a template. A floor plan stands up into a house, and the visitor walks through it by scrolling.

What sets the site apart from every competitor reviewed: the walk, visible prices, online booking with floor plan upload, Bengali and Hindi pages, and real Silchar and North-East local pages. A floor plan zone tool comes in a later phase.

## 2. Goals and success measures

### Business goals

1. Get vastu bookings online without a long WhatsApp back-and-forth.
2. Rank first for vastu searches in Silchar and the Barak Valley, and be found across the North-East and for online consultations across India.
3. Build Biprangshu's personal brand so he can charge for his time and travel.
4. Give him one simple admin panel for bookings, slots, packages, tips, testimonials and city visits.

### Measures (set baselines in the first month, then targets)

| Measure | How measured | Target |
|---|---|---|
| Paid bookings per month | `bookings` confirmed or completed with `amount_paid_paise` above 0 | `{{TBD: target with Biprangshu}}` |
| Booking conversion | booking_confirmed ÷ book_start (GA4) | 25% or better of people who start the form |
| The walk | walk_complete ÷ walk_start, and bookings from people who saw it | 40% finish it; it must not lower bookings |
| WhatsApp leads | whatsapp_click events, split by service and city | Track; compare with bookings |
| Local ranking | Search Console position for "vastu consultant silchar" and similar | Top 3 within 6 months |
| Google Business Profile | Calls, website clicks, direction requests | Rising month on month |
| Page speed | Lighthouse mobile | 90+ on pricing, book, service and city pages; 85+ on home |
| Reviews | New Google reviews per month | 4+ after launch (ask after every consultation) |

### Non-goals

- Not an astrology platform. No kundli, horoscopes or gemstone shop at launch (unless Biprangshu says he offers astro-vastu, see section 20).
- No customer accounts or logins. Customers manage a booking through a private link.
- No outcome promises ("your business will double"). The site sells advice, not results.

## 3. Users

| User | Who | What they want | What the site must do |
|---|---|---|---|
| Home owner or renter, Barak Valley | Family in Silchar, Karimganj, Hailakandi; often more comfortable in Bengali | Fix problems in a current home without breaking walls; check a flat before buying | Bengali content, WhatsApp, clear price, on-site visit booking |
| New builder | Buying a plot or planning a house | Plot check and layout advice before construction | Plot and new construction page, online plan review, upload of site plan |
| Shop or office owner | Small business in Silchar, Guwahati, nearby towns | Better layout for business; quick visit | Office and shop page, on-site booking, quote for bigger spaces |
| Factory or warehouse owner | Larger commercial space | A quote and a visit | Quote request flow (no instant payment) |
| Remote client | Anywhere in India or abroad, often a Bengali family | Online consultation from a floor plan | Online review package, upload, video call slot, pay online |
| Biprangshu (admin) | The consultant | See bookings and floor plans, set slots and trips, publish tips | Simple admin panel that works on his phone |
| Habib (builder and admin) | Locallify | Manage content, SEO, settings | Full admin access |

## 4. Scope

### In scope

- Public site in English at launch, Bengali and Hindi in phase 2 (section 19).
- Pages from the sitemap (section 7), packages, booking without online payment (Razorpay in phase 2), WhatsApp links, local pages, guides, tips, reviews, videos, FAQ, policies.
- The cinematic home page (F-20).
- Admin panel at `/admin`.
- SEO setup: schema, sitemap, hreflang, robots, Google Business Profile support.
- Phase 3: floor plan zone tool, vastu check quiz, WhatsApp Business API reminders.

### Out of scope (unless Biprangshu asks)

- Remedies or products shop, courses, mobile app, astrology tools.
- Customer accounts.
- Multi-consultant scheduling (the system assumes one person and one calendar).

## 5. Brand, tone and design direction

Settled with Habib on Dec 26, 2026; Biprangshu still has to approve it. Full detail is in `DESIGN.md`.

- **Idea:** the floor plan is the brand. On the home page the plan becomes a real house.
- **Feel:** calm, exact, local and cinematic. A professional's site, not a temple or a marketplace.
- **Colours:** indigo, wall blue, red-oxide, shutter green and marigold, from old Bengali houses. No cream, brass or gold.
- **Type:** Tiro Bangla and Tiro Devanagari Hindi for headings; Anek Latin, Bangla and Devanagari for text.
- **Imagery:** real photos of Biprangshu at work, and drawings seen from above. No gods, crystals or glowing houses.
- **Voice:** plain, specific, kind. Explain what he does and how, not what will magically happen.
- **Logo:** `{{TBD: does he have a logo or brand name besides his own name?}}` Until then, his name in type.

## 6. Tech stack and architecture

Habib's usual stack fits well.

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js (App Router), TypeScript | Server components, route handlers for booking and webhooks |
| Styling | Tailwind CSS with the tokens in `DESIGN.md`; shadcn/ui for admin only | |
| 3D | three.js, used directly and loaded only on the home page | No React Three Fiber, GSAP or smooth-scroll library; reasons in `EXPERIENCE.md` |
| i18n | next-intl | `en` at root, `/bn` and `/hi` prefixes |
| Database, auth, storage | Supabase | Postgres, RLS, Auth (admin only), Storage (private uploads, public media) |
| Payments | None online in phase 1. Razorpay Standard Checkout + webhooks in phase 2 | Admin records UPI, cash and bank payments by hand |
| Email | Resend (or any SMTP) with React Email templates | Confirmations, reminders, admin alerts |
| Hosting | Vercel Pro | The free Hobby plan is for non-commercial use, and its scheduled jobs run only once a day |
| Bot protection | Cloudflare Turnstile on forms | Free |
| Rate limiting | Postgres table and `hit_rate_limit()` in `schema.sql` | No extra service |
| Error monitoring | Sentry | Front end and route handlers |
| Analytics | GA4 + Search Console, optional Microsoft Clarity | See section 17 |
| Content editing | Admin panel writes to Supabase; markdown fields rendered with a safe markdown renderer | About and policy pages can start as MDX in the repo |

### Rendering

- Marketing and content pages: static with ISR, revalidated on admin save (`revalidateTag` per table).
- Booking pages and slot finder: dynamic, server-side.
- Admin: client-side with Supabase auth session.

### Server routes

Every route, with inputs, outputs, errors and limits, is in `API.md`.

## 7. Sitemap and URLs

About 20 launch pages plus local pages. Bengali and Hindi copies sit under `/bn/...` and `/hi/...` with the same slugs (English slugs keep URLs simple and hreflang easy).

| Page | URL | Phase |
|---|---|---|
| Home | `/` | 1 |
| About Biprangshu | `/about` | 1 |
| Vastu consultation hub | `/vastu-consultation` | 1 |
| Home and flat vastu | `/vastu-consultation/home` | 1 |
| Office and shop vastu | `/vastu-consultation/office-shop` | 1 |
| Factory and warehouse vastu | `/vastu-consultation/factory` | 1 |
| Plot and new construction | `/vastu-consultation/plot-new-construction` | 1 |
| Online vastu (floor plan review) | `/vastu-consultation/online` | 1 |
| Packages and fees | `/pricing` | 1 |
| Book a consultation | `/book` (optional `?package=slug&visit=id&facing=e`) | 1 |
| Your booking: confirmation and changes | `/booking/[token]` (noindex) | 1 |
| Areas served | `/areas` | 1 |
| Local pages | `/vastu-consultant-in-silchar`, `-karimganj`, `-hailakandi`, `-guwahati`, `-shillong`, `-agartala` | 1 (Silchar first, others as content is ready) |
| Online across India | `/online-vastu-consultation-india` | 1 |
| Reviews | `/reviews` | 1 |
| FAQ | `/faq` | 1 |
| Contact | `/contact` | 1 |
| Policies | `/privacy`, `/terms`, `/refund-and-reschedule`, `/disclaimer` | 1 (customers need them now; Razorpay asks for them later) |
| Vastu tips archive | `/tips`, `/tips/[date]` | 2 |
| Guides hub | `/guides`, `/guides/[category]`, `/guides/[slug]` | 2 (2 or 3 guides at launch is fine) |
| Case studies | `/case-studies`, `/case-studies/[slug]` | 2 |
| Videos | `/videos` | 2 (reels carousel on home in phase 1 if links exist) |
| Free tools | `/tools`, `/tools/vastu-check`, `/tools/floor-plan-zones` | 3 |
| Admin | `/admin/...` (noindex, auth) | 1 |

Rules:
- One URL per page per language. Trailing slash off. Lowercase.
- Redirects table (admin) for any URL changes.
- `/book`, `/booking/*`, `/admin/*` are `noindex` and excluded from the sitemap.

## 8. Global components

### 8.1 Header
- Left: name as logo text ("Biprangshu Bhattacharjee", subtitle "Vastu Consultant, Silchar") or logo `{{TBD}}`.
- Nav: Vastu Services (dropdown with the 5 services), Packages, Areas, Guides (phase 2), About, Contact.
- Right: language switch (EN | বাংলা | हिंदी, shown once phase 2 ships), "Book" button (primary).
- Mobile: hamburger with the same items; Book stays visible.

### 8.2 Quick action bar (from Live Vaastu)
A row of four icon buttons under the title on service and local pages, and right after the walk on the home page:

| Button | Action |
|---|---|
| Book | `/book` (with the page's package preselected where it applies) |
| WhatsApp | `wa.me` link with a page-specific message (8.4) |
| Call | `tel:` link to his number |
| Services | `/vastu-consultation` |

Acceptance: all four fit in one row at 360px wide; each is a 44×44px tap target or larger; each fires its analytics event (section 17).

### 8.3 Sticky mobile bar
- Fixed at the bottom on screens under 768px: two buttons, "Book" and "WhatsApp". Hidden on `/book` and `/admin`.
- Must not cover the cookie notice. Stays visible during the walk.

### 8.4 WhatsApp link builder
One helper builds every WhatsApp link so messages are consistent and trackable.

```ts
waLink({ intent, service?, city?, tip?, locale }) =>
  `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(message)}`
```

- Messages come from templates per locale (Appendix A), filled with service name and city name.
- Each click logs `whatsapp_click` with `intent`, `service`, `city`, `page`.
- Acceptance: link opens WhatsApp app on mobile and WhatsApp Web on desktop; message text appears prefilled; Bengali and Hindi text survive URL encoding.

### 8.5 Upcoming visits strip
- Thin banner above the trust strip on home and on the matching city page.
- Shows live `city_visits` whose end date is today or later, earliest first, max two. Text from the visit's note, e.g. "Visiting Guwahati, Jan 10 to 12. Book a visit slot".
- Button goes to `/book?visit={id}` which limits slots to that trip.
- Hidden when no visit is live.

### 8.6 Footer
- Name, short line, office address, phone, WhatsApp, email, hours.
- Links: services, packages, areas (all city pages), guides, about, FAQ, contact, policies.
- Social links (YouTube, Instagram, Facebook, Google Business Profile) `{{TBD}}`.
- Disclaimer line: "Vastu advice is guidance. Results depend on many factors and are not guaranteed." (final wording `{{TBD: Biprangshu to approve}}`).
- Copyright and "Website by Locallify".

### 8.7 Cookie and consent notice
- Small banner on first visit: analytics only loads after "Accept" (GA4 consent mode default denied). Links to `/privacy`.

## 9. Page specifications

Each page lists its sections in order. Copy in quotes is a starting draft for Habib; facts are placeholders.

### 9.1 Home `/`

Purpose: make people remember him, then answer three questions: who he is, what it costs, how to book.

The page has three parts. `EXPERIENCE.md` covers parts A and C shot by shot.

| # | Section | Content | Data source |
|---|---|---|---|
| **A** | **The walk** | One fixed 3D stage; the text scrolls over it as normal HTML | |
| A1 | The drawing (hero) | H1 "Vastu Consultant in Silchar"; one line; Book, WhatsApp; the compass question "Which way does your main door face?" | settings, static |
| A2 | The plan stands up | Walls rise and the drawing becomes a house. One sentence on what he does | static |
| A3 | Meet Biprangshu | Through the main door to a window; the shutters open on his portrait `{{TBD}}`; 3 to 4 lines of story `{{TBD}}`; link to /about | settings |
| A4 | What do you need checked? | The camera moves down a small lane: home, shop, factory, plot. Then the house folds flat into a plan for the online review. One link for each service | `services` |
| A5 | How a consultation goes | The flat plan becomes the report. 4 steps `{{TBD: confirm his process}}` | static |
| **B** | **The facts** | Normal fast page, no 3D | |
| B1 | Quick action bar | 8.2 | settings |
| B2 | Upcoming visits strip | 8.5 | `city_visits` |
| B3 | Trust strip | Only numbers he can back up; hide any item without one | settings |
| B4 | Packages and fees | Rate card in rows; "See all packages" | `packages` |
| B5 | Daily vastu tip | Today's tip, "Ask on WhatsApp" | `daily_tips` |
| B6 | Reels | Click to play | `videos` where `is_reel` |
| B7 | Areas served | List of cities, each a link | `cities` |
| B8 | Reviews | Google rating and 3 to 6 testimonials | `testimonials` |
| B9 | Case studies, guides (phase 2) | 2 or 3 of each | `case_studies`, `guides` |
| B10 | Common questions | 6 to 8 | `faqs` scope global |
| **C** | **Evening** | The same house at dusk with its windows lit. "Ready to have your space checked?" Book, WhatsApp, office address | settings |

Acceptance:
- On a 360×740 phone, the first screen shows the H1, the line, both buttons and the start of the compass.
- Every word on the page is server-rendered HTML, readable with JavaScript off.
- A visitor can book from any point in the walk without finishing it.
- Every section with no live data hides itself (no empty headings).
- The largest element at load is the H1 or the 2D plan, never the 3D canvas.

### 9.2 About `/about`

| Section | Content |
|---|---|
| Intro | Large photo, H1 "About Biprangshu Bhattacharjee", 2 to 3 sentence direct summary (answer-first) |
| Story | How and why he started, training, years in practice `{{TBD}}` |
| Approach | His method in his own words; whether remedies avoid demolition `{{TBD}}`; whether he uses only classical vastu or also astro-vastu `{{TBD}}` |
| Credentials | Certifications, teachers or institutions, memberships `{{TBD}}` (show only real ones, link proofs where possible) |
| In the media | Logos or links `{{TBD}}`; hide if none |
| Languages | Bengali, Hindi, Assamese, English `{{TBD: confirm}}` |
| Photos | 3 to 6 photos at work |
| Call to action | Book, WhatsApp |

Schema: `Person` (section 15).

### 9.3 Vastu consultation hub `/vastu-consultation`

- H1 "Vastu Consultation", answer-first paragraph: what a consultation is, online or on-site, how long, what you get.
- Five service cards (bigger than on home) with "Who it's for".
- How it works (same 4 steps).
- Online vs on-site comparison table (format, what he needs from you, report, typical turnaround, price from).
- Package grid (all live packages).
- What to prepare (intake list from Live Vaastu): floor plan or hand sketch with north marked, photos of entrance and main rooms, about 100 words on the family or business, main concerns, any planned changes.
- FAQ (scope service or global).
- CTA.

### 9.4 Service pages (5) `/vastu-consultation/[slug]`

Same template for home, office-shop, factory, plot-new-construction, online.

| Section | Content |
|---|---|
| Title block | H1 e.g. "Home and Flat Vastu Consultation"; answer-first 2 to 3 sentences; quick action bar with the service in the WhatsApp message |
| Who it's for | 3 to 5 bullet situations (moving into a flat, rented home, renovation, etc.) |
| What he checks | Entrance, kitchen, bedrooms, toilets, centre, water, stairs, etc. (service-specific; final list `{{TBD: Biprangshu to confirm}}`) |
| What you get | Report format, follow-up, turnaround |
| Packages | Packages linked to this service |
| Process | 4 steps |
| Case study | One related case (phase 2) |
| Testimonials | Filtered by service |
| Related guides | 3 links (phase 2) |
| FAQ | Service FAQs |
| CTA | Book this service (preselects package), WhatsApp |

Special cases:
- **Factory** page: primary CTA is "Request a quote" (quote flow, 11.6), not instant booking.
- **Online** page: explains the upload, the video call, report delivery; shows "Works anywhere in India and abroad"; payment in INR (international cards depend on Razorpay account settings `{{TBD}}`).

Schema: `Service` with `Offer`, `FAQPage`, `BreadcrumbList`.

### 9.5 Packages and fees `/pricing`

- H1 "Vastu Consultation Packages and Fees"; one line on how pricing works and GST note `{{TBD}}`.
- Package cards grouped: Online, On-site (Barak Valley), On-site (outside Barak Valley), Plot and new build, Commercial.

Starting package set (prices and details all `{{TBD}}`):

| Package | Format | Includes (draft) | Price | Payment |
|---|---|---|---|---|
| Quick vastu call | Video or phone, 30 min `{{TBD}}` | Answers to 2 or 3 questions, no report | `{{TBD}}` | Full |
| Online floor plan review | Upload + video call | Zone-by-zone written report, remedies, one follow-up | `{{TBD}}` | Full |
| On-site visit, Silchar and Barak Valley | Visit | Compass reading, room-wise advice, report, follow-up | `{{TBD}}` | Deposit `{{TBD}}` or full |
| On-site visit, outside Barak Valley | Visit + travel | Same, travel extra | `{{TBD}}` + travel | Deposit or quote |
| Plot and new construction | Online or visit | Plot check, layout advice before building | `{{TBD}}` | Full or deposit |
| Office, shop, factory | Quote | Site-size based quote | On request | Quote flow |

For scale only (not to copy): DhanBhumi lists ₹5,000 online, ₹15,000 and ₹35,000 on-site; Rajhkumar Singh charges ₹999 for a 30-minute video diagnostic (both read Dec 25, 2026).

- Under the cards: what's included in every package, what's extra (travel, revisits), reschedule and refund summary with link.
- Comparison table (format, duration, report, follow-up, price).
- FAQ (scope package).

Acceptance:
- Prices come from `packages`; a package with `price_display = on_request` shows "Get a quote".
- `from` shows "From ₹X".
- Each card's button goes to `/book?package=slug` (or the quote form).
- Prices show in Indian format (₹5,000, ₹1,25,000) using `Intl.NumberFormat('en-IN')`.

### 9.6 Book `/book` (see section 11 for logic)

Step-by-step form on one page with a progress bar:

1. **Package**: preselected from query, or choose (cards). Online or on-site follows the package.
2. **About you**: name, phone, "WhatsApp on the same number" checkbox (else WhatsApp number), email, preferred language (English, বাংলা, हिंदी).
3. **About the space**: property type, city (dropdown of cities + "Other"), site address (on-site only), facing direction (the compass from the home page, already set if they chose there, plus "I don't know"), main concerns (textarea), about the family or business (optional, about 100 words hint), other notes.
4. **Floor plan and photos**: drag and drop; PDF, JPG, PNG, WEBP, HEIC, DWG; up to 10 files, 20 MB each; required when the package says so, with a "I'll send it later on WhatsApp" escape that marks the booking "plan pending".
5. **Slot**: calendar of the next `max_days_ahead` days; only days with free slots are clickable; times in IST with a note "Times shown in India time (IST)"; visit bookings show only that trip's dates.
6. **Review and confirm**: summary, price, "You pay Biprangshu directly. He will message you on WhatsApp about payment.", terms checkbox ("I agree to the terms and refund policy"), Turnstile, "Confirm booking" button.

Acceptance:
- Works on a 360px screen with one hand; each step validates before moving on; going back keeps entries.
- Form state survives a refresh (sessionStorage), but files re-upload if lost.
- The slot is taken only when the visitor presses "Confirm booking", not when they click a time, so browsing doesn't block his calendar.
- One phone number can hold two upcoming bookings (`max_upcoming_per_phone`). A third shows "You already have two bookings. Message us on WhatsApp to add another."
- Error for a taken slot: "That time was just booked. Please pick another." and the calendar refreshes.

### 9.7 Your booking `/booking/[token]` (noindex)

One page does both jobs: the confirmation right after booking, and changes later.

- Heading right after booking: "Your consultation is booked". Later: "Your consultation on 10 Jan 2027".
- Shows ref, date and time (IST), format, meeting link (online) or address (on-site), price, what is paid so far, what to prepare, add to calendar (.ics and Google Calendar), and files.
- If the plan is pending: an upload box and the WhatsApp button "Send my floor plan on WhatsApp".
- Actions: upload more files, reschedule (until `reschedule_cutoff_hours` before, up to `free_reschedules` times), cancel (shows the policy first), WhatsApp.
- Quoted customers pick their slot here.

### 9.8 The private link

- No login. The token is signed on the server from the booking id, so any email can include the link and nobody can guess it (format in `API.md`).
- It stops working 30 days after the consultation. An admin can cancel old links by raising `manage_token_version`.
- The token must not reach analytics, error logs or other sites: strip it from GA4 and Sentry, and send `Referrer-Policy: no-referrer` on this page.
- The booking ref (BV-2027-0001) is for people to quote. It never opens anything by itself.

### 9.9 Areas served `/areas`

- H1 "Areas We Serve", answer-first lines: office in Silchar, visits across Barak Valley and the North-East, online across India.
- City cards (as on home) plus a simple map of the North-East with pins (static SVG, no heavy map library).
- Upcoming visits list.

### 9.10 Local pages `/vastu-consultant-in-[city]`

Template; Silchar is the strongest page and ships first.

| Section | Content |
|---|---|
| Title block | H1 "Vastu Consultant in Silchar"; answer-first: who, where, online or visit, how to book; quick action bar (WhatsApp message names the city) |
| Upcoming visit | For non-office cities: next live trip with "Book a visit slot" |
| Localities served | From `cities.localities` (e.g. for Silchar: neighbourhood list `{{TBD: Biprangshu to confirm}}`) |
| Services in this city | 5 service links |
| Travel and fees | From `cities.travel_note` (travel charge or visit rules `{{TBD}}`) |
| Local case study | One from this city (phase 2) |
| Local testimonials | Filtered by city |
| Office details (Silchar) | Address, map embed (click-to-load), hours, directions |
| FAQ | City FAQs ("Do you visit Karimganj?", "How much is travel?") |
| CTA | Book, WhatsApp |

Rules:
- Each local page needs at least 300 words of real, city-specific content before it goes live (no copy-paste pages with only the city name swapped).
- Schema: `ProfessionalService` with `areaServed` the city; on Silchar, full address and geo.

### 9.11 Online across India `/online-vastu-consultation-india`
- For remote clients: how online works, packages, time zones note, sample report (phase 3), testimonials from outside Assam, FAQ.

### 9.12 Reviews `/reviews`
- Google rating summary with link to the GBP review page `{{TBD}}`; written testimonials filterable by service and city; "Leave a review" button (GBP link).
- Only testimonials with `client_permission = true` are shown.

### 9.13 FAQ `/faq`
- Grouped: Booking and payment, Online consultations, Site visits, Reports and follow-up, Vastu questions.
- Draft questions (answers `{{TBD}}` where they depend on him):
  - How does an online vastu consultation work?
  - What do I need to send before the consultation?
  - Do you suggest changes without breaking walls?
  - How long does the report take?
  - Can I reschedule or cancel? (one free reschedule with 24 hours' notice is a suggested default `{{TBD}}`)
  - Do you visit outside Silchar? What does travel cost?
  - Which languages do you consult in?
  - Is my floor plan kept private?
  - Do you do commercial and factory consultations?
  - How do I pay? Is GST included?

### 9.14 Contact `/contact`
- Office address, map (click-to-load), hours, phone, WhatsApp, email.
- Contact form (name, phone, email, city, message, consent) into `enquiries`; Turnstile; admin email alert.
- "For bookings, use the booking page" note with button.

### 9.15 Tips archive `/tips` (phase 2)
- Today's tip, then past tips by month; each tip page `/tips/2027-01-10` has the tip, related guide, WhatsApp and book buttons. Good for social sharing (OG image generated per tip with `@vercel/og`).

### 9.16 Guides `/guides` (phase 2)
- Hub grouped by Home, Office, Shop, Factory, Plot, General; filter by facing direction.
- Guide page: H1, answer-first box (2 to 3 sentences), body, simple diagram, "Ask about your home" WhatsApp, related package, related guides, author box (Biprangshu), last updated date.
- Starting topic list (Biprangshu to review each draft before it goes live):
  - Is a south-facing house bad?
  - Where should the kitchen be in a flat?
  - Vastu for a rented flat without breaking walls
  - Main entrance direction: what to check
  - Bedroom and bed direction
  - Toilet in the north-east: what can be done
  - Vastu for a shop counter and cash box
  - Office desk and owner's seat
  - Plot shapes and slopes: what to check before buying
  - Staircase direction
  - Pooja room placement in small flats
  - Vastu checklist before buying a flat in Silchar

### 9.17 Case studies (phase 2)
- Card grid; case page: space type, city (or region only), problem, what changed (before and after plan sketches), client words, permission noted.
- No outcome claims beyond what the client said and agreed to show.

### 9.18 Videos (phase 2)
- Grid of YouTube videos and Instagram reels; click-to-load embeds (privacy-friendly `youtube-nocookie.com`); `VideoObject` schema for YouTube items.

### 9.19 Policies
- `/terms`: services, booking, payments, reports, limits of advice, governing law `{{TBD: city for jurisdiction}}`.
- `/privacy`: what's collected (contact details, floor plans, photos, notes), why, where stored (Supabase region `{{TBD}}`), how long (`upload_retention_days`), who sees it (Biprangshu and site admins only), how to ask for deletion, contact for grievances, cookies and analytics. Written for India's DPDP Act 2023.
- `/refund-and-reschedule`: reschedule rules, cancellation windows and refunds, no-shows, deposits, travel costs `{{TBD: all rules from Biprangshu}}`.
- `/disclaimer`: vastu advice is guidance, no guaranteed results, not a substitute for structural, legal, medical or financial advice.

Policy text should be reviewed by Biprangshu (and ideally a lawyer). Razorpay asks for terms, privacy, refund and contact pages during account activation.

## 10. Features and acceptance criteria

Phase in brackets.

**F-01 Package catalogue [1]**
- Admin can create, edit, reorder, hide packages; fields as in `packages` table.
- Public pages show only live packages; price formatting per 9.5.
- Changing a package price never changes the price on existing bookings (bookings store a price snapshot).

**F-02 Slot engine [1]**
- Free slots = availability rules for that weekday and mode (or trip rules when a visit is chosen) minus busy ranges (active bookings with buffers, blocks) minus anything inside `min_notice_hours`, stepping every `slot_step_minutes`, sized to the package's duration plus buffers.
- Computed server-side in IST; returned as ISO timestamps.
- Two people can't hold overlapping time: guaranteed by the database exclusion constraint (tested).
- On-site packages include travel buffer (e.g. 60 min after) so the next booking can't start before he can get there.

**F-03 Booking with upload [1]**
- As section 11; files go straight from the browser to Supabase Storage through signed upload URLs; server checks type and size.
- A booking without a required floor plan can be made only with "I'll send it later", which flags it in admin.

**F-04a Payments recorded by hand [1]**
- Admin presses "Record payment": amount, method (UPI, cash, bank transfer, other), date, note. Saved by `record_manual_payment`, so a double tap records it once.
- Refunds and mistaken entries go through `record_manual_refund`. Nothing is deleted.
- Booking detail shows price, paid and balance. The dashboard lists upcoming unpaid bookings.

**F-04 Razorpay payments [2]**
- Order created server-side with the amount from the database, never from the browser.
- Webhook `payment.captured` (and `order.paid`) confirms the booking; checkout callback only speeds up the success page.
- Duplicate webhooks don't double-count (event id table + paid-check in `mark_payment_paid`, tested). A repeated event is skipped only if `processed_at` is set; otherwise it is processed again.
- A payment that arrives after the hold expired and the slot was taken is kept, flagged "offer new slot or refund" in admin (tested).
- Failed payment: booking stays `pending_payment` until hold expiry; visitor can retry while the hold lasts.

**F-05 Notifications [1]**
- Customer: confirmation email (with .ics), reminder email the day before, and 2 hours before for online calls; report-ready email when admin uploads the report. The confirmation includes `payment_instructions` from the private settings.
- Each reminder is marked as sent on the booking, so a repeated job never sends it twice.
- Admin: email for every new confirmed booking, quote request and contact enquiry; daily summary email around 8 AM IST of the day's bookings.
- WhatsApp at launch is click-to-chat only: the confirmation page and email include "Message on WhatsApp" with a ready message containing the booking ref. (Automatic WhatsApp messages come in phase 3 with the Business API.)

**F-06 WhatsApp everywhere [1]**
- Link builder (8.4) on hero, quick action bar, sticky bar, service cards, city cards, tip card, footer.
- Every message names service and/or city and/or tip, per Appendix A.

**F-07 Daily vastu tip [1]**
- Admin schedules tips by date or adds them to a pool; home shows the dated tip, otherwise a pool tip that rotates daily by day number (stable for the whole day).
- "Ask on WhatsApp" message quotes the tip.

**F-08 City visits strip [1]**
- Admin adds a trip (city, dates, note); booking during a trip uses trip-only availability rules; strip and city page update within a minute of saving.

**F-09 Testimonials and reviews [1]**
- Admin adds testimonials with a required permission checkbox (DB enforces it).
- Google rating shown from `google_rating` and `google_review_count` in settings, typed in by an admin; phase 3 can pull from Google Places API.

**F-10 Content pages with answer-first blocks [1]**
- Services, local pages, guides have an `answer_first` field rendered as the first paragraph under H1.

**F-11 Multilingual [2]**
- next-intl with en, bn, hi; language switch keeps the same page; untranslated content falls back to English with `hreflang` only for pages that truly exist in that language.
- Localized JSON fields (`{"en":..., "bn":..., "hi":...}`) for short content; row per locale for guides and case studies.
- All Bengali and Hindi text reviewed by a native speaker before going live.

**F-12 Guides hub [2]** as 9.16.

**F-13 Case studies [2]** as 9.17; DB blocks publish without permission.

**F-14 Reels and videos [1 for carousel, 2 for page]**
- Admin pastes a YouTube or Instagram URL; system stores ID and thumbnail; carousel shows reels; click to play.

**F-15 Vastu check quiz [3]**
- 8 to 12 multiple-choice questions on the home (entrance, kitchen, bedroom, toilets, clutter, etc.), score and short result, CTA to book; results saved to `enquiries` with consent.
- Questions and scoring `{{TBD: from Biprangshu}}`; no health or wealth promises in results.

**F-16 Floor plan zone tool [3]**
- Upload image or PDF (first page rendered with pdf.js) or take a photo.
- User drags the outline corners of the house (polygon); tool finds the centre (centroid) and marks it.
- User sets north by rotating a compass arrow (or enters degrees); optional phone compass reading where the browser allows it (iOS asks permission).
- Overlay draws 8 or 16 directional sectors from the centre with labels; labels and zone names configurable by admin to match Biprangshu's method.
- Export PNG; "Attach to my booking" adds it as a `zone_overlay` file.
- Runs fully in the browser (canvas); nothing uploaded unless the user attaches it.
- Disclaimer: "This tool draws directions from what you set. A consultation checks it properly."
- Remedy text is out of scope unless Biprangshu writes it.

**F-17 WhatsApp Business API [3]**
- Approved templates for booking confirmation, reminder, report ready; sent via a provider (Meta Cloud API directly or a BSP) `{{TBD: budget}}`; opt-in captured on the booking form.

**F-18 Sample report [3]**
- Anonymised real report PDF `{{TBD}}` on online and pricing pages.

**F-19 Google Calendar sync [3]**
- Confirmed bookings pushed to his Google Calendar; his Calendar busy times pulled in as blocks (two-way via Google Calendar API, service account or OAuth).

**F-20 Cinematic home walk [1]**
- As 9.1 and `EXPERIENCE.md`: a scroll-driven 3D walk through one house, with the visitor's chosen door direction changing how the house is lit.
- Three levels: full, light and still. Every visitor gets the same words and links.
- Can be turned off in admin (`cinematic_home`) without a deploy.
- Built after booking works, on top of the still version, so the site can launch without it if it isn't good enough yet.

## 11. Booking and payment flow

### 11.1 Status flow in phase 1

```
[form] ──► confirmed ──► completed
              │  ├────► no_show
              │  └────► cancelled ──► refunded (only if money was returned)
              │
quote_requested ──► quoted ──(time chosen)──► confirmed
```

`pending_payment` and `expired` exist in the database for phase 2 and are not used yet.

### 11.2 Booking (packages with a price)

1. Visitor completes steps 1 to 5 of `/book`; nothing is held yet.
2. "Confirm booking" posts the form, the chosen slot, Turnstile token and UTM data to `/api/bookings`.
3. Server validates, applies the rate limit, checks Turnstile, checks the slot against the weekly rules, creates the booking id and calls `create_booking_hold`. The status is `confirmed` at once because every package has `payment_rule = 'none'`.
4. Server returns the private link and signed upload URLs. The browser uploads the files, shows progress, then opens the private link.
5. Customer and admin emails go out. A failed upload or email never undoes the booking.

### 11.3 Payment in phase 1

- Biprangshu messages the customer on WhatsApp (one-tap button in admin with the ref and amount) and collects payment by UPI, cash or bank transfer.
- He records it in admin (F-04a). When he expects payment, before the visit or after, is `{{TBD: his rule}}`.
- If someone does not pay, he cancels the booking and the slot opens again.

### 11.4 Turning on Razorpay (phase 2)

- Change each package to `payment_rule = 'full'` or `'deposit'`. The same function then makes a 15-minute hold (`hold_minutes`) instead of confirming.
- Add checkout, the payment verify route, the webhook and a job that expires old holds. The rules are in F-04, 11.9 and `API.md`.

### 11.5 Visit (trip) bookings
- `/book?visit=id`: slots come only from availability rules linked to that trip; the booking stores `city_visit_id`. The database refuses dates outside the trip.

### 11.6 Quote requests (factory, large commercial, outstation if he prefers)
- Same form minus slot; status `quote_requested`; admin email.
- Admin enters amount and message; status `quoted`; the customer gets an email with the private link and picks a time there. That confirms it.
- Admin can also set the time and length directly.

### 11.7 Reschedule
- From the private link, until `reschedule_cutoff_hours` before start, up to `free_reschedules` times. `set_booking_slot` makes the change in one step.
- After the limit or cutoff: "Please message on WhatsApp" button with the ref.

### 11.8 Cancellation and refunds
- Customers can cancel from the private link until the consultation starts. The page shows the policy first `{{TBD: rules}}`.
- Only an admin gives refunds. Never automatic.

### 11.9 Edge cases

| Case | Handling |
|---|---|
| Two people confirm the same slot | The database lets one in; the other sees "just booked" and picks again (tested) |
| Payment after hold expired, slot still free (phase 2) | Booking moves to confirmed |
| Payment after hold expired, slot taken (phase 2) | Money kept, admin flag to offer new slot or refund |
| Webhook arrives twice (phase 2) | Event id table + already-paid check (tested) |
| Amount differs from order (phase 2) | Rejected and logged (tested) |
| Customer closes the tab after confirming | Booking stands; the email has the private link |
| Same person fills the calendar | Two upcoming bookings per phone number, Turnstile, rate limit (tested) |
| Upload fails | Booking still goes through; `plan_pending` stays on; the private link lets them upload later |
| Visitor outside India | Times shown in IST with the visitor's local time in brackets |
| Holiday or travel day | Admin adds a block exception |

## 12. Admin panel `/admin`

Login with Supabase Auth (email + password with email OTP, or magic link). Roles: `admin` (Habib, Biprangshu) and `editor` (public content only, no customer data). Mobile-first: Biprangshu will use it on his phone.

| Screen | What it does | Role |
|---|---|---|
| Dashboard | Today's and next 7 days' bookings, unpaid upcoming bookings, quote requests, new enquiries, "plan pending" count | Admin |
| Bookings list | Filter by status, date, mode, package, city; search by ref, name, phone | Admin |
| Booking detail | Customer details, answers, files (preview images and PDFs, download DWG), status changes with notes, meeting link, admin notes, record payment, record refund, upload report PDF (emails customer), WhatsApp button that opens chat with the customer, reschedule | Admin |
| Calendar | Week and day view of bookings and blocks; click to add a block | Admin |
| Availability | Weekly rules per mode; exceptions (blocks, extra slots); booking settings (hold minutes, notice, days ahead, reschedule rules) | Admin |
| City visits | Add or edit trips (city, dates, note, live), trip availability rules | Admin |
| Packages | CRUD with localized fields, price, payment rule, deposit, duration, buffers, live toggle, order | Admin |
| Services | Edit titles, answer-first, body, SEO fields | All |
| Cities | Localities, intro, body, travel note, SEO fields | All |
| Daily tips | Calendar of tips; pool; bulk add; preview the WhatsApp message | All |
| Guides | Markdown editor with preview, category, facing, cover upload, translations linked by group, draft or published | All |
| Case studies | As guides + before and after images + permission checkbox | All |
| Testimonials | Add, permission checkbox, link to service and city, featured, order | All |
| Videos | Paste URL, auto ID and thumbnail, reel toggle, order | All |
| FAQs | CRUD by scope | All |
| Enquiries | Contact form, quote and quiz leads; mark handled | Admin |
| Settings | Name, title, phone, WhatsApp, email, address, geo, hours, social links, portrait, Google rating and review link, 3D walk on or off, GST note, retention days. Private: meeting link, payment instructions, alert emails | Admin |
| Redirects | From and to paths | Admin |
| Users | Invite admin or editor | Admin |

Acceptance:
- Every save revalidates the affected public pages within a minute.
- Editors open to a content home, not the dashboard.
- Status changes write a `booking_events` row (who, when, from, to, note).
- Files open through short-lived signed URLs (5 minutes); never public.
- Works on a 360px screen; tables become cards on mobile.

## 13. Data model

Full SQL in `schema.sql`. Tested on Postgres 16 with stand-ins for Supabase's `auth` and `storage`: overlaps, travel buffers, blocks by mode, wrong times and a third booking from one phone are all refused; reschedule limits hold; hand-recorded payments count once; the public key cannot run any booking function or read customer data; editors see no bookings. Run it once on a real Supabase project before building on it.

### Tables

| Table | Purpose | Key fields |
|---|---|---|
| `profiles` | Admin users | id (auth user), role |
| `site_settings` | Public business details and booking rules, one row | whatsapp_number, address, hours, portrait_path, google_rating, cinematic_home, booking rules |
| `site_private_settings` | Settings the browser must never see, one row | default_meeting_url, payment_instructions, alert_emails |
| `services` | 5 vastu service types | slug, category, localized title, answer_first, body, SEO |
| `packages` | What can be booked | format, mode, price_paise, price_display, payment_rule, deposit_paise, duration, buffers, requires_floor_plan, bookable |
| `cities` | Local pages and city cards | slug, localities[], is_office, address, travel_note |
| `city_visits` | Trips ("Visiting Guwahati") | city_id, start_date, end_date, note |
| `availability_rules` | Weekly working hours | weekday, start_local, end_local, mode, optional city_visit_id |
| `availability_exceptions` | Blocks and extra hours | starts_at, ends_at, kind |
| `bookings` | Every booking or quote | ref (BV-2027-0001), status, slot, blocked range, customer fields, space fields, facing, plan_pending, money snapshot, manage_token_version, reminder times, utm |
| `booking_files` | Uploads and reports | kind, storage_path, mime, size (max 20 MB) |
| `booking_events` | Audit trail | from/to status, actor, note |
| `payments` | Money received: by hand now, Razorpay later | provider, amount, method, status, refunded, recorded_by |
| `payment_webhook_events` | Idempotency for webhooks | event_id |
| `daily_tips` | Tip of the day | tip_date or pool, localized body |
| `guides` | Articles, row per locale | translation_group, locale, slug, answer_first, body_md, status |
| `case_studies` | Before and after cases | client_permission required to publish |
| `testimonials` | Written reviews | client_permission required to show |
| `videos` | YouTube and Instagram | is_reel, featured |
| `faqs` | Questions by scope | scope, ref_id, localized Q and A |
| `enquiries` | Contact, quote, quiz, tool leads | source, payload, consent_at |
| `redirects` | URL changes | from_path, to_path |
| `rate_limits` | Request counters | key, window_start, hits |

### Database functions
All are closed to the public key and called only by the server.

- `create_booking_hold`: checks the package, length, notice, trip dates, blocks and phone limit, then books the slot.
- `set_booking_slot`: reschedules, or gives a quote its time.
- `change_booking_status`: every other status change, with a log entry.
- `record_manual_payment`, `record_manual_refund`: money handled outside the site.
- `hit_rate_limit`: returns false when a caller has made too many requests.
- `mark_payment_paid`: for Razorpay in phase 2.
- `is_staff()`, `is_admin()`: used by the access rules.

### Localized fields
Short fields are JSON objects: `{"en": "Home vastu", "bn": "...", "hi": "..."}`. Read with a helper `t(field, locale)` that falls back to `en`.

### Storage buckets
| Bucket | Access | Contents |
|---|---|---|
| `booking-uploads` | Private; signed upload and download URLs only; path `bookings/{booking_id}/{uuid}.{ext}` | Floor plans, photos, reports, zone overlays |
| `site-media` | Public read, staff write | Photos, covers, case study images, OG images |

### Views
- `public_busy_ranges`: busy time and mode only (no customer data), read by the server slot route with the secret key; closed to the public.

## 14. Security and privacy

- **Keys:** the Supabase secret key and the link-signing key live only in server env vars on Vercel; never in the browser. Use Supabase's new publishable and secret keys, not the old `anon` and `service_role` keys, which are being retired.
- **RLS:** on for every table (in schema). Anon can read only live or published content; bookings, payments, files and enquiries have no public access and are hidden from editors. Admins read them directly, but every change goes through the server.
- **Inputs:** zod validation on every route; Turnstile on booking, contact, quote and quiz; rate limits per IP.
- **Uploads:** allow-list of MIME types and extensions; size check on signed URL creation and in DB; filenames replaced with UUIDs; images re-encoded on display; files served only by signed URLs.
- **Payments (phase 2):** amounts from DB; checkout signature verified; webhook signature verified with the webhook secret; raw events stored.
- **Private links:** signed with a server key, checked in constant time, expire 30 days after the consultation (9.8).
- **Admin:** Supabase Auth with strong passwords and email OTP; `/admin` checked in the proxy file and again in every server action; audit trail for booking changes.
- **Headers:** CSP (allow YouTube-nocookie, Instagram embeds, Turnstile, GA), HSTS, X-Frame-Options DENY except needed embeds, Referrer-Policy strict-origin-when-cross-origin.
- **Privacy (DPDP Act 2023):** clear notice at the point of collection on the booking form (what, why, how long), consent checkbox for marketing kept separate and unticked, a way to ask for deletion (email in privacy policy), floor plans and photos deleted `upload_retention_days` after completion `{{TBD}}` by a monthly cron, data minimisation (no date of birth or other personal data unless he does astro-vastu).
- **Backups:** Supabase daily backups (check the plan); weekly export of bookings to CSV for Biprangshu.

## 15. SEO, local SEO, AEO and GEO

Win Silchar and the Barak Valley first, then the North-East, then online India. None of the competitors reviewed had schema markup, so this is an easy lead.

### 15.1 Titles and meta (examples)

| Page | Title | Meta description (draft) |
|---|---|---|
| Home | Vastu Consultant in Silchar \| Biprangshu Bhattacharjee | Vastu consultation for homes, offices, shops, factories and plots. Site visits in Silchar and the North-East, online across India. See packages and book online. |
| Home vastu | Home and Flat Vastu Consultation \| Biprangshu Bhattacharjee | {{draft per page}} |
| Online | Online Vastu Consultation from Your Floor Plan \| Biprangshu Bhattacharjee | |
| Pricing | Vastu Consultation Fees and Packages \| Biprangshu Bhattacharjee | |
| Silchar | Vastu Consultant in Silchar \| Home, Office and Plot Vastu | |
| Guwahati | Vastu Consultant in Guwahati \| Site Visits and Online | |

- Titles under 60 characters where possible; descriptions 140 to 160.
- No "best in India" or "No. 1" claims.
- Bengali and Hindi titles written natively, not machine-translated word for word (e.g. Bengali "বাস্তু পরামর্শ", Hindi "वास्तु सलाह" as keywords; final wording by a native speaker).

### 15.2 Structured data (JSON-LD)

| Page | Types |
|---|---|
| All pages | `WebSite` (home only), `BreadcrumbList` |
| Home, Silchar, contact | `ProfessionalService` (name, image, url, telephone, address, geo, openingHoursSpecification, areaServed list of cities, priceRange `{{TBD}}`, sameAs social and GBP) |
| About | `Person` (name, image, jobTitle "Vastu Consultant", worksFor the ProfessionalService, knowsLanguage, sameAs) |
| Service pages | `Service` (serviceType, provider, areaServed, offers with price and priceCurrency INR once set) |
| Pricing | `OfferCatalog` within the ProfessionalService |
| Local pages | `ProfessionalService` with that city in areaServed (no fake addresses for cities without an office) |
| FAQ and pages with FAQ | `FAQPage` |
| Guides | `Article` (author Person, datePublished, dateModified), `BreadcrumbList` |
| Videos | `VideoObject` (YouTube items with thumbnail, uploadDate, duration) |
| Reviews | `Review` only for reviews collected on the site, never copied Google reviews; no self-serving `AggregateRating` on the business itself |

Validate with Google's Rich Results Test and the Schema.org validator before launch.

### 15.3 Local SEO
- Google Business Profile: category "Professional services" or the closest vastu option offered, services list matching the site, booking link to `/book`, photos, weekly posts (tip of the day can be reused), Q&A seeded with real questions. Access `{{TBD}}`.
- Same name, address and phone everywhere (site, GBP, Justdial, Facebook, Instagram).
- Review request: after each completed booking, the admin "Ask for review" button opens WhatsApp with a message and the GBP review link.
- Local pages with real local detail (9.10). Each links to the GBP map for Silchar.
- Embed map on contact and Silchar pages (click-to-load to keep speed).

### 15.4 Multilingual SEO (phase 2)
- `hreflang` tags for en, bn, hi and `x-default` (en) only when the translated page exists.
- `<html lang>` set per locale; separate sitemaps per locale listed in a sitemap index.
- Translated slugs not needed; titles, headings and body are.

### 15.5 AEO (answer engines) and GEO (AI search)
- Every service, local page and guide opens with a 2 to 3 sentence direct answer (the `answer_first` field).
- Question-shaped H2s ("How much does a vastu consultation cost in Silchar?") with short answers.
- FAQ blocks with schema.
- Author box on guides (Biprangshu, with link to /about) and "last updated" dates.
- `robots.txt` allows search and AI crawlers: Googlebot, Bingbot, GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended. If the domain sits behind Cloudflare, turn off its AI-bot blocking (Astrokraft has it on today; don't repeat that).
- `/llms.txt` listing key pages with one-line descriptions (cheap; AI tools may ignore it).
- Clean HTML: content rendered on the server, not behind client-only JavaScript.

### 15.6 Technical SEO
- `sitemap.xml` generated from the DB (live pages only) with `lastmod`.
- Canonical tags on every page; `noindex` on book, booking links and admin.
- Open Graph and Twitter cards, with per-page OG images (`@vercel/og`: name, page title, photo).
- 301s from the redirects table via the proxy file (Next.js 16's new name for middleware).
- Breadcrumbs on all inner pages.
- Internal links: services ↔ packages ↔ cities ↔ guides.
- Submit to Google Search Console and Bing Webmaster Tools at launch.

## 16. Integrations

| Integration | Use | Phase | Needs |
|---|---|---|---|
| Razorpay | Checkout, webhooks, refunds, payment links | 2 | Razorpay account in Biprangshu's or his business's name (KYC is his), key id, key secret, webhook secret |
| Supabase | DB, auth, storage | 1 | Project (region: Mumbai `ap-south-1` recommended for speed and data location) |
| Resend (or SMTP) | Email | 1 | Verified sending domain (SPF, DKIM, DMARC) |
| WhatsApp click-to-chat | `wa.me` links | 1 | His WhatsApp Business number |
| Cloudflare Turnstile | Bot check | 1 | Site key, secret |
| Google Analytics 4, Search Console | Tracking, SEO | 1 | GA4 property, GSC verification |
| Google Business Profile | Local SEO, reviews link | 1 | Manager access for Habib |
| YouTube / Instagram embeds | Reels and videos | 1 to 2 | His channel and profile links |
| Google Maps embed | Office map | 1 | None for basic embed |
| Sentry | Errors | 1 | Project DSN |
| WhatsApp Business API | Automatic confirmations and reminders | 3 | Meta Business verification, approved templates, provider and budget `{{TBD}}` |
| Google Calendar API | Two-way sync | 3 | His Google account consent |
| Google Places API | Live rating and reviews count | 3 | API key and billing |

## 17. Analytics and tracking

GA4 with consent mode; events sent from one `track()` helper. Mark the starred events as key events (conversions).

| Event | When | Params |
|---|---|---|
| `whatsapp_click` ★ | Any WhatsApp link | intent, service, city, page, position (hero, bar, sticky, card, tip, footer) |
| `call_click` ★ | `tel:` link | page, position |
| `book_start` | First step of `/book` shown | package, source page |
| `book_step` | Each step completed | step number, package |
| `file_uploaded` | File upload done | kind, size bucket |
| `slot_selected` | Time picked | package, days ahead |
| `booking_confirmed` ★ | Booking confirmed | package, value in INR, facing chosen (yes or no) |
| `walk_start` | Visitor scrolls into A2 | level (full, light, still) |
| `walk_scene` | Each scene reached, once | scene |
| `walk_complete` | Part B reached by scrolling | level, seconds |
| `walk_skip` | "Skip the walk" used | scene |
| `direction_chosen` | Compass tapped | direction |
| `quote_requested` ★ | Quote form sent | service, city |
| `contact_submitted` ★ | Contact form sent | |
| `tip_whatsapp_click` | Tip card WhatsApp | tip id |
| `visit_strip_click` | Upcoming visit banner | city |
| `language_switch` | Language changed | from, to |
| `quiz_complete` (3) | Quiz finished | score band |
| `zone_tool_export` (3) | Tool export or attach | zones (8 or 16), attached |

Also:
- UTM parameters and landing page saved on the booking (`utm`, `landing_path`) so bookings can be traced to Google, GBP, Instagram or WhatsApp campaigns.
- GBP links use `?utm_source=google&utm_medium=organic&utm_campaign=gbp`.
- Admin dashboard shows bookings by source and by package for the last 30 days.
- Optional Microsoft Clarity for heatmaps (after consent).

## 18. Non-functional requirements

| Area | Requirement |
|---|---|
| Speed | Lighthouse mobile 90+ on service, pricing, book and city pages, 85+ on home; LCP under 2.5 s on 4G; CLS under 0.1; INP under 200 ms; JS on content pages under 150 KB compressed. The 3D file on home is extra: at most 150 KB compressed, loaded after the page is usable |
| 3D walk | 60 frames a second on a recent phone, never below 40 on a budget Android; limits in `EXPERIENCE.md` |
| Images | `next/image`, AVIF/WebP, explicit sizes, lazy below the fold |
| Embeds | YouTube, Instagram and Maps load on click only (facade) |
| Fonts | Self-hosted with `next/font`, subset per script, `font-display: swap` |
| Accessibility | WCAG 2.1 AA: contrast 4.5:1, focus states, labels on all form fields, keyboard-usable booking, alt text required in admin for images |
| Browsers | Last 2 versions of Chrome, Safari (iOS 15+), Firefox, Edge, Samsung Internet; Android Chrome on low-end phones |
| Mobile | Designed for 360px first; tap targets 44px+ |
| Reliability | Webhook handler idempotent; cron jobs safe to rerun; uptime monitoring (e.g. Better Stack free) on home and `/api/health` |
| Time | All business logic in Asia/Kolkata; DB stores UTC timestamptz |
| Localization | Indian number format; dates like "10 Jan 2027"; 12-hour clock with AM/PM in English |
| Security | Section 14 |
| Maintainability | TypeScript strict; Supabase types generated; migrations in repo; ESLint, Prettier; Playwright tests for booking happy path and slot-taken path |
| SEO hygiene | No broken links (CI check); sitemap valid; no indexable staging (staging on a protected Vercel preview) |

## 19. Build phases

`BUILD-PLAN.md` breaks phase 1 into steps with checks.

### Phase 1: Launch
- Pages: home, about, consultation hub, 5 service pages, pricing, book, booking link, areas, Silchar page (other city pages as their content is ready), online India page, reviews, FAQ, contact, 4 policies.
- Features: F-01 to F-03, F-04a, F-05 to F-10, F-14 carousel, F-20.
- Admin: every screen in section 12 except guides and case studies.
- SEO, analytics and tests as in sections 15, 17 and `BUILD-PLAN.md`.
- Exit check: one real booking made on a phone, rescheduled, paid by UPI, recorded, and refunded.

### Phase 2: Payments, languages and content
- Razorpay (F-04), balance links and quote payment links. Start his Razorpay account 2 to 3 weeks before; activation can take days and needs the policy pages live.
- Bengali and Hindi (F-11) for home, services, pricing, Silchar and FAQ first.
- Guides hub with 8 to 12 guides (F-12), tips archive, case studies (F-13), videos page, remaining city pages.

### Phase 3: Tools and automation
- Floor plan zone tool (F-16), vastu check quiz (F-15), sample report (F-18).
- WhatsApp Business API messages (F-17), Google Calendar sync (F-19), Google rating from Places API.

### Phase 4: Optional
- Courses, remedies shop, newsletter, if Biprangshu wants them.

## 20. Open questions and content needed from Biprangshu

Nothing here should be written or guessed for him; the site's trust depends on it being real.

### Identity and story
1. Exact spelling of his name and title he wants (Acharya, Vastu Consultant, other).
2. Brand name or logo, if any, besides his name.
3. Professional photos: portrait, at work on site, office.
4. His story: how he started, training, teachers or institutions, certificates.
5. Years of practice and number of consultations (only numbers he can back up).
6. Media coverage, talks, awards, with links.
7. Languages he consults in (Bengali, Hindi, Assamese, English).

### Services and method
8. Which services he offers (home, office, shop, factory, plot, online) and any he doesn't.
9. Does he do astro-vastu, or vastu only? (Decides whether we collect birth details at all.)
10. Do his remedies avoid demolition? His method in his own words.
11. What he checks for each space type, and what the written report contains.
12. 8-zone or 16-zone method, and the zone names he uses (for the zone tool, phase 3).

### Prices and rules
13. Packages, prices, durations, turnaround times.
14. Deposit or full payment for site visits; travel fees by city.
15. Is he GST-registered? Are prices inclusive of GST?
16. Reschedule, cancellation, refund and no-show rules.
17. Working days and hours for online calls and for visits; usual travel time inside Silchar.
18. Does he want instant booking for factories and large offices, or quotes only?
19. International clients: accept foreign cards (Razorpay setting) or INR only?

### Proof
20. Real testimonials with written permission (name, city, service).
21. Google Business Profile: does one exist? Manager access for Habib; review link.
22. 2 or 3 case studies with client permission (plans, what changed, client's words).
23. An anonymised sample report (phase 3).
24. YouTube, Instagram, Facebook links; existing reels.

### Business details
25. Office address, map pin, hours, phone, WhatsApp Business number, email.
26. Localities he serves in Silchar and each town; which cities he visits and how often.
27. Domain name (and whether he already owns one).
28. How he wants to be paid until Razorpay is live: UPI ID, before or after the consultation. Razorpay account for phase 2 (he opens it; KYC in his or his business's name).
29. How long to keep floor plans after a consultation (privacy policy).
30. Who answers WhatsApp and checks admin: him or an assistant? (An assistant who handles bookings needs an admin login, because editors can't see customers.)

### Settled by Habib or by default (change if you disagree)
31. Own slot engine, not Cal.com, so the phone limit, trips and travel time all work together.
32. Email through Resend.
33. Fresh admin panel built with shadcn/ui.
34. Two upcoming bookings per phone number.

## 21. Appendix

### A. WhatsApp message templates (English; Bengali and Hindi to be written and checked by a native speaker)

| Intent | Message |
|---|---|
| general | Hello Biprangshu ji, I would like to know about a vastu consultation. |
| service | Hello Biprangshu ji, I would like to book a {service} vastu consultation in {city}. |
| city | Hello Biprangshu ji, I am in {city} and would like a vastu consultation. |
| visit | Hello Biprangshu ji, I saw you are visiting {city} on {dates}. I would like to book a visit. |
| tip | Hello Biprangshu ji, about today's vastu tip: "{tip}". I have a question about my home. |
| package | Hello Biprangshu ji, I am interested in the {package} package. |
| booking | Hello Biprangshu ji, my booking reference is {ref}. I am sending my floor plan here. |
| reschedule | Hello Biprangshu ji, my booking reference is {ref}. I would like to change my slot. |
| review_request (admin to customer) | Thank you for your consultation. If it helped, a short Google review would mean a lot: {gbp_review_link} |

"ji" and the greeting style are `{{TBD: how he wants to be addressed}}`.

### B. Email templates
1. Booking confirmed (customer): ref, package, date and time IST, meeting link or address, price and how to pay, what to prepare, private link, WhatsApp link, .ics attachment.
2. Reminder day before / 2 hours before.
3. Phase 2, payment received after hold expired (customer): "We received your payment; we'll contact you to fix a new time or refund."
4. Quote sent (customer): amount, what's included, private link to pick a time.
5. Report ready (customer): link via manage page.
6. Booking cancelled / refunded (customer).
7. New booking, new quote request, new enquiry (admin).
8. Daily summary 8 AM IST (admin).

### C. Environment variables

Listed in `API.md`.

### D. Seed data
- Meeting link, payment instructions and alert emails in `site_private_settings`.
- Services: home, office-shop, factory, plot-new-construction, online.
- Cities: silchar (office), karimganj, hailakandi, guwahati, shillong, agartala, online-india.
- Packages: the six in 9.5, all `is_live = false` until prices arrive.
- FAQs: the draft questions in 9.13 with answers left empty and not live.

### E. Launch checklist
- [ ] No `{{TBD}}` visible on any live page
- [ ] Policies live and approved by Biprangshu
- [ ] Exit check in section 19 done on a real phone
- [ ] The walk checked on a budget Android and an iPhone, and with Reduce Motion on
- [ ] Email domain verified (SPF, DKIM, DMARC); test emails received
- [ ] Turnstile on all forms
- [ ] Availability rules entered; first two weeks of slots visible
- [ ] Schema validated on home, about, a service, pricing, Silchar, FAQ
- [ ] Sitemap and robots live; GSC and Bing verified; sitemap submitted
- [ ] GBP updated with website and booking link
- [ ] GA4 key events firing (tested in DebugView)
- [ ] Lighthouse mobile 90+ on key pages
- [ ] Cloudflare (if used) not blocking AI crawlers
- [ ] Admin accounts for Habib and Biprangshu; Biprangshu shown how to use it on his phone
- [ ] Backups confirmed

### F. Sources
- Competitor review Doc, Dec 25, 2026: https://claude.ai/artifact/Qapa6rrtL7Wxw7U1FsQT3a
- Reference sites Habib named: https://www.acharyalavbhushan.com/ and https://www.livevaastu.com/
- Other sites reviewed for that Doc: anantvastu.com, rajhkumarsingh.com, appliedvastu.com, mahavasturemedies.com, dhanbhumi.com, subhavaastu.com
