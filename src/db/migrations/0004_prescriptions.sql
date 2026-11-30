create table prescriptions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  visit_id uuid not null references visits(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  instructions text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prescriptions_visit_unique unique (visit_id)
);

create index prescriptions_clinic_idx on prescriptions (clinic_id);

alter table prescriptions enable row level security;
alter table prescriptions force row level security;

create policy prescriptions_tenant on prescriptions
  using (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid)
  with check (clinic_id = nullif(current_setting('app.clinic_id', true), '')::uuid);

grant select, insert, update, delete on prescriptions to cliniq_app;
