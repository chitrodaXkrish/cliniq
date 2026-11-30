-- Supabase enables RLS on public tables by default. Login can see only a
-- matching email lookup or the currently authenticated user row.
create policy users_app_select on users
  for select to cliniq_app
  using (
    id = nullif(current_setting('app.user_id', true), '')::uuid
    or lower(email) = lower(nullif(current_setting('app.user_email', true), ''))
  );

create policy users_app_insert on users
  for insert to cliniq_app
  with check (id = nullif(current_setting('app.user_id', true), '')::uuid);

-- Sessions are addressable by the current hashed cookie or the current user.
create policy sessions_app_select on sessions
  for select to cliniq_app
  using (
    token_hash = nullif(current_setting('app.session_token_hash', true), '')
    or user_id = nullif(current_setting('app.user_id', true), '')::uuid
  );

create policy sessions_app_insert on sessions
  for insert to cliniq_app
  with check (user_id = nullif(current_setting('app.user_id', true), '')::uuid);

create policy sessions_app_update on sessions
  for update to cliniq_app
  using (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('app.user_id', true), '')::uuid);

create policy sessions_app_delete on sessions
  for delete to cliniq_app
  using (
    user_id = nullif(current_setting('app.user_id', true), '')::uuid
    or token_hash = nullif(current_setting('app.session_token_hash', true), '')
  );
