# Next Wave website

This project currently contains a responsive public homepage, a portfolio builder, Supabase sign-up/sign-in, and account save/load for profile, project, and achievement data. Members can submit portfolio content for admin approval. Public portfolio routes and an admin review screen are still to be built.

## Run locally

```powershell
npm install
npm run dev
```

## Supabase preparation

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. Run `npm install` to install the Supabase client and other dependencies.
4. Apply the SQL migration in `supabase/migrations/` using the Supabase SQL editor.
5. Follow `docs/supabase-setup.md` to create the first admin role safely.

Never put a Supabase secret or service-role key in a `VITE_` variable or browser code.
