# Build plan: phase 1

Ten steps, in order. Finish and check one before starting the next. The site can launch after step 8 with the still home page; step 9 adds the walk.

## Before starting

Habib sets up: GitHub repo, Vercel project, Supabase project (Mumbai region), Resend account and domain, Turnstile keys, GA4, Sentry. A separate Supabase project for testing, so tests never touch real bookings.

Needed from Biprangshu, and the step that waits for it:

| Needed | Blocks |
|---|---|
| Packages, prices, lengths, what's included | Launch |
| Working hours, travel time, how he wants to be paid | Launch |
| Refund, reschedule and no-show rules | Launch |
| WhatsApp number, phone, email, office address, domain | Launch |
| Portrait and 3 to 6 photos | Step 9 and launch |
| His story, method, languages, real credentials | Launch |
| Reviews with written permission | Not blocking; the section stays hidden |

## 1. Foundation
Project, folders and tools as in `CLAUDE.md`; tokens, fonts and base styles from `DESIGN.md`; header, footer, sticky phone bar, WhatsApp link builder; text files ready for three languages; automatic checks on every push.

**Done when:** a test page shows every colour and text style, including Bengali and Hindi samples; the header and footer work at 360px and 1280px; type check, lint, tests and build pass.

## 2. Database
`schema.sql` as the first migration, generated types, seed data (`PRD.md` appendix D), the three Supabase clients.

**Done when:** the migration runs on a real Supabase project; with the public key you can read live content and nothing else, and can't call any booking function; an editor login sees no bookings.

## 3. Components
Everything in `DESIGN.md` section 5, with all states, on a development-only page. The 2D plan and compass read `lib/house/plan.ts`.

**Done when:** every component works by keyboard and at 360px; the compass turns the short way round and announces the direction.

## 4. Public pages
All phase 1 pages in `PRD.md` section 9. The home page in its still version. Content from the database, refreshed when admin saves. SEO: titles, structured data, sitemap, robots, share images, redirects.

**Done when:** sections without content are hidden; structured data passes Google's Rich Results Test; Lighthouse mobile is 90+ on home, pricing, a service page and Silchar; no page needs JavaScript to be read.

## 5. Booking
`/book`, slot finder, `/booking/[token]`, uploads, quote request, contact form, following `API.md`.

**Done when:** the booking tests below pass, and Habib has booked, uploaded, rescheduled and cancelled on his own phone.

## 6. Emails and jobs
Every email and job in `API.md` sections 5 and 6.

**Done when:** each email reads well on a phone in Gmail; running a job twice sends nothing twice; a failed email shows on the booking.

## 7. Admin
Every phase 1 screen in `PRD.md` section 12.

**Done when:** Biprangshu can, on his phone and without help, see today's bookings, open a floor plan, block a day, record a payment and add a trip; an editor can't reach any customer page by typing its address.

## 8. Ready to launch
Analytics with consent, error reports, security headers, policy pages, accessibility pass, uptime check.

**Done when:** the launch checklist in `PRD.md` appendix E is complete, except the lines about the walk. The site can go live here.

## 9. The walk
`EXPERIENCE.md`, in this order:
1. Loader, three levels, tuning view, and the house in shot 1 matching the 2D drawing.
2. Shot 2. **Stop here and show Habib on a phone.** If this moment isn't beautiful and smooth, fix it before going on.
3. Shot 3 with the real portrait.
4. Shots 4 and 5.
5. Shot 6, then still pictures from the walk for service and city pages and share images.

**Done when:** the list in `EXPERIENCE.md` section 10 is complete.

## 10. Launch
Real content in, sample data out, Google Search Console and Business Profile linked, exit check in `PRD.md` section 19.

**Done when:** Biprangshu has approved every page and the exit check passes on the live domain.

---

## Tests

Unit tests with Vitest, end-to-end with Playwright at 360px and 1280px, database tests against the test project.

### Must always pass

| Area | Test |
|---|---|
| Slots | Weekly rules, blocks for one mode, extra hours, travel buffers, notice, days ahead, trip dates, a slot near midnight India time |
| Booking | Full booking with a file; the private link opens; emails queued |
| Two at once | Two people confirm the same time together; exactly one succeeds and the other sees "just booked" with their details kept |
| Limits | Third booking from one phone number refused; sixth try in 10 minutes refused |
| Wrong input | Missing address for on-site, bad phone number, file too large, wrong file type with a changed ending |
| Changes | Reschedule once, second refused, refused inside the cutoff; cancelling frees the time |
| Private link | Changed token, old version and expired link all give the same page |
| Payments | Same form sent twice counts once; refund can't exceed the payment |
| Roles | Visitor, editor and admin tried against every admin page and action |
| Privacy | No token, phone number or address in GA4, Sentry or logs |
| Home | Loads and books with 3D blocked, with Reduce Motion on, and with JavaScript off (reading only) |

### By hand before launch
Budget Android on mobile data, iPhone, laptop. Screen reader through one full booking. Text at 200%.
