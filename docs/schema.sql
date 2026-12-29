-- Biprangshu vastu site: Supabase schema (Postgres 15+)
-- Version 1.1. Run as the first migration in a new Supabase project.
-- Razorpay comes in a later phase. Its tables and functions are here, locked, and unused until then.
-- Money is stored in paise (integer). Times are timestamptz; the business time zone is Asia/Kolkata.

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type app_role as enum ('admin', 'editor');
create type consult_mode as enum ('online', 'onsite');
create type package_format as enum ('quick_call', 'online_review', 'onsite_local', 'onsite_outstation', 'plot_new_build', 'commercial_quote');
create type price_display as enum ('fixed', 'from', 'on_request');
create type payment_rule as enum ('full', 'deposit', 'none');
create type property_type as enum ('flat', 'independent_house', 'office', 'shop', 'factory_warehouse', 'plot', 'other');
create type facing_dir as enum ('n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw', 'unknown');
create type booking_status as enum (
  'pending_payment',  -- slot held, waiting for Razorpay
  'confirmed',        -- paid (or no payment needed) and slot booked
  'quote_requested',  -- commercial or large job, no slot yet
  'quoted',           -- admin sent a quote
  'completed',
  'cancelled',
  'expired',          -- hold ran out without payment
  'no_show',
  'refunded'
);
create type file_kind as enum ('floor_plan', 'photo', 'report', 'zone_overlay', 'other');
create type payment_status as enum ('created', 'attempted', 'paid', 'failed', 'refunded', 'partially_refunded');
create type content_status as enum ('draft', 'published');
create type space_category as enum ('home', 'office', 'shop', 'factory', 'plot', 'general');
create type exception_kind as enum ('block', 'extra');
create type review_source as enum ('site', 'google', 'whatsapp', 'other');
create type video_platform as enum ('youtube', 'instagram');
create type faq_scope as enum ('global', 'service', 'package', 'city', 'booking');
create type enquiry_source as enum ('contact_form', 'quiz', 'tool', 'callback');

-- ---------- Helpers ----------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- Admin users (rows link to Supabase auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role app_role not null default 'editor',   -- editor = public content only, never customer data
  created_at timestamptz not null default now()
);

create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid());
$$;
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Settings (single row) ----------
create table site_settings (
  id smallint primary key default 1 check (id = 1),
  display_name text not null default '{{TBD}}',
  title_prefix text,                       -- e.g. Acharya / Vastu Consultant, as he wants
  phone text,
  whatsapp_number text,                    -- digits with country code, no plus, e.g. 91XXXXXXXXXX
  email text,
  office_address jsonb,                    -- {street, locality, city, region, postal_code, country}
  geo jsonb,                               -- {lat, lng}
  opening_hours jsonb,                     -- [{day:'Mo', opens:'10:00', closes:'18:00'}]
  social_links jsonb not null default '{}', -- {youtube, instagram, facebook, google_business}
  hold_minutes int not null default 15,
  min_notice_hours int not null default 12,
  max_days_ahead int not null default 45,
  reschedule_cutoff_hours int not null default 24,
  free_reschedules int not null default 1,
  slot_step_minutes int not null default 30,
  max_upcoming_per_phone int not null default 2, -- stops one person filling the calendar
  portrait_path text,                      -- his photo in site-media, shown in the shuttered window
  cinematic_home boolean not null default true, -- off switch for the 3D walk; the still version shows instead
  google_rating numeric(2,1) check (google_rating between 1 and 5), -- typed in by an admin
  google_review_count int check (google_review_count >= 0),
  google_review_url text,
  gst_note jsonb,                          -- localized text, e.g. {"en":"Prices include GST"}
  upload_retention_days int,               -- {{TBD}} how long floor plans are kept after completion
  updated_at timestamptz not null default now()
);
insert into site_settings (id) values (1);

-- Settings that must never reach the browser. site_settings is public, this is not.
create table site_private_settings (
  id smallint primary key default 1 check (id = 1),
  default_meeting_url text,                -- his fixed Meet or Zoom room, used if a booking has none
  payment_instructions jsonb,              -- localized text for the confirmation email, e.g. how to pay by UPI
  alert_emails text[] not null default '{}',
  updated_at timestamptz not null default now()
);
insert into site_private_settings (id) values (1);

