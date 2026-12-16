-- Ruler schema (no authentication).
--
-- WARNING: this drops the existing Ruler tables and any data in them.
-- Run it once in the Supabase SQL editor (or `supabase db push`).
--
-- Row Level Security is enabled on every table with no policies, so anon and
-- authenticated roles cannot read or write. Only the server (service role key,
-- used by the Route Handlers) can access the data.

drop table if exists public.daily_symptoms cascade;
drop table if exists public.daily_logs cascade;
drop table if exists public.cycles cascade;
drop table if exists public.symptoms cascade;
drop table if exists public.user_settings cascade;
drop table if exists public.profiles cascade;

create table public.cycles (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date,
  cycle_length integer check (cycle_length is null or cycle_length > 0),
  period_length integer check (period_length is null or period_length > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cycles_end_after_start check (end_date is null or end_date >= start_date),
  constraint cycles_start_date_unique unique (start_date)
);

create table public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  log_date date not null,
  flow_intensity text check (flow_intensity in ('light', 'medium', 'heavy', 'very_heavy')),
  pain_level smallint check (pain_level between 0 and 10),
  mood text check (mood in ('low', 'medium', 'high')),
  energy_level smallint check (energy_level between 1 and 5),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_logs_log_date_unique unique (log_date)
);

create table public.symptoms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint symptoms_name_unique unique (name)
);

create table public.daily_symptoms (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs (id) on delete cascade,
  symptom_id uuid not null references public.symptoms (id) on delete cascade,
  severity smallint not null default 1 check (severity between 1 and 10),
  created_at timestamptz not null default now(),
  constraint daily_symptoms_log_symptom_unique unique (daily_log_id, symptom_id)
);

create index idx_daily_symptoms_symptom_id on public.daily_symptoms (symptom_id);

create table public.user_settings (
  id smallint primary key default 1 check (id = 1),
  average_cycle_length integer not null default 28,
  average_period_length integer not null default 5,
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.user_settings (id) values (1) on conflict (id) do nothing;

alter table public.cycles enable row level security;
alter table public.daily_logs enable row level security;
alter table public.symptoms enable row level security;
alter table public.daily_symptoms enable row level security;
alter table public.user_settings enable row level security;
