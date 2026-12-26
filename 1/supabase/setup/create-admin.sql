-- Give an existing Supabase Auth user access to /admin.
-- Create the user first in Authentication > Users, then replace the email and run this.
insert into public.admin_users (user_id)
select id from auth.users where email = 'owner@example.com'
on conflict do nothing
returning user_id; -- No row returned: the email is wrong or already an administrator.