-- ---------- Catalogue ----------
create table services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,               -- home, office-shop, factory, plot-new-construction, online
  category space_category not null,
  title jsonb not null,                    -- {"en": "...", "bn": "...", "hi": "..."}
  summary jsonb not null default '{}',
  answer_first jsonb not null default '{}',-- 2 to 3 sentence direct answer at the top of the page
  body jsonb not null default '{}',        -- localized markdown
  icon text,
  sort int not null default 0,
  is_live boolean not null default false,
  seo_title jsonb not null default '{}',
  seo_description jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  service_id uuid references services(id) on delete set null,
  format package_format not null,
  mode consult_mode not null,
  name jsonb not null,
  description jsonb not null default '{}',
  inclusions jsonb not null default '{}',  -- {"en": ["...", "..."]}
  duration_minutes int,                    -- call or visit length; null for quotes
  buffer_before_minutes int not null default 0,
  buffer_after_minutes int not null default 0,  -- travel time for on-site visits
  price_paise int check (price_paise is null or price_paise >= 0),
  price_display price_display not null default 'on_request',
  payment_rule payment_rule not null default 'none', -- 'none' until Razorpay is live; then 'full' or 'deposit'
  deposit_paise int check (deposit_paise is null or deposit_paise >= 0),
  turnaround_days int,                     -- days until written report
  requires_floor_plan boolean not null default false,
  bookable boolean not null default true,  -- false means "request a quote"
  sort int not null default 0,
  is_live boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint price_needed check (price_display = 'on_request' or price_paise is not null),
  constraint deposit_needed check (payment_rule <> 'deposit' or deposit_paise is not null)
);

create table cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,               -- silchar, karimganj, hailakandi, guwahati, shillong, agartala, online-india
  name jsonb not null,
  localities text[] not null default '{}',
  is_office boolean not null default false,
  address jsonb,
  geo jsonb,
  intro jsonb not null default '{}',
  body jsonb not null default '{}',
  travel_note jsonb not null default '{}', -- travel fee or visit rules
  sort int not null default 0,
  is_live boolean not null default false,
  seo_title jsonb not null default '{}',
  seo_description jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table city_visits (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references cities(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  note jsonb not null default '{}',        -- "Visiting Guwahati, Jan 10 to 12"
  is_live boolean not null default false,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

-- ---------- Availability ----------
create table availability_rules (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_local time not null,
  end_local time not null,
  mode consult_mode not null,
  city_visit_id uuid references city_visits(id) on delete cascade, -- rules that apply only during a trip
  valid_from date,
  valid_to date,
  check (end_local > start_local)
);

create table availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind exception_kind not null default 'block',
  mode consult_mode,                       -- null = both
  reason text,
  check (ends_at > starts_at)
);

-- ---------- Bookings ----------
create sequence booking_ref_seq;

create table bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('BV-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(nextval('booking_ref_seq')::text, 4, '0')),
  package_id uuid not null references packages(id),
  city_visit_id uuid references city_visits(id),
  status booking_status not null,
  mode consult_mode not null,
  starts_at timestamptz,
  ends_at timestamptz,
  blocked tstzrange,                       -- starts/ends plus buffers; set by create_booking_hold()
  hold_expires_at timestamptz,
  -- customer
  customer_name text not null,
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'), -- E.164, normalised by the server
  whatsapp_number text check (whatsapp_number is null or whatsapp_number ~ '^\+[1-9][0-9]{7,14}$'),
  email text not null,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'bn', 'hi')),
  property_type property_type not null,
  city text not null,
  city_id uuid references cities(id),
  site_address text,                       -- on-site only
  facing facing_dir not null default 'unknown',
  concerns text,
  about_family_or_business text,
  other_notes text,
  terms_accepted_at timestamptz not null,
  marketing_opt_in boolean not null default false,
  -- money snapshot
  price_paise int,
  amount_due_paise int not null default 0, -- due online at booking; 0 while payment_rule is 'none'
  amount_paid_paise int not null default 0 check (amount_paid_paise >= 0), -- net of refunds
  quote_paise int,
  -- delivery
  meeting_url text,
  admin_notes text,
  reschedule_count int not null default 0,
  plan_pending boolean not null default false, -- customer will send the floor plan later
  manage_token_version int not null default 1, -- part of the signed manage link; add 1 to cancel old links
  reminder_day_sent_at timestamptz,
  reminder_2h_sent_at timestamptz,
  report_sent_at timestamptz,
  utm jsonb not null default '{}',
  landing_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint slot_pair check ((starts_at is null) = (ends_at is null)),
  constraint slot_order check (ends_at is null or ends_at > starts_at),
  constraint slot_needed check (status in ('quote_requested', 'quoted', 'cancelled', 'expired') or starts_at is not null),
  constraint onsite_address check (mode = 'online' or site_address is not null or status in ('quote_requested', 'quoted', 'cancelled', 'expired')),
  -- one person, one calendar: active bookings can never overlap
  constraint no_double_booking exclude using gist (blocked with &&) where (status in ('pending_payment', 'confirmed'))
);
create index bookings_status_idx on bookings (status, starts_at);
create index bookings_phone_idx on bookings (phone, starts_at);
create index bookings_hold_idx on bookings (hold_expires_at) where status = 'pending_payment';

