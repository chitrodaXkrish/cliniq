-- 0002_clinic_member_read.sql
-- A signed-in user must be able to read the clinic row for clinics they belong to
-- before a clinic context (app.clinic_id) is chosen — at login and on the clinic picker.
create policy clinics_member_read on clinics
  for select
  using (
    exists (
      select 1
        from clinic_members cm
       where cm.clinic_id = clinics.id
         and cm.user_id = nullif(current_setting('app.user_id', true), '')::uuid
    )
  );
