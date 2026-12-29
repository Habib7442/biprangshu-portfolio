# Biprangshu Bhattacharjee: vastu consultant website

A personal website for a vastu consultant in Silchar, Assam. The home page is a cinematic 3D walk through a house. Visitors book a consultation online. Biprangshu runs it from an admin panel on his phone.

## Read before you work

| Working on | Read |
|---|---|
| Any task | The matching step in `docs/BUILD-PLAN.md` |
| What a page or feature does | `docs/PRD.md` |
| Anything visible | `docs/DESIGN.md` |
| The home page walk | `docs/EXPERIENCE.md` |
| Routes, server actions, emails, jobs, env vars | `docs/API.md` |
| Data | `docs/schema.sql` |

If they disagree: `schema.sql` wins on data, `API.md` on routes, `DESIGN.md` on looks, `EXPERIENCE.md` on the walk, `PRD.md` on everything else. Say so when you find a conflict; don't pick quietly.

## Rules that must not be broken

1. **Never invent facts about Biprangshu.** No made-up prices, years, credentials, reviews, vastu advice or results. `{{TBD}}` in the docs means ask Habib. A section with no real content stays hidden.
2. **No `{{TBD}}`, sample price or placeholder on a live page.**
3. **Secret keys stay on the server.** Only names starting `NEXT_PUBLIC_` may reach the browser.
4. **Bookings change only through the database functions** in `schema.sql`, called from the server.
5. **Check the role inside every admin action**, not only in the proxy file. Editors never see customer data.
6. **Booking works without the 3D walk.** No page depends on WebGL.
7. **three.js loads only on the home page**, after the page is usable.
8. **No online payment in phase 1.** Don't add Razorpay code yet.
9. **Never log** private booking links, tokens, phone numbers, addresses or file links.

## Stack

Next.js (App Router, version 16 or newer), TypeScript strict, Tailwind CSS, Supabase, Resend, Cloudflare Turnstile, Vercel. shadcn/ui in admin only. three.js used directly: no React Three Fiber, GSAP or smooth-scroll library.

Check current documentation before using these, because they changed recently:
- Next.js 16: `proxy.ts` replaces `middleware.ts`; `revalidateTag` takes a second argument; `updateTag` is for server actions.
- Supabase: publishable and secret keys replace `anon` and `service_role`.
- Vercel: Schedules is replacing Cron Jobs.

## Folders

```
app/(site)/        public pages
app/(booking)/     /book and /booking/[token]
app/admin/         admin panel
app/api/           routes in API.md
components/ui/     shared site components, one per item in DESIGN.md
components/admin/  admin only
walk/              the 3D walk; nothing outside imports it except the home page loader
lib/house/plan.ts  the one set of house measurements, used by both the 2D drawing and the 3D walk
lib/booking/       slots, private links, booking calls
lib/db/            Supabase clients (browser, server, secret) and generated types
lib/email/         templates and sending
lib/content/       reading public content, localized text helper
messages/          fixed interface text, one file per language
supabase/migrations/
tests/unit/  tests/e2e/
```

## Code style

- Server components by default. `"use client"` only where someone taps, types or scrolls.
- Validate every input with zod on the server, even if the browser checked it.
- Money is whole paise. Times are UTC in the database and Asia/Kolkata in all rules and text.
- Use design tokens by name. No raw hex values outside the token file.
- All visible fixed text comes from `messages/`, so Bengali and Hindi can be added later.
- Small files with one job. Comments explain why, not what.
- Reuse what exists before adding a component or a package. Ask before adding a package that isn't in the stack.

## How to work

1. Do one step of the build plan at a time. Read its docs, look at the existing code, then give a short plan.
2. Build it. Don't change unrelated files.
3. Run type check, lint, unit tests and build. Run the end-to-end tests if booking or admin changed.
4. Look at what you built at 360px and 1280px wide.
5. Report what changed, what you tested, and what is still open. Never say a check passed if you didn't run it.
6. If behaviour changed, update the matching doc in the same step.

Stop and ask Habib before: changing the database after launch, deleting data, spending money, sending real emails to customers, or deploying to the live domain.
