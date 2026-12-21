# Supabase setup

The current migration creates profiles, projects, achievements, moderation status, and row-level security policies. Public visitors can read approved content. Signed-in members can manage their own content, and approval or rejection is reserved for admins.

## Create the project and configure the app

1. Create a Supabase project in the Supabase dashboard.
2. In the project's Connect panel, copy the Project URL and publishable key.
3. Copy `.env.example` to `.env.local` in the project root and set:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

4. Install the JavaScript client with `npm install @supabase/supabase-js`.
5. Restart the Vite development server after changing environment variables.

The publishable key is intended for browser use. Database access still depends on the row-level security policies in the migration. Never expose a secret key or service-role key in frontend code.

## Apply the database schema

Open the SQL editor in the new Supabase project and run `supabase/migrations/20261222000100_initial_portfolios.sql` once. Review the SQL before running it. It creates four tables and enables row-level security on all of them.

## Add the first administrator

1. Create and confirm the first account using Supabase Auth.
2. Find that account's UUID in the Supabase Auth users view.
3. In the SQL editor, add the UUID to the roles table:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('PASTE_AUTH_USER_UUID_HERE', 'admin');
   ```

Only add administrator IDs through a trusted dashboard or server-side process. The app does not provide a public way to grant admin access.

## Current limitation

The sign-up and sign-in screens use Supabase Auth when the project URL and publishable key are present in `.env.local`. Signed-in members can load an account portfolio and submit profile, project, and achievement changes for review. Drafts can also be saved in browser storage.

There is not yet a public profile route or an in-app admin review screen. An administrator must be added to `user_roles` through the trusted Supabase SQL editor before anyone can approve submissions.
