-- Production hardening for NutriMatch (run after SUPABASE_SETUP.sql)
-- Focus:
-- 1) row-level security
-- 2) policies by owner/patient/nutritionist
-- 3) auth linkage from app_users.auth_user_id -> auth.users.id

create extension if not exists pgcrypto;

create or replace function public.current_app_user_id()
returns uuid
language sql
stable
as $$
  select id
  from public.app_users
  where auth_user_id = auth.uid()
  limit 1
$$;

-- Enable RLS
alter table public.app_users enable row level security;
alter table public.match_invitations enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.nutritionist_availability enable row level security;
alter table public.nutritionist_availability_templates enable row level security;
alter table public.appointments enable row level security;
alter table public.notifications enable row level security;
alter table public.clinical_records enable row level security;
alter table public.patient_anamnesis enable row level security;
alter table public.product_feedback_reports enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.nutrition_plan_versions enable row level security;
alter table public.nutrition_recipes enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.appointment_payments enable row level security;
alter table public.nutritionist_expenses enable row level security;
alter table public.insurance_providers enable row level security;

-- app_users
drop policy if exists app_users_select_own on public.app_users;
create policy app_users_select_own
  on public.app_users
  for select
  to authenticated
  using (auth_user_id = auth.uid());

drop policy if exists app_users_insert_own on public.app_users;
create policy app_users_insert_own
  on public.app_users
  for insert
  to authenticated
  with check (auth_user_id = auth.uid());

drop policy if exists app_users_update_own on public.app_users;
create policy app_users_update_own
  on public.app_users
  for update
  to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- insurance catalog
drop policy if exists insurance_providers_read_auth on public.insurance_providers;
create policy insurance_providers_read_auth
  on public.insurance_providers
  for select
  to authenticated
  using (true);

-- match invitations
drop policy if exists match_invitations_select_participants on public.match_invitations;
create policy match_invitations_select_participants
  on public.match_invitations
  for select
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists match_invitations_insert_patient on public.match_invitations;
create policy match_invitations_insert_patient
  on public.match_invitations
  for insert
  to authenticated
  with check (patient_id = public.current_app_user_id());

drop policy if exists match_invitations_update_participants on public.match_invitations;
create policy match_invitations_update_participants
  on public.match_invitations
  for update
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

-- conversations
drop policy if exists conversations_select_participants on public.conversations;
create policy conversations_select_participants
  on public.conversations
  for select
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists conversations_insert_participants on public.conversations;
create policy conversations_insert_participants
  on public.conversations
  for insert
  to authenticated
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

-- messages
drop policy if exists messages_select_participants on public.messages;
create policy messages_select_participants
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (
          c.patient_id = public.current_app_user_id()
          or c.nutritionist_id = public.current_app_user_id()
        )
    )
  );

drop policy if exists messages_insert_sender_participant on public.messages;
create policy messages_insert_sender_participant
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = public.current_app_user_id()
    and exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (
          c.patient_id = public.current_app_user_id()
          or c.nutritionist_id = public.current_app_user_id()
        )
    )
  );

-- availability and templates
drop policy if exists availability_select_participants on public.nutritionist_availability;
create policy availability_select_participants
  on public.nutritionist_availability
  for select
  to authenticated
  using (true);

drop policy if exists availability_manage_owner on public.nutritionist_availability;
create policy availability_manage_owner
  on public.nutritionist_availability
  for all
  to authenticated
  using (nutritionist_id = public.current_app_user_id())
  with check (nutritionist_id = public.current_app_user_id());

drop policy if exists availability_templates_manage_owner on public.nutritionist_availability_templates;
create policy availability_templates_manage_owner
  on public.nutritionist_availability_templates
  for all
  to authenticated
  using (nutritionist_id = public.current_app_user_id())
  with check (nutritionist_id = public.current_app_user_id());