create table booking_files (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  kind file_kind not null,
  storage_path text not null unique,       -- bucket booking-uploads (private)
  original_name text,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes <= 20 * 1024 * 1024),
  uploaded_by text not null check (uploaded_by in ('customer', 'staff')),
  created_at timestamptz not null default now()
);

create table booking_events (
  id bigserial primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  from_status booking_status,
  to_status booking_status,
  note text,
  actor text not null,                     -- 'customer', 'system', 'webhook', or a staff user id
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  provider text not null default 'razorpay' check (provider in ('manual', 'razorpay')),
  request_id uuid unique,                  -- sent by the admin form so a double tap records one payment
  recorded_by uuid references profiles(id) on delete set null,
  received_at timestamptz,
  note text,
  razorpay_order_id text unique,           -- Checkout orders; for Payment Links it is filled from the webhook
  razorpay_payment_link_id text unique,    -- quotes and deposit balances sent as Payment Links
  razorpay_payment_id text unique,
  amount_paise int not null check (amount_paise > 0),
  purpose text not null default 'booking' check (purpose in ('booking', 'deposit', 'balance', 'quote')),
  status payment_status not null default 'created',
  method text,
  refunded_paise int not null default 0,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint refund_within_payment check (refunded_paise between 0 and amount_paise),
  constraint has_reference check (provider = 'manual' or razorpay_order_id is not null or razorpay_payment_link_id is not null)
);

create table payment_webhook_events (
  event_id text primary key,               -- Razorpay x-razorpay-event-id header, for idempotency
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz                 -- skip a repeated event ONLY when this is set
);

-- Simple counter for rate limits, so no extra service is needed.
create table rate_limits (
  key text not null,                       -- e.g. 'booking:<hashed ip>'
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);
create or replace function hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_hits int;
begin
  insert into rate_limits (key, window_start)
  values (p_key, to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds))
  on conflict (key, window_start) do update set hits = rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits <= p_limit; -- false = refuse the request
end $$;

-- Refuses a time that a block covers. The exclusion constraint covers other bookings.
create or replace function assert_slot_open(p_range tstzrange, p_mode consult_mode)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from availability_exceptions e
              where e.kind = 'block' and (e.mode is null or e.mode = p_mode)
                and tstzrange(e.starts_at, e.ends_at, '[)') && p_range) then
    raise exception 'slot_taken';
  end if;
end $$;

-- Book a slot atomically. Called only from the server (secret key).
-- The server creates the booking id first, because the manage link is signed from it.
-- The server must also check the weekly availability rules; this function checks everything else.
create or replace function create_booking_hold(p_booking jsonb, p_starts timestamptz, p_ends timestamptz)
returns bookings language plpgsql security definer set search_path = public as $$
declare
  v_pkg packages;
  v_set site_settings;
  v_visit city_visits;
  v_visit_id uuid := nullif(p_booking->>'city_visit_id', '')::uuid;
  v_blocked tstzrange;
  v_row bookings;
