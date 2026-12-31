create extension if not exists pgcrypto;
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  android_version text not null default '15',
  status text not null default 'provisioning',
  runtime_url text,
  viewer_url text,
  created_at timestamptz not null default now()
);
alter table public.devices enable row level security;
-- Access this table only through the backend service-role key. Never expose that key in Vercel.
