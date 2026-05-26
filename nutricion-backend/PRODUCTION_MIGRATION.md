# NutriMatch Production Migration

## 1) Environment

Set production variables:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- `CORS_ORIGINS`
- `MERCADOPAGO_ACCESS_TOKEN`
- `MERCADOPAGO_PUBLIC_BASE_URL`
- `OPENAI_API_KEY` (optional by feature)

## 2) SQL order

Run in Supabase SQL editor:

1. `SUPABASE_SETUP.sql`
2. `SUPABASE_PROD_HARDENING.sql`

`SUPABASE_SEED.sql` is demo data only. Do not run it in production.

## 3) Auth migration notes

- Backend now uses Supabase Auth on:
  - `POST /auth/register` (creates `auth.users` first)
  - `POST /auth/login` (password grant through Supabase Auth)
- Legacy SHA256 login remains as fallback if `SUPABASE_ANON_KEY` is not configured.
- `app_users.password_hash` is now nullable.
- New column `app_users.auth_user_id` links app profile with `auth.users.id`.

## 4) Important

- Rotate exposed keys before deploying.
- Keep `/dev/*` routes disabled in production:
  - set `NODE_ENV=production`
  - remove/empty `DEV_SEED_TOKEN`