begin
  -- clear stale holds first so they don't block the slot
  update bookings set status = 'expired', updated_at = now()
   where status = 'pending_payment' and hold_expires_at < now();

  select * into v_pkg from packages where id = (p_booking->>'package_id')::uuid and is_live and bookable;
  if not found or v_pkg.duration_minutes is null then raise exception 'package_not_bookable'; end if;
  select * into v_set from site_settings where id = 1;

  if p_ends <> p_starts + make_interval(mins => v_pkg.duration_minutes)
     or p_starts < now() + make_interval(hours => v_set.min_notice_hours) then
    raise exception 'slot_invalid';
  end if;
  if v_visit_id is null then
    if p_starts > now() + make_interval(days => v_set.max_days_ahead + 1) then raise exception 'slot_invalid'; end if;
  else
    select * into v_visit from city_visits where id = v_visit_id and is_live;
    if not found or v_pkg.mode <> 'onsite'
       or (p_starts at time zone 'Asia/Kolkata')::date not between v_visit.start_date and v_visit.end_date then
      raise exception 'slot_invalid';
    end if;
  end if;

  v_blocked := tstzrange(p_starts - make_interval(mins => v_pkg.buffer_before_minutes),
                         p_ends + make_interval(mins => v_pkg.buffer_after_minutes), '[)');
  perform assert_slot_open(v_blocked, v_pkg.mode);

  -- one phone number at a time, so two quick requests can't both pass the count
  perform pg_advisory_xact_lock(hashtext(p_booking->>'phone'));
  if (select count(*) from bookings where phone = p_booking->>'phone'
        and status in ('pending_payment', 'confirmed') and starts_at > now()) >= v_set.max_upcoming_per_phone then
    raise exception 'too_many_bookings';
  end if;

  insert into bookings (
    id, package_id, city_visit_id, status, mode, starts_at, ends_at, blocked, hold_expires_at,
    customer_name, phone, whatsapp_number, email, preferred_language, property_type, city, city_id,
    site_address, facing, concerns, about_family_or_business, other_notes, plan_pending,
    terms_accepted_at, marketing_opt_in, price_paise, amount_due_paise, utm, landing_path)
  values (
    coalesce(nullif(p_booking->>'id', '')::uuid, gen_random_uuid()), v_pkg.id, v_visit_id,
    case when v_pkg.payment_rule = 'none' then 'confirmed' else 'pending_payment' end::booking_status,
    v_pkg.mode, p_starts, p_ends, v_blocked,
    case when v_pkg.payment_rule = 'none' then null else now() + make_interval(mins => v_set.hold_minutes) end,
    p_booking->>'customer_name', p_booking->>'phone', p_booking->>'whatsapp_number', p_booking->>'email',
    coalesce(p_booking->>'preferred_language', 'en'), (p_booking->>'property_type')::property_type,
    p_booking->>'city', nullif(p_booking->>'city_id', '')::uuid, p_booking->>'site_address',
    coalesce(p_booking->>'facing', 'unknown')::facing_dir, p_booking->>'concerns',
    p_booking->>'about_family_or_business', p_booking->>'other_notes',
    coalesce((p_booking->>'plan_pending')::boolean, false),
    now(), coalesce((p_booking->>'marketing_opt_in')::boolean, false),
    v_pkg.price_paise,
    case v_pkg.payment_rule when 'full' then coalesce(v_pkg.price_paise, 0) when 'deposit' then v_pkg.deposit_paise else 0 end,
    coalesce(p_booking->'utm', '{}'::jsonb), p_booking->>'landing_path')
  returning * into v_row;

  insert into booking_events (booking_id, to_status, actor, note) values (v_row.id, v_row.status, 'customer', 'created');
  return v_row;
exception when exclusion_violation then
  raise exception 'slot_taken';
end $$;

