# Routes, server actions, emails and jobs

All booking logic runs on the server. Data rules and functions are in `schema.sql`.

## 1. Common rules

- JSON in and out. Validate with zod. Refuse unknown fields.
- Success: `{ "ok": true, "data": { } }`. Failure: `{ "ok": false, "error": { "code": "slot_taken", "message": "…", "fields": { } } }`. `message` is safe to show the visitor; `fields` maps field names to messages.
- Never return database messages. Log them with a request id, without personal details.
- Times are ISO 8601 with a time zone. Money is whole paise.
- Phone numbers are turned into `+91…` form before saving. A bare 10-digit number is treated as Indian.
- Rate limits use `hit_rate_limit`. The key uses a salted hash of the visitor's IP address, never the address itself.

| Code | Status | Shown to the visitor |
|---|---|---|
| `invalid_input` | 400 | The message for each field |
| `bot_check_failed` | 400 | We couldn't confirm you're a person. Please try again. |
| `link_invalid` | 404 | This link doesn't work any more. Message us on WhatsApp with your booking number. |
| `slot_taken` | 409 | That time was just booked. Please pick another. |
| `slot_invalid` | 409 | That time isn't available. Please pick another. |
| `package_not_bookable` | 409 | This package can't be booked online right now. |
| `too_many_bookings` | 409 | You already have two bookings. Message us on WhatsApp to add another. |
| `reschedule_too_late` | 409 | It's too close to your consultation to change it here. Message us on WhatsApp. |
| `reschedule_limit` | 409 | You've already changed this booking. Message us on WhatsApp to change it again. |
| `wrong_status` | 409 | This booking can't be changed any more. |
| `rate_limited` | 429 | Too many tries. Please wait a few minutes. |
| `server_error` | 500 | Something went wrong on our side. Your details are still here. Try again. |

"You already have two bookings" uses the number from `max_upcoming_per_phone`.

## 2. Private booking link

`/booking/{token}`, where token is `base64url(booking id) + "." + base64url(HMAC-SHA256(secret, "booking:" + id + ":" + manage_token_version))`.

To check it: read the id, load the booking, compute the signature again with the stored version, compare in constant time. Refuse it 30 days after `ends_at`, or 30 days after the last update if there is no time set. All failures return the same `link_invalid`.

The secret is `BOOKING_LINK_SECRET`, at least 32 random bytes. Changing it breaks every link already sent.

## 3. Public routes

### `GET /api/slots`
Free times for a package.

- **Query:** `package` (slug), `from` and `to` (dates, at most 31 days apart), `visit` (id, optional).
- **Returns:** `{ timezone: "Asia/Kolkata", days: [{ date: "2027-01-12", slots: ["2027-01-12T10:00:00+05:30"] }] }`. Include days with no slots, as empty lists.
- **Limit:** 60 a minute. Not cached.

How to work out slots, in India time:
1. Load the package. Stop if it isn't live, bookable or has no length.
2. For each day, take the weekly rules for that weekday and the package's mode, within `valid_from` and `valid_to`. With a visit, use only that visit's rules and dates; without one, ignore visit rules.
3. Add `extra` exceptions that match the mode or have none.
4. Step through each window every `slot_step_minutes`. Keep a start if the whole consultation ends inside the window. Buffers may go past it.
5. Remove starts inside `min_notice_hours` or, without a visit, beyond `max_days_ahead`.
6. Add the buffers and remove any start that overlaps `public_busy_ranges`, where the mode is empty or matches.
7. Remove repeats and sort.

### `POST /api/bookings`
- **Body:** `package_slug`, `starts_at`, `visit_id?`, `customer_name` (2 to 80), `phone`, `whatsapp_number?`, `email`, `preferred_language`, `property_type`, `city` (2 to 80), `city_id?`, `site_address` (needed for on-site, 10 to 300), `facing`, `concerns?` (1000), `about_family_or_business?` (1000), `other_notes?` (1000), `plan_later` (true or false), `terms_accepted` (must be true), `marketing_opt_in`, `utm`, `landing_path`, `files: [{ name, mime_type, size_bytes, kind }]` (up to 10), `turnstile_token`.
- **Steps:** validate, rate limit, Turnstile, run the slot check above for that start, create the id, call `create_booking_hold`, make the token, make signed upload URLs, send emails after the response.
- **Returns 201:** `{ ref, status, link, uploads: [{ file_index, path, signed_url }] }`.
- **Errors:** all of the booking codes above.
- **Limit:** 5 in 10 minutes.
- If the package needs a floor plan and none is attached, `plan_later` must be true. `plan_pending` starts true until a floor plan is registered.

### `POST /api/booking/[token]/files`
Two uses, chosen by `action`:
- `sign`: `files` as above. Returns signed upload URLs. At most 20 files per booking in total.
- `register`: `paths`. The server checks each file really exists under this booking, reads its size and first bytes to confirm the type, saves a `booking_files` row and clears `plan_pending` if a floor plan arrived. Files that fail are deleted and reported.

Allowed: PDF, JPG, PNG, WEBP, HEIC, DWG, up to 20 MB each. Stored as `bookings/{booking_id}/{uuid}.{ext}`; the original name is kept only as text. DWG has no reliable MIME type, so check the ending and the first bytes (`AC10`).