drop policy if exists availability_templates_select_owner on public.nutritionist_availability_templates;
create policy availability_templates_select_owner
  on public.nutritionist_availability_templates
  for select
  to authenticated
  using (nutritionist_id = public.current_app_user_id());

-- appointments
drop policy if exists appointments_select_participants on public.appointments;
create policy appointments_select_participants
  on public.appointments
  for select
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists appointments_insert_patient_or_nutritionist on public.appointments;
create policy appointments_insert_patient_or_nutritionist
  on public.appointments
  for insert
  to authenticated
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists appointments_update_participants on public.appointments;
create policy appointments_update_participants
  on public.appointments
  for update
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

-- notifications
drop policy if exists notifications_select_owner on public.notifications;
create policy notifications_select_owner
  on public.notifications
  for select
  to authenticated
  using (user_id = public.current_app_user_id());

drop policy if exists notifications_insert_owner on public.notifications;
create policy notifications_insert_owner
  on public.notifications
  for insert
  to authenticated
  with check (user_id = public.current_app_user_id());

drop policy if exists notifications_update_owner on public.notifications;
create policy notifications_update_owner
  on public.notifications
  for update
  to authenticated
  using (user_id = public.current_app_user_id())
  with check (user_id = public.current_app_user_id());

-- clinical and plans
drop policy if exists clinical_records_participants on public.clinical_records;
create policy clinical_records_participants
  on public.clinical_records
  for all
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists patient_anamnesis_participants on public.patient_anamnesis;
create policy patient_anamnesis_participants
  on public.patient_anamnesis
  for all
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists product_feedback_reports_owner on public.product_feedback_reports;
create policy product_feedback_reports_owner
  on public.product_feedback_reports
  for all
  to authenticated
  using (nutritionist_id = public.current_app_user_id())
  with check (nutritionist_id = public.current_app_user_id());

drop policy if exists nutrition_plans_participants on public.nutrition_plans;
create policy nutrition_plans_participants
  on public.nutrition_plans
  for all
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists nutrition_plan_versions_participants on public.nutrition_plan_versions;
create policy nutrition_plan_versions_participants
  on public.nutrition_plan_versions
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.nutrition_plans p
      where p.id = nutrition_plan_versions.plan_id
        and (
          p.patient_id = public.current_app_user_id()
          or p.nutritionist_id = public.current_app_user_id()
        )
    )
  )
  with check (
    exists (
      select 1
      from public.nutrition_plans p
      where p.id = nutrition_plan_versions.plan_id
        and (
          p.patient_id = public.current_app_user_id()
          or p.nutritionist_id = public.current_app_user_id()
        )
    )
  );

drop policy if exists nutrition_recipes_participants on public.nutrition_recipes;
create policy nutrition_recipes_participants
  on public.nutrition_recipes
  for all
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

-- inventory and payments (nutritionist-owned resources)
drop policy if exists inventory_items_owner on public.inventory_items;
create policy inventory_items_owner
  on public.inventory_items
  for all
  to authenticated
  using (nutritionist_id = public.current_app_user_id())
  with check (nutritionist_id = public.current_app_user_id());

drop policy if exists inventory_movements_owner on public.inventory_movements;
create policy inventory_movements_owner
  on public.inventory_movements
  for all
  to authenticated
  using (nutritionist_id = public.current_app_user_id())
  with check (nutritionist_id = public.current_app_user_id());

drop policy if exists appointment_payments_participants on public.appointment_payments;
create policy appointment_payments_participants
  on public.appointment_payments
  for all
  to authenticated
  using (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  )
  with check (
    patient_id = public.current_app_user_id()
    or nutritionist_id = public.current_app_user_id()
  );

drop policy if exists nutritionist_expenses_owner on public.nutritionist_expenses;
create policy nutritionist_expenses_owner
  on public.nutritionist_expenses
  for all
  to authenticated
  using (nutritionist_id = public.current_app_user_id())
  with check (nutritionist_id = public.current_app_user_id());
