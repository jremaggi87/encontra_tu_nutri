-- Run this in Supabase SQL Editor
-- Creates/updates the table for app registrations (patient / nutritionist)

create extension if not exists citext;

insert into storage.buckets (id, name, public)
values ('profile-images', 'profile-images', true)
on conflict (id) do nothing;

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  email citext not null unique,
  password_hash text not null,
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
  created_at timestamptz not null default now()
);

-- Safe migration for projects that already have app_users table
alter table public.app_users add column if not exists age integer;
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

create index if not exists idx_app_users_lat_lng on public.app_users (latitude, longitude);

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
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'rescheduled', 'completed')),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointments_patient_time
  on public.appointments (patient_id, start_time);

create index if not exists idx_appointments_nutritionist_time
  on public.appointments (nutritionist_id, start_time);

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
comment on table public.notifications is 'In-app notifications and reminders';
comment on table public.clinical_records is 'Electronic health record per patient/nutritionist pair';
comment on table public.nutrition_plans is 'Nutrition plans created by nutritionists for patients';
comment on table public.nutrition_plan_versions is 'Version history for nutrition plans';
comment on table public.nutrition_recipes is 'Recipes shared by nutritionists with patients';
comment on table public.inventory_items is 'Nutritionist supplies/inventory management';
comment on column public.inventory_items.category is 'Optional inventory category (e.g. suplementos, descartables)';
comment on column public.inventory_items.provider is 'Preferred supplier for this item';
comment on column public.inventory_items.expires_at is 'Expiration date, if applicable';
comment on table public.inventory_movements is 'Stock movement history (initial, entry, exit, adjustment)';
comment on table public.appointment_payments is 'Appointment payments and MercadoPago checkout tracking';