### `GET /api/booking/[token]`
Returns only what the page shows: ref, status, package name, mode, times, address or meeting link, price, paid, files (name, type, 5-minute link), `plan_pending`, and what the customer may still do (`can_reschedule`, `can_cancel`, `can_pick_slot`). Never admin notes. The meeting link falls back to `default_meeting_url` and shows only while the booking is confirmed.

### `POST /api/booking/[token]`
- `{ action: "set_slot", starts_at }`: reschedule, or pick a time for a quote. Same slot check, then `set_booking_slot` as customer.
- `{ action: "cancel", reason? }`: refused once the consultation has started. Calls `change_booking_status`.
- Limit for all token routes: 30 a minute.

### `POST /api/quotes`
As `/api/bookings` without `starts_at`; the package must be `on_request` or not bookable. Saves a booking with status `quote_requested` and an event. 5 in 10 minutes.

### `POST /api/enquiries`
`source`, `name`, `phone` or `email` (at least one), `city?`, `message` (10 to 2000), `consent` (must be true), `turnstile_token`. 5 in 10 minutes.

### `GET /api/health`
Returns 200 if the database answers. No details.

## 4. Admin server actions

Every action checks the signed-in user and role first, validates input, then refreshes the public pages it affects.

| Action | Role | Does |
|---|---|---|
| Content: create, edit, order, publish | Editor or admin | Services, cities, tips, guides, case studies, testimonials, videos, FAQs. A testimonial or case study can't go live without permission ticked |
| Packages, city visits, availability, blocks, redirects | Admin | Save directly |
| Public settings, private settings | Admin | Private settings never go to a public page's cache |
| `set_booking_slot` | Admin | Move, or give a quote its time and length |
| `change_booking_status` | Admin | Complete, no-show, cancel, send quote |
| `record_manual_payment` | Admin | Form creates the `request_id` once when it opens |
| `record_manual_refund` | Admin | Amount and a reason |
| Update meeting link, admin notes | Admin | Only these two fields; writes an event |
| Upload report | Admin | Same upload steps, kind `report`; emails the customer; sets `report_sent_at` |
| Cancel old private links | Admin | Adds 1 to `manage_token_version` |
| Users: invite, change role, remove | Admin | The last admin can't be removed or made an editor |

## 5. Emails

Sent with Resend. Texts are listed in `PRD.md` appendix B. Customer emails use `preferred_language` once translations exist.

| Email | When |
|---|---|
| Booking confirmed + admin alert | After the booking is saved |
| Quote requested (admin) | After the quote request |
| Quote sent | Admin sends it |
| Time changed, cancelled | After the change, to customer and admin |
| Reminder, day before | Confirmed, starts 20 to 28 hours from now, `reminder_day_sent_at` empty |
| Reminder, 2 hours before | Online only, starts 1 to 2.5 hours from now, `reminder_2h_sent_at` empty |
| Report ready | Admin uploads it |
| New enquiry (admin) | After the form |
| Daily summary (admin) | Around 8 AM India time, if there are bookings that day |

Set the "sent" time only after Resend accepts the email. Give Resend an idempotency key made from the booking id, email type and start time. A failed email writes an event on the booking, so Biprangshu sees it and can call.

## 6. Scheduled jobs

Each route needs the header `Authorization: Bearer {CRON_SECRET}` and is safe to run twice.

| Route | Runs | Does |
|---|---|---|
| `/api/jobs/reminders` | Every 30 minutes | Both reminders |
| `/api/jobs/daily-summary` | 02:30 UTC (8 AM India) | Admin summary |
| `/api/jobs/cleanup` | Daily, 21:00 UTC | Deletes uploads never registered after 24 hours, `rate_limits` rows older than 2 days, and customer files older than `upload_retention_days` after completion. Skips the last one if that setting is empty |

Vercel is replacing Cron Jobs with Schedules, so use whichever its documentation recommends at build time. Running every 30 minutes needs a paid plan.

## 7. When something fails

| Fails | What happens |
|---|---|
| Database | Public pages keep showing their last saved version. Booking says "We can't take bookings right now" with the WhatsApp button |
| Turnstile won't load | Same message with WhatsApp. Never skip the check |
| File upload | Booking stands, `plan_pending` stays on, visitor can retry or send it on WhatsApp |
| Email | Booking stands, event logged, private link shown on screen |
| 3D file | Still version of the home page |
| WhatsApp not installed | `wa.me` opens WhatsApp Web. The phone number is also shown as text |

## 8. Environment variables

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
BOOKING_LINK_SECRET=
RATE_LIMIT_SALT=
RESEND_API_KEY=
EMAIL_FROM=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
NEXT_PUBLIC_GA4_ID=
SENTRY_DSN=
CRON_SECRET=
```

Admin alert addresses are in `site_private_settings`, so Biprangshu can change them himself.

## 9. Phase 2: Razorpay (do not build yet)

- New routes: `/api/payments/verify`, `/api/webhooks/razorpay`, and a job every 5 minutes that expires old holds.
- The order amount comes from `amount_due_paise` in the database, never from the browser.
- Webhook order: check the signature on the raw body; insert the event id; if it exists **and `processed_at` is set**, return 200 and stop; otherwise process it, set `processed_at`, return 200. If processing fails, return 500 so Razorpay tries again.
- A payment for a cancelled booking is recorded and flagged to the admin for a refund. `mark_payment_paid` doesn't flag this yet, so add it.
- `mark_payment_paid` handles paying twice, wrong amounts and late payments. Test it again before going live.