-- Give a booking a new time: customer reschedule, admin move, or a slot for a quote.
create or replace function set_booking_slot(p_booking_id uuid, p_starts timestamptz, p_actor text, p_by_customer boolean, p_duration_minutes int default null)
returns bookings language plpgsql security definer set search_path = public as $$
declare v_old bookings; v_pkg packages; v_set site_settings; v_mins int; v_blocked tstzrange; v_row bookings;
begin
  select * into v_old from bookings where id = p_booking_id for update;
  if not found then raise exception 'booking_not_found'; end if;
  if v_old.status not in ('confirmed', 'quoted') and (p_by_customer or v_old.status <> 'quote_requested') then
    raise exception 'wrong_status';
  end if;
  select * into v_pkg from packages where id = v_old.package_id;
  select * into v_set from site_settings where id = 1;

  if p_by_customer then
    if v_old.status = 'confirmed' then
      if v_old.starts_at < now() + make_interval(hours => v_set.reschedule_cutoff_hours) then raise exception 'reschedule_too_late'; end if;
      if v_old.reschedule_count >= v_set.free_reschedules then raise exception 'reschedule_limit'; end if;
    end if;
    if p_starts < now() + make_interval(hours => v_set.min_notice_hours) then raise exception 'slot_invalid'; end if;
  end if;

  v_mins := coalesce(case when p_by_customer then null else p_duration_minutes end,
                     (extract(epoch from (v_old.ends_at - v_old.starts_at)) / 60)::int, v_pkg.duration_minutes);
  if v_mins is null then raise exception 'duration_needed'; end if;
  v_blocked := tstzrange(p_starts - make_interval(mins => v_pkg.buffer_before_minutes),
                         p_starts + make_interval(mins => v_mins + v_pkg.buffer_after_minutes), '[)');
  perform assert_slot_open(v_blocked, v_old.mode);

  update bookings set starts_at = p_starts, ends_at = p_starts + make_interval(mins => v_mins), blocked = v_blocked,
    status = 'confirmed', reminder_day_sent_at = null, reminder_2h_sent_at = null,
    reschedule_count = reschedule_count + case when p_by_customer and v_old.status = 'confirmed' then 1 else 0 end
   where id = p_booking_id returning * into v_row;
  insert into booking_events (booking_id, from_status, to_status, actor, note)
  values (v_row.id, v_old.status, v_row.status, p_actor, 'time set to ' || to_char(p_starts at time zone 'Asia/Kolkata', 'DD Mon YYYY HH24:MI') || ' IST');
  return v_row;
exception when exclusion_violation then
  raise exception 'slot_taken';
end $$;

-- Every other status change goes through here, so it is always logged.
create or replace function change_booking_status(p_booking_id uuid, p_to booking_status, p_actor text, p_note text default null)
returns bookings language plpgsql security definer set search_path = public as $$
declare v_from booking_status; v_row bookings;
begin
  select status into v_from from bookings where id = p_booking_id for update;
  if not found then raise exception 'booking_not_found'; end if;
  if not ((v_from = 'confirmed' and p_to in ('completed', 'no_show', 'cancelled'))
       or (v_from = 'quote_requested' and p_to in ('quoted', 'cancelled'))
       or (v_from in ('quoted', 'pending_payment') and p_to = 'cancelled')
       or (v_from in ('completed', 'no_show') and p_to = 'confirmed')) then
    raise exception 'wrong_status';
  end if;
  update bookings set status = p_to, hold_expires_at = null where id = p_booking_id returning * into v_row;
  insert into booking_events (booking_id, from_status, to_status, actor, note) values (p_booking_id, v_from, p_to, p_actor, p_note);
  return v_row;
exception when exclusion_violation then
  raise exception 'slot_taken';
end $$;

-- Record money received by UPI, cash or bank transfer.
create or replace function record_manual_payment(p_booking_id uuid, p_request_id uuid, p_amount int, p_method text, p_received_at timestamptz, p_staff uuid, p_note text default null)
returns bookings language plpgsql security definer set search_path = public as $$
declare v_row bookings;
begin
  if not exists (select 1 from profiles where id = p_staff and role = 'admin') then raise exception 'not_admin'; end if;
  if p_method not in ('upi', 'cash', 'bank_transfer', 'other') then raise exception 'bad_method'; end if;
  select * into v_row from bookings where id = p_booking_id for update;
  if not found then raise exception 'booking_not_found'; end if;
  insert into payments (booking_id, provider, request_id, amount_paise, status, method, received_at, recorded_by, note)
  values (p_booking_id, 'manual', p_request_id, p_amount, 'paid', p_method, coalesce(p_received_at, now()), p_staff, p_note)
  on conflict (request_id) do nothing;
  if not found then return v_row; end if; -- same form sent twice
  update bookings set amount_paid_paise = amount_paid_paise + p_amount where id = p_booking_id returning * into v_row;
  insert into booking_events (booking_id, actor, note) values (p_booking_id, p_staff::text, 'payment recorded: ' || p_amount || ' paise by ' || p_method);
  return v_row;
end $$;

