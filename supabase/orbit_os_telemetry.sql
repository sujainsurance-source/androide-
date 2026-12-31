-- Orbit OS opt-in Android companion telemetry.
-- Apply in Supabase SQL Editor. Access remains backend service-role only.
create table if not exists public.device_telemetry (
  device_id uuid primary key references public.devices(id) on delete cascade,
  observed_at timestamptz not null default now(),
  network_type text not null default 'unknown',
  wifi_enabled boolean not null default false,
  wifi_connected boolean not null default false,
  wifi_ssid text,
  wifi_rssi integer,
  battery_level integer,
  charging boolean not null default false,
  device_model text not null default '',
  android_version text not null default ''
);
alter table public.device_telemetry enable row level security;
revoke all on public.device_telemetry from anon, authenticated;
