-- Run this in Supabase SQL Editor
-- Creates/updates the table for app registrations (patient / nutritionist)

create extension if not exists citext;
create extension if not exists pgcrypto;

insert into storage.buckets (id, name, public)
values ('profile-images', 'profile-images', true)
on conflict (id) do nothing;

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  email citext not null unique,
  password_hash text,
  user_type text not null check (user_type in ('patient', 'nutritionist')),
  photo_url text,
  age integer,
  gender text,
  address text,
  phone text,
  patient_insurance text,
  dietary_preferences text,
  diseases text,
  search_goal text,
  degree text,
  specialty text,
  services_offered text[],
  accepts_insurance boolean,
  insurance_options text[],
  consultation_price numeric,
  latitude double precision,
  longitude double precision,
  push_token text,
  created_at timestamptz not null default now()
);

-- Safe migration for projects that already have app_users table
alter table public.app_users add column if not exists age integer;
alter table public.app_users add column if not exists auth_user_id uuid references auth.users(id) on delete cascade;
alter table public.app_users add column if not exists photo_url text;
alter table public.app_users add column if not exists gender text;
alter table public.app_users add column if not exists address text;
alter table public.app_users add column if not exists phone text;
alter table public.app_users add column if not exists patient_insurance text;
alter table public.app_users add column if not exists dietary_preferences text;
alter table public.app_users add column if not exists diseases text;
alter table public.app_users add column if not exists search_goal text;
alter table public.app_users add column if not exists degree text;
alter table public.app_users add column if not exists specialty text;
alter table public.app_users add column if not exists services_offered text[];
alter table public.app_users add column if not exists accepts_insurance boolean;
alter table public.app_users add column if not exists insurance_options text[];
alter table public.app_users add column if not exists consultation_price numeric;
alter table public.app_users add column if not exists latitude double precision;
alter table public.app_users add column if not exists longitude double precision;
alter table public.app_users add column if not exists push_token text;
alter table public.app_users add column if not exists nutritionist_goals text[];
alter table public.app_users alter column password_hash drop not null;
-- Fix: ensure nutritionist_goals allows null (may have been created with NOT NULL by mistake)
alter table public.app_users alter column nutritionist_goals drop not null;

create index if not exists idx_app_users_lat_lng on public.app_users (latitude, longitude);
create unique index if not exists uq_app_users_auth_user_id
  on public.app_users (auth_user_id)
  where auth_user_id is not null;

create table if not exists public.insurance_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

insert into public.insurance_providers (name)
values
  ('OSDE'),
  ('Swiss Medical'),
  ('Medife'),
  ('Galeno'),
  ('Sancor Salud'),
  ('Solo particular')
on conflict (name) do nothing;

create table if not exists public.match_invitations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index if not exists idx_match_invitations_nutritionist_status
  on public.match_invitations (nutritionist_id, status);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists uq_conversations_pair
  on public.conversations (patient_id, nutritionist_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.app_users(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at);

create table if not exists public.nutritionist_availability (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  location_name text,
  location_address text,
  location_latitude double precision,
  location_longitude double precision,
  is_booked boolean not null default false,
  appointment_id uuid,
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_nutritionist_availability_time_order'
      and conrelid = 'public.nutritionist_availability'::regclass
  ) then
    alter table public.nutritionist_availability
      add constraint chk_nutritionist_availability_time_order
      check (end_time > start_time);
  end if;
end $$;

alter table public.nutritionist_availability add column if not exists location_name text;
alter table public.nutritionist_availability add column if not exists location_address text;
alter table public.nutritionist_availability add column if not exists location_latitude double precision;
alter table public.nutritionist_availability add column if not exists location_longitude double precision;

create index if not exists idx_nutritionist_availability_nutri_time
  on public.nutritionist_availability (nutritionist_id, start_time);

create table if not exists public.nutritionist_availability_templates (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  name text not null,
  start_time text not null,
  end_time text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  repeat_mode text not null check (repeat_mode in ('none', 'weekdays', 'custom')),
  repeat_weeks integer not null default 4 check (repeat_weeks between 1 and 12),
  custom_weekdays integer[] not null default '{}',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_availability_templates_nutritionist
  on public.nutritionist_availability_templates (nutritionist_id, created_at desc);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  slot_id uuid not null unique references public.nutritionist_availability(id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'rescheduled', 'completed', 'confirmed')),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_appointments_time_order'
      and conrelid = 'public.appointments'::regclass
  ) then
    alter table public.appointments
      add constraint chk_appointments_time_order
      check (end_time > start_time);
  end if;