-- Record money given back by hand, or undo a payment entered by mistake.
create or replace function record_manual_refund(p_payment_id uuid, p_amount int, p_staff uuid, p_note text)
returns bookings language plpgsql security definer set search_path = public as $$
declare v_pay payments; v_from booking_status; v_row bookings;
begin
  if not exists (select 1 from profiles where id = p_staff and role = 'admin') then raise exception 'not_admin'; end if;
  select * into v_pay from payments where id = p_payment_id and provider = 'manual' for update;
  if not found then raise exception 'payment_not_found'; end if;
  if p_amount <= 0 or v_pay.refunded_paise + p_amount > v_pay.amount_paise then raise exception 'bad_amount'; end if;
  update payments set refunded_paise = refunded_paise + p_amount,
    status = case when refunded_paise + p_amount = amount_paise then 'refunded' else 'partially_refunded' end::payment_status
   where id = p_payment_id;
  select status into v_from from bookings where id = v_pay.booking_id for update;
  update bookings set amount_paid_paise = amount_paid_paise - p_amount,
    status = case when status = 'cancelled' and amount_paid_paise = p_amount then 'refunded' else status end
   where id = v_pay.booking_id returning * into v_row;
  insert into booking_events (booking_id, from_status, to_status, actor, note)
  values (v_row.id, v_from, v_row.status, p_staff::text, 'refund recorded: ' || p_amount || ' paise. ' || coalesce(p_note, ''));
  return v_row;
end $$;

-- LATER PHASE. Mark a booking paid. Called by the Razorpay webhook handler after signature check.
create or replace function mark_payment_paid(p_order_id text, p_payment_id text, p_amount int, p_method text, p_raw jsonb)
returns bookings language plpgsql security definer set search_path = public as $$
declare v_pay payments; v_row bookings;
begin
  select * into v_pay from payments where razorpay_order_id = p_order_id for update;
  if not found then raise exception 'unknown_order'; end if;
  if v_pay.status = 'paid' then
    select * into v_row from bookings where id = v_pay.booking_id; return v_row; -- already done
  end if;
  if p_amount <> v_pay.amount_paise then raise exception 'amount_mismatch'; end if;

  update payments set status = 'paid', razorpay_payment_id = p_payment_id, method = p_method, raw = p_raw, updated_at = now()
   where id = v_pay.id;

  update bookings set
    amount_paid_paise = amount_paid_paise + p_amount,
    -- a quote paid before a slot is picked stays 'quoted' (paid) until the customer picks a time
    status = case when status in ('pending_payment', 'expired') then 'confirmed'
                  when status = 'quoted' and starts_at is not null then 'confirmed'
                  else status end,
    hold_expires_at = null, updated_at = now()
   where id = v_pay.booking_id
  returning * into v_row;

  insert into booking_events (booking_id, to_status, actor, note) values (v_row.id, v_row.status, 'webhook', 'payment ' || p_payment_id);
  return v_row;
exception when exclusion_violation then
  -- the hold expired and someone else took the slot: keep the money, flag for refund or a new slot
  update payments set status = 'paid', razorpay_payment_id = p_payment_id, method = p_method, raw = p_raw, updated_at = now() where id = v_pay.id;
  update bookings set amount_paid_paise = amount_paid_paise + p_amount, admin_notes = coalesce(admin_notes || E'\n', '') || 'PAID AFTER HOLD EXPIRED: slot was taken, offer new slot or refund', updated_at = now()
   where id = v_pay.booking_id returning * into v_row;
  insert into booking_events (booking_id, actor, note) values (v_row.id, 'webhook', 'paid after slot taken');
  return v_row;
end $$;

-- ---------- Content ----------
create table daily_tips (
  id uuid primary key default gen_random_uuid(),
  tip_date date unique,                    -- null = in the pool, shown when no tip is set for the day
  category space_category not null default 'general',
  body jsonb not null,                     -- {"en": "...", "bn": "..."}
  is_live boolean not null default false,
  created_at timestamptz not null default now()
);

create table guides (
  id uuid primary key default gen_random_uuid(),
  translation_group uuid not null default gen_random_uuid(), -- same value across en/bn/hi versions (hreflang)
  locale text not null check (locale in ('en', 'bn', 'hi')),
  slug text not null,
  category space_category not null,
  facing facing_dir,
  title text not null,
  answer_first text,                       -- direct answer shown first
  excerpt text,
  body_md text not null default '',
  cover_path text,
  status content_status not null default 'draft',
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (locale, slug),
  unique (translation_group, locale)
);

