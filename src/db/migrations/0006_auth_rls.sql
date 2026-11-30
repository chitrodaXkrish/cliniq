-- Enable row-level protection for account and session data. Policies for these
-- tables were introduced in 0005 but were not active until RLS was enabled.
alter table users enable row level security;
alter table users force row level security;
alter table sessions enable row level security;
alter table sessions force row level security;

create policy users_app_update on users
  for update to cliniq_app
  using (id = nullif(current_setting('app.user_id', true), '')::uuid)
  with check (id = nullif(current_setting('app.user_id', true), '')::uuid);