end $$;

create index if not exists idx_appointments_patient_time
  on public.appointments (patient_id, start_time);

create index if not exists idx_appointments_nutritionist_time
  on public.appointments (nutritionist_id, start_time);

-- Unified log entries (food / activity / water)
create table if not exists public.log_entries (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  entry_type text not null check (entry_type in ('food', 'activity', 'water', 'medication')),
  entry_date date not null,
  -- food fields
  meal_type text check (meal_type in ('desayuno', 'almuerzo', 'merienda', 'colacion', 'cena', 'snack')),
  food_description text,
  photo_url text,
  -- nutrition fields (OpenFoodFacts)
  calories numeric(8,2),
  protein_g numeric(6,2),
  carbs_g numeric(6,2),
  fat_g numeric(6,2),
  fiber_g numeric(6,2),
  serving_size text,
  off_product_id text,
  -- activity fields
  activity_type text,
  duration_minutes integer,
  intensity text check (intensity in ('leve', 'moderada', 'intensa')),
  -- water fields
  amount_ml integer,
  -- medication fields
  medication_name text,
  medication_dose text,
  medication_time text,
  -- shared
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_log_entries_patient_date
  on public.log_entries (patient_id, entry_date desc);

-- Log entry comments (nutritionist feedback on any log entry)
create table if not exists public.log_entry_comments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  entry_id uuid references public.log_entries(id) on delete cascade,
  entry_date date,
  comment_type text not null check (comment_type in ('entry', 'day', 'general')),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_log_entry_comments_patient
  on public.log_entry_comments (patient_id, entry_date desc);

create table if not exists public.nutritionist_ratings (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  patient_id uuid not null references public.app_users(id) on delete cascade,
  score integer not null check (score between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_nutritionist_ratings_pair
  on public.nutritionist_ratings (nutritionist_id, patient_id);

create index if not exists idx_nutritionist_ratings_nutritionist
  on public.nutritionist_ratings (nutritionist_id, updated_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  type text not null,
  title text not null,
  message text not null,
  scheduled_for timestamptz not null,
  delivered_at timestamptz,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_schedule
  on public.notifications (user_id, scheduled_for);

create table if not exists public.clinical_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  diagnosis text,
  allergies text,
  objectives text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_clinical_records_pair
  on public.clinical_records (patient_id, nutritionist_id);

create table if not exists public.patient_anamnesis (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  motivo_consulta text,
  antecedentes_personales text,
  medicamentos text,
  antecedentes_familiares text,
  alergias_intolerancias text,
  restricciones_alimentarias text,
  comidas_por_dia text,
  consume_agua text,
  consume_alcohol text,
  consume_tabaco text,
  actividad_fisica text,
  horas_sueno text,
  nivel_estres text,
  peso_actual numeric,
  talla numeric,
  peso_deseado numeric,
  objetivo_tratamiento text,
  observaciones_paciente text,
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_patient_anamnesis_pair
  on public.patient_anamnesis (patient_id, nutritionist_id);

create index if not exists idx_patient_anamnesis_patient_requested
  on public.patient_anamnesis (patient_id, requested_at desc);

create table if not exists public.product_feedback_reports (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  category text not null check (category in ('improvement', 'bug', 'feature')),
  title text not null,
  description text not null,
  app_section text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'planned', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_product_feedback_nutritionist_created
  on public.product_feedback_reports (nutritionist_id, created_at desc);

create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  title text not null,
  content text not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_nutrition_plans_patient_created
  on public.nutrition_plans (patient_id, created_at desc);

create table if not exists public.nutrition_plan_versions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.nutrition_plans(id) on delete cascade,
  version_number integer not null,
  title text not null,
  content text not null,
  source text not null default 'manual',
  model text,
  prompt text,
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists uq_nutrition_plan_versions_plan_version
  on public.nutrition_plan_versions (plan_id, version_number);

create index if not exists idx_nutrition_plan_versions_plan_created
  on public.nutrition_plan_versions (plan_id, created_at desc);

create table if not exists public.nutrition_recipes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  title text not null,
  ingredients text not null,
  instructions text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_nutrition_recipes_patient_created
  on public.nutrition_recipes (patient_id, created_at desc);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  name text not null,
  quantity numeric not null default 0,
  unit text not null default 'unidad',
  min_quantity numeric not null default 0,
  category text,
  provider text,
  expires_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.inventory_items add column if not exists category text;
alter table public.inventory_items add column if not exists provider text;
alter table public.inventory_items add column if not exists expires_at date;

create index if not exists idx_inventory_items_nutritionist
  on public.inventory_items (nutritionist_id, name);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  movement_type text not null check (movement_type in ('initial', 'entry', 'exit', 'adjustment')),
  quantity numeric not null check (quantity > 0),
  delta_quantity numeric not null,
  previous_quantity numeric not null default 0,
  new_quantity numeric not null default 0,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_movements_item_created
  on public.inventory_movements (item_id, created_at desc);

create index if not exists idx_inventory_movements_nutritionist_created
  on public.inventory_movements (nutritionist_id, created_at desc);

create table if not exists public.appointment_payments (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  amount numeric not null,
  provider text not null default 'mercadopago',
  external_preference_id text,
  external_payment_id text,
  checkout_url text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointment_payments_appointment
  on public.appointment_payments (appointment_id, created_at desc);

create table if not exists public.nutritionist_expenses (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  title text not null,
  category text,
  amount numeric not null check (amount > 0),
  expense_date date not null,
  payment_method text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_nutritionist_expenses_owner_date
  on public.nutritionist_expenses (nutritionist_id, expense_date desc);

create table if not exists public.nutritionist_subscriptions (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null unique references public.app_users(id) on delete cascade,
  plan_key text not null default 'free' check (plan_key in ('free', 'pro', 'elite')),
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled', 'trialing')),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'yearly')),
  patient_limit_override integer check (patient_limit_override is null or patient_limit_override > 0),
  started_at timestamptz not null default now(),
  renews_at timestamptz,
  canceled_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_nutritionist_subscriptions_status
  on public.nutritionist_subscriptions (status, plan_key);

create table if not exists public.nutritionist_reminder_settings (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null unique references public.app_users(id) on delete cascade,
  delivery_channel text not null default 'both' check (delivery_channel in ('none', 'email', 'whatsapp', 'both')),
  template_key text not null default 'classic' check (template_key in ('classic', 'vino', 'midnight')),
  accent_color text not null default '#0EA5A4',
  background_color text not null default '#ECFEFF',
  text_color text not null default '#0F172A',
  cancellation_notice text not null default 'Si no podés asistir, cancelá o reprogramá con anticipación para cuidar la agenda.',
  matricula text null,
  logo_option text null check (logo_option in ('none', 'mascot', 'custom')),
  logo_data text null,
  logo_size text null check (logo_size in ('sm', 'md', 'lg')),
  logo_position text null check (logo_position in ('bottom-right', 'bottom-left', 'top-right', 'top-left')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.app_users is 'App accounts for NutriMatch users';
comment on column public.app_users.user_type is 'Allowed values: patient or nutritionist';
comment on column public.app_users.photo_url is 'Profile image URL';
comment on column public.app_users.patient_insurance is 'Patient insurance/prepaga option';
comment on column public.app_users.insurance_options is 'Array of insurance/prepaga options for nutritionists';
comment on column public.app_users.services_offered is 'Array of services offered by nutritionists';
comment on column public.app_users.latitude is 'Geocoded latitude from address';
comment on column public.app_users.longitude is 'Geocoded longitude from address';
comment on table public.insurance_providers is 'Catalog of supported insurance/prepaga options';
comment on table public.match_invitations is 'Invitations from patients to nutritionists';
comment on table public.conversations is 'Conversation rooms created after invitation acceptance';
comment on table public.messages is 'Conversation messages';
comment on table public.nutritionist_availability is 'Availability blocks created by nutritionists';
comment on column public.nutritionist_availability.location_name is 'Name/label of where the nutritionist attends for that slot';
comment on column public.nutritionist_availability.location_address is 'Address of slot location';
comment on table public.nutritionist_availability_templates is 'Reusable weekly availability templates per nutritionist';
comment on table public.appointments is 'Scheduled appointments between patient and nutritionist';
comment on table public.nutritionist_ratings is 'Patient ratings and reviews for nutritionists';
comment on table public.notifications is 'In-app notifications and reminders';
comment on table public.clinical_records is 'Electronic health record per patient/nutritionist pair';
comment on table public.patient_anamnesis is 'Anamnesis request and response per patient/nutritionist pair';
comment on table public.product_feedback_reports is 'Suggestions/bugs/features submitted by nutritionists about the app';
comment on table public.nutrition_plans is 'Nutrition plans created by nutritionists for patients';
comment on table public.nutrition_plan_versions is 'Version history for nutrition plans';
comment on table public.nutrition_recipes is 'Recipes shared by nutritionists with patients';
comment on table public.inventory_items is 'Nutritionist supplies/inventory management';
comment on column public.inventory_items.category is 'Optional inventory category (e.g. suplementos, descartables)';
comment on column public.inventory_items.provider is 'Preferred supplier for this item';
comment on column public.inventory_items.expires_at is 'Expiration date, if applicable';
comment on table public.inventory_movements is 'Stock movement history (initial, entry, exit, adjustment)';
comment on table public.appointment_payments is 'Appointment payments and MercadoPago checkout tracking';
comment on table public.nutritionist_expenses is 'Manual expense tracking for nutritionists (rent, supplies, etc.)';
comment on table public.nutritionist_subscriptions is 'Subscription state per nutritionist (plan, status, billing cycle and overrides)';
comment on table public.nutritionist_reminder_settings is 'Reminder channel + card design configuration used when a patient books an appointment';

-- ─── Consultorio Rooms ────────────────────────────────────────────────────────

create table if not exists public.consultorio_rooms (
  id            uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  title         text not null,
  neighborhood  text,
  address       text not null,
  description   text,
  price_per_module numeric(12,2),
  price_per_day    numeric(12,2),
  price_per_week   numeric(12,2),
  price_per_month  numeric(12,2),
  modules_per_day  integer,
  module_hours     numeric(4,1),
  available_from   date,
  available_to     date,
  photos           text[] not null default '{}',
  amenities        text[] not null default '{}',
  status           text not null default 'available' check (status in ('available','rented','paused')),
  purpose          text not null default 'rental' check (purpose in ('rental','own_use')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Migration: add purpose column to existing tables
alter table public.consultorio_rooms add column if not exists purpose text not null default 'rental' check (purpose in ('rental','own_use'));
-- Migration: add price_per_month column
alter table public.consultorio_rooms add column if not exists price_per_month numeric(12,2);

create table if not exists public.consultorio_room_reservations (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references public.consultorio_rooms(id) on delete cascade,
  renter_id   uuid not null references public.app_users(id) on delete cascade,
  period      text not null check (period in ('modulo','day','week')),
  message     text,
  status      text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_consultorio_rooms_nutritionist on public.consultorio_rooms(nutritionist_id);
create index if not exists idx_consultorio_rooms_status on public.consultorio_rooms(status);
create index if not exists idx_consultorio_reservations_room on public.consultorio_room_reservations(room_id);
create index if not exists idx_consultorio_reservations_renter on public.consultorio_room_reservations(renter_id);

comment on table public.consultorio_rooms is 'Consulting rooms published for rent by nutritionists';
comment on table public.consultorio_room_reservations is 'Reservation requests for consultorio rooms';

-- ─── Consultorio Favorites ────────────────────────────────────────────────────

create table if not exists public.consultorio_room_favorites (
  user_id    uuid not null references public.app_users(id) on delete cascade,
  room_id    uuid not null references public.consultorio_rooms(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, room_id)
);

create index if not exists idx_consultorio_favorites_user on public.consultorio_room_favorites(user_id);

-- ─── Consultorio Reviews ──────────────────────────────────────────────────────

create table if not exists public.consultorio_room_reviews (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references public.consultorio_rooms(id) on delete cascade,
  reviewer_id uuid not null references public.app_users(id) on delete cascade,
  rating      integer not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  unique (room_id, reviewer_id)
);

create index if not exists idx_consultorio_reviews_room on public.consultorio_room_reviews(room_id);

comment on table public.consultorio_room_favorites is 'User favorites/bookmarks for consultorio rooms';
comment on table public.consultorio_room_reviews is 'Ratings and reviews for consultorio rooms after rental';

-- ─── Nutritionist Manual Incomes ─────────────────────────────────────────────

create table if not exists public.nutritionist_manual_incomes (
  id              uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  title           text not null,
  category        text,
  amount          numeric(12,2) not null check (amount > 0),
  income_date     date not null,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists idx_nutritionist_manual_incomes_nutri on public.nutritionist_manual_incomes(nutritionist_id);
create index if not exists idx_nutritionist_manual_incomes_date on public.nutritionist_manual_incomes(income_date);

comment on table public.nutritionist_manual_incomes is 'Manual income entries registered by nutritionists outside the app (cash, transfers, etc.)';

-- ─── Migrations (run after initial setup if table already exists) ─────────────
alter table public.nutritionist_reminder_settings add column if not exists matricula text null;
alter table public.nutritionist_reminder_settings add column if not exists logo_option text null check (logo_option in ('none', 'mascot', 'custom'));
alter table public.nutritionist_reminder_settings add column if not exists logo_data text null;
alter table public.nutritionist_reminder_settings add column if not exists logo_size text null check (logo_size in ('sm', 'md', 'lg'));
alter table public.nutritionist_reminder_settings add column if not exists logo_position text null check (logo_position in ('bottom-right', 'bottom-left', 'top-right', 'top-left'));
alter table public.consultorio_rooms add column if not exists price_per_month numeric(12,2);
alter table public.appointments add column if not exists status_changed_at timestamptz;

-- Unified log entries (food / activity / water)
create table if not exists public.log_entries (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  entry_type text not null check (entry_type in ('food', 'activity', 'water', 'medication')),
  entry_date date not null,
  meal_type text check (meal_type in ('desayuno', 'almuerzo', 'merienda', 'colacion', 'cena', 'snack')),
  food_description text,
  photo_url text,
  -- nutrition fields (OpenFoodFacts)
  calories numeric(8,2),
  protein_g numeric(6,2),
  carbs_g numeric(6,2),
  fat_g numeric(6,2),
  fiber_g numeric(6,2),
  serving_size text,
  off_product_id text,
  activity_type text,
  duration_minutes integer,
  intensity text check (intensity in ('leve', 'moderada', 'intensa')),
  amount_ml integer,
  medication_name text,
  medication_dose text,
  medication_time text,
  notes text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_log_entries_patient_date on public.log_entries (patient_id, entry_date desc);
alter table public.log_entries add column if not exists is_favorite boolean not null default false;
alter table public.log_entries add column if not exists calories numeric(8,2);
alter table public.log_entries add column if not exists protein_g numeric(6,2);
alter table public.log_entries add column if not exists carbs_g numeric(6,2);
alter table public.log_entries add column if not exists fat_g numeric(6,2);
alter table public.log_entries add column if not exists fiber_g numeric(6,2);
alter table public.log_entries add column if not exists serving_size text;
alter table public.log_entries add column if not exists off_product_id text;

-- Log entry comments
create table if not exists public.log_entry_comments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  entry_id uuid references public.log_entries(id) on delete cascade,
  entry_date date,
  comment_type text not null check (comment_type in ('entry', 'day', 'general')),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_log_entry_comments_patient on public.log_entry_comments (patient_id, entry_date desc);

-- Weight logs
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  date date not null default current_date,
  weight_kg numeric(5,2) not null check (weight_kg > 0),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_weight_logs_patient_date on public.weight_logs (patient_id, date desc);

-- Meal plan items (nutritionist sets per-patient meal references)
create table if not exists public.meal_plan_items (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  patient_id uuid not null references public.app_users(id) on delete cascade,
  meal_type text not null check (meal_type in ('desayuno','almuerzo','merienda','colacion','cena','snack')),
  description text not null,
  suggestions text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_meal_plan_items_patient on public.meal_plan_items (nutritionist_id, patient_id);

-- Patient reminders (locally scheduled push notifications)
create table if not exists public.patient_reminders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  label text not null,
  entry_type text not null check (entry_type in ('food','water','medication','activity','custom')),
  hour integer not null check (hour between 0 and 23),
  minute integer not null check (minute between 0 and 59),
  days_of_week integer[] not null default '{0,1,2,3,4,5,6}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_patient_reminders_patient on public.patient_reminders (patient_id);

-- ── entry_time migration (used in code but missing from original schema) ────────
alter table public.log_entries add column if not exists entry_time time;

-- ── Lab Results ───────────────────────────────────────────────────────────────
create table if not exists public.lab_results (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  date date not null default current_date,
  title text not null,
  notes text,
  photo_url text,
  lab_values jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_lab_results_patient_date on public.lab_results (patient_id, date desc);
comment on table public.lab_results is 'Patient medical/lab results uploaded or entered manually';

-- ── Nutrition Goals ───────────────────────────────────────────────────────────
create table if not exists public.nutrition_goals (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid references public.app_users(id) on delete set null,
  calories_goal numeric(8,2),
  protein_g_goal numeric(6,2),
  carbs_g_goal numeric(6,2),
  fat_g_goal numeric(6,2),
  fiber_g_goal numeric(6,2),
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_nutrition_goals_patient on public.nutrition_goals (patient_id, is_active, created_at desc);
comment on table public.nutrition_goals is 'Daily nutritional goals set by nutritionist for a patient';

-- ── Clinical Notes
create table if not exists public.clinical_notes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.app_users(id) on delete cascade,
  nutritionist_id uuid not null references public.app_users(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_clinical_notes_patient on public.clinical_notes (patient_id, created_at desc);
create index if not exists idx_clinical_notes_nutri on public.clinical_notes (nutritionist_id, created_at desc);

-- ── Auth Tokens (email verification + password reset)
alter table public.app_users add column if not exists email_verified boolean not null default false;

create table if not exists public.auth_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  token text not null unique,
  type text not null check (type in ('email_verification', 'password_reset')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_auth_tokens_token on public.auth_tokens (token);
create index if not exists idx_auth_tokens_user_id on public.auth_tokens (user_id, type);