create table case_studies (
  id uuid primary key default gen_random_uuid(),
  translation_group uuid not null default gen_random_uuid(),
  locale text not null check (locale in ('en', 'bn', 'hi')),
  slug text not null,
  category space_category not null,
  city_id uuid references cities(id),
  title text not null,
  problem text,
  what_changed text,
  outcome text,                            -- only what the client agreed to, no promises
  before_image_path text,
  after_image_path text,
  client_permission boolean not null default false,
  status content_status not null default 'draft',
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (locale, slug),
  unique (translation_group, locale),
  constraint permission_before_publish check (status = 'draft' or client_permission)
);

create table testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_city text,
  service_id uuid references services(id) on delete set null,
  city_id uuid references cities(id) on delete set null,
  body jsonb not null,
  rating smallint check (rating between 1 and 5),
  source review_source not null default 'site',
  source_url text,
  client_permission boolean not null default false,
  featured boolean not null default false,
  sort int not null default 0,
  is_live boolean not null default false,
  created_at timestamptz not null default now(),
  constraint permission_before_live check (not is_live or client_permission)
);

create table videos (
  id uuid primary key default gen_random_uuid(),
  platform video_platform not null,
  url text not null unique,
  external_id text,
  title jsonb not null default '{}',
  description jsonb not null default '{}',
  thumbnail_path text,
  duration_seconds int,
  upload_date date,
  is_reel boolean not null default false,  -- shows in the homepage reels carousel
  featured boolean not null default false,
  sort int not null default 0,
  is_live boolean not null default false
);

create table faqs (
  id uuid primary key default gen_random_uuid(),
  scope faq_scope not null default 'global',
  ref_id uuid,                             -- service, package or city id when scope needs one
  question jsonb not null,
  answer jsonb not null,
  sort int not null default 0,
  is_live boolean not null default false
);

