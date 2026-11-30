-- 0001_init.sql — core schema for CLINIQ Phase 1
create extension if not exists pgcrypto;

create table clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  doctor_display_name text,
  phone text,
  email text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  pincode text,
  logo_url text,
  consultation_fee numeric(10, 2) not null default 0 check (consultation_fee >= 0),
  working_hours jsonb not null default '{"days":[1,2,3,4,5,6],"open":"09:00","close":"18:00"}',
  languages text[] not null default '{English,Hindi}',
  prescription_header text,
  prescription_footer text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type member_role as enum ('doctor', 'receptionist');

create table users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  password_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index users_email_lower_idx on users (lower(email));

create table clinic_members (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  role member_role not null,
  qualifications text,
  registration_number text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (clinic_id, user_id)
);
create index clinic_members_user_idx on clinic_members (user_id);
create index clinic_members_clinic_idx on clinic_members (clinic_id);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  clinic_id uuid references clinics (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions (user_id);

create table clinic_counters (
  clinic_id uuid primary key references clinics (id) on delete cascade,
  last_patient_no integer not null default 0
);

create table patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics (id) on delete cascade,
  patient_code text not null,
  full_name text not null,
  date_of_birth date,
  gender text check (gender in ('male', 'female', 'other')),
  phone text,
  email text,
  address text,
  blood_group text,
  allergies text,
  chronic_conditions text,
  emergency_contact_name text,
  emergency_contact_phone text,
  notes text,
  created_by uuid references users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, patient_code)
);
create index patients_clinic_created_idx on patients (clinic_id, created_at desc);
create index patients_name_idx on patients (clinic_id, lower(full_name));
create index patients_phone_idx on patients (clinic_id, phone);

create table audit_logs (
  id bigserial primary key,
  clinic_id uuid,
  user_id uuid,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_clinic_created_idx on audit_logs (clinic_id, created_at desc);

-- Tenant isolation: every clinic-owned table is keyed to app.clinic_id, which the
-- server sets per transaction from the authenticated session.
alter table clinics enable row level security;
alter table clinic_members enable row level security;
alter table patients enable row level security;
alter table clinic_counters enable row level security;
alter table audit_logs enable row level security;

alter table clinics force row level security;
alter table clinic_members force row level security;
alter table patients force row level security;
alter table clinic_counters force row level security;
alter table audit_logs force row level security;

create policy clinics_tenant on clinics
  using (id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (id = nullif(current_setting('app.clinic_id', true), '')::uuid);

create policy clinic_members_select on clinic_members
  for select
  using (
    clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid
    or user_id = nullif(current_setting('app.user_id', true), '')::uuid
  );

create policy clinic_members_write on clinic_members
  for all
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

create policy patients_tenant on patients
  for all
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

create policy clinic_counters_tenant on clinic_counters
  for all
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

create policy audit_logs_tenant on audit_logs
  for all
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

grant usage on schema public to cliniq_app;
grant select, insert, update, delete on all tables in schema public to cliniq_app;
grant usage, select on all sequences in schema public to cliniq_app;
