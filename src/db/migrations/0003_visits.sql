-- 0003_visits.sql — every consultation is recorded as a visit with vitals and clinical notes
create type visit_status as enum ('in_consultation', 'completed', 'cancelled');
create type payment_status as enum ('pending', 'paid');

alter table clinic_counters add column last_visit_no integer not null default 0;

create table visits (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics (id) on delete cascade,
  patient_id uuid not null references patients (id) on delete cascade,
  doctor_id uuid not null references users (id),
  visit_number integer not null,
  status visit_status not null default 'in_consultation',
  visited_at timestamptz not null default now(),
  chief_complaint text,
  history text,
  examination text,
  diagnosis text,
  advice text,
  follow_up_date date,
  consultation_fee numeric(10, 2) not null default 0 check (consultation_fee >= 0),
  payment_status payment_status not null default 'pending',
  payment_method text check (payment_method in ('cash', 'upi', 'card', 'bank', 'other')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, visit_number)
);
create index visits_patient_idx on visits (clinic_id, patient_id, visited_at desc);
create index visits_clinic_date_idx on visits (clinic_id, visited_at desc);

create table visit_vitals (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics (id) on delete cascade,
  visit_id uuid not null references visits (id) on delete cascade,
  temperature_c numeric(4, 1) check (temperature_c between 25 and 45),
  systolic integer check (systolic between 50 and 300),
  diastolic integer check (diastolic between 30 and 200),
  pulse_bpm integer check (pulse_bpm between 20 and 250),
  spo2 integer check (spo2 between 40 and 100),
  respiratory_rate integer check (respiratory_rate between 4 and 80),
  weight_kg numeric(5, 1) check (weight_kg between 1 and 400),
  height_cm numeric(5, 1) check (height_cm between 20 and 300),
  blood_sugar_mgdl integer check (blood_sugar_mgdl between 20 and 800),
  recorded_at timestamptz not null default now(),
  unique (visit_id)
);

alter table visits enable row level security;
alter table visit_vitals enable row level security;
alter table visits force row level security;
alter table visit_vitals force row level security;

create policy visits_tenant on visits
  for all
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

create policy visit_vitals_tenant on visit_vitals
  for all
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

grant select, insert, update, delete on visits to cliniq_app;
grant select, insert, update, delete on visit_vitals to cliniq_app;