create table enquiries (
  id uuid primary key default gen_random_uuid(),
  source enquiry_source not null,
  name text,
  phone text,
  email text,
  city text,
  message text,
  payload jsonb not null default '{}',     -- quiz answers and score, tool data
  consent_at timestamptz,
  handled boolean not null default false,
  utm jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table redirects (
  id uuid primary key default gen_random_uuid(),
  from_path text not null unique,
  to_path text not null,
  permanent boolean not null default true
);

-- updated_at triggers
create trigger t_settings before update on site_settings for each row execute function set_updated_at();
create trigger t_private_settings before update on site_private_settings for each row execute function set_updated_at();
create trigger t_services before update on services for each row execute function set_updated_at();
create trigger t_packages before update on packages for each row execute function set_updated_at();
create trigger t_cities before update on cities for each row execute function set_updated_at();
create trigger t_bookings before update on bookings for each row execute function set_updated_at();
create trigger t_payments before update on payments for each row execute function set_updated_at();
create trigger t_guides before update on guides for each row execute function set_updated_at();
create trigger t_cases before update on case_studies for each row execute function set_updated_at();

-- ---------- Row level security ----------
-- Public pages read through the anon key: only live or published rows.
-- Bookings, payments, files, enquiries: no anon access at all; the server uses the secret key.
alter table profiles enable row level security;
alter table site_settings enable row level security;
alter table site_private_settings enable row level security;
alter table rate_limits enable row level security;
alter table services enable row level security;
alter table packages enable row level security;
alter table cities enable row level security;
alter table city_visits enable row level security;
alter table availability_rules enable row level security;
alter table availability_exceptions enable row level security;
alter table bookings enable row level security;
alter table booking_files enable row level security;
alter table booking_events enable row level security;
alter table payments enable row level security;
alter table payment_webhook_events enable row level security;
alter table daily_tips enable row level security;
alter table guides enable row level security;
alter table case_studies enable row level security;
alter table testimonials enable row level security;
alter table videos enable row level security;
alter table faqs enable row level security;
alter table enquiries enable row level security;
alter table redirects enable row level security;

create policy public_read on site_settings for select using (true);
create policy public_read on services for select using (is_live or is_staff());
create policy public_read on packages for select using (is_live or is_staff());
create policy public_read on cities for select using (is_live or is_staff());
create policy public_read on city_visits for select using ((is_live and end_date >= (now() at time zone 'Asia/Kolkata')::date) or is_staff());
create policy public_read on daily_tips for select using (is_live or is_staff());
create policy public_read on guides for select using (status = 'published' or is_staff());
create policy public_read on case_studies for select using (status = 'published' or is_staff());
create policy public_read on testimonials for select using (is_live or is_staff());
create policy public_read on videos for select using (is_live or is_staff());
create policy public_read on faqs for select using (is_live or is_staff());
create policy public_read on redirects for select using (true);

-- Editors manage public content only. Admins also see customers, money, settings and users.
-- Admins read bookings directly, but every change goes through the server and the functions above.
create policy staff_write on services for all using (is_staff()) with check (is_staff());
create policy staff_write on cities for all using (is_staff()) with check (is_staff());
create policy admin_write on city_visits for all using (is_admin()) with check (is_admin());
create policy staff_write on daily_tips for all using (is_staff()) with check (is_staff());
create policy staff_write on guides for all using (is_staff()) with check (is_staff());
create policy staff_write on case_studies for all using (is_staff()) with check (is_staff());
create policy staff_write on testimonials for all using (is_staff()) with check (is_staff());
create policy staff_write on videos for all using (is_staff()) with check (is_staff());
create policy staff_write on faqs for all using (is_staff()) with check (is_staff());
create policy admin_read on bookings for select using (is_admin());
create policy admin_read on booking_files for select using (is_admin());
create policy admin_read on booking_events for select using (is_admin());
create policy admin_all on enquiries for all using (is_admin()) with check (is_admin());
create policy admin_write on availability_rules for all using (is_admin()) with check (is_admin());
create policy admin_write on availability_exceptions for all using (is_admin()) with check (is_admin());
create policy admin_write on packages for all using (is_admin()) with check (is_admin());
create policy admin_write on site_settings for update using (is_admin()) with check (is_admin());
create policy admin_all on site_private_settings for all using (is_admin()) with check (is_admin());
create policy admin_write on redirects for all using (is_admin()) with check (is_admin());
create policy admin_read on payments for select using (is_admin());
create policy self_read on profiles for select using (id = auth.uid() or is_admin());
create policy admin_write on profiles for all using (is_admin()) with check (is_admin());

-- The slot finder reads busy ranges only, never customer data. mode null = busy for both modes.
create or replace view public_busy_ranges with (security_barrier = true) as
  select blocked, null::consult_mode as mode from bookings
  where status in ('pending_payment', 'confirmed') and upper(blocked) > now()
  union all
  select tstzrange(starts_at, ends_at, '[)'), mode from availability_exceptions
  where kind = 'block' and ends_at > now();

-- ---------- Grants ----------
-- Written out in full so nothing depends on a project's default grants. RLS still applies on top.
grant usage on schema public to anon, authenticated, service_role;
revoke all on all tables in schema public from public, anon, authenticated;
grant select on site_settings, services, packages, cities, city_visits, daily_tips, guides, case_studies,
  testimonials, videos, faqs, redirects to anon, authenticated;
grant insert, update, delete on services, packages, cities, city_visits, daily_tips, guides, case_studies,
  testimonials, videos, faqs, redirects to authenticated;
grant update on site_settings to authenticated;
grant select, insert, update, delete on profiles, enquiries, availability_rules, availability_exceptions to authenticated;
grant select, update on site_private_settings to authenticated;
grant select on bookings, booking_files, booking_events, payments to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Functions are open to everyone by default in Postgres. Close all that change data.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('hit_rate_limit', 'assert_slot_open', 'create_booking_hold',
              'set_booking_slot', 'change_booking_status', 'record_manual_payment', 'record_manual_refund', 'mark_payment_paid')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit) values
  ('booking-uploads', 'booking-uploads', false, 20971520),
  ('site-media', 'site-media', true, 10485760)
on conflict (id) do nothing;
-- booking-uploads has no policy: only signed links made by the server can reach it.
create policy site_media_staff_insert on storage.objects for insert to authenticated with check (bucket_id = 'site-media' and public.is_staff());
create policy site_media_staff_update on storage.objects for update to authenticated using (bucket_id = 'site-media' and public.is_staff()) with check (bucket_id = 'site-media' and public.is_staff());
create policy site_media_staff_delete on storage.objects for delete to authenticated using (bucket_id = 'site-media' and public.is_staff());
create policy site_media_staff_read on storage.objects for select to authenticated using (bucket_id = 'site-media' and public.is_staff());
