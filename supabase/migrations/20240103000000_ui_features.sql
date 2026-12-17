-- Ruler UI features: richer daily logs, settings, symptom seed, community chat.
-- Run after 20240102000000_schema_without_auth.sql in the Supabase SQL editor.

-- Keep updated_at fresh on tables that have it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cycles_set_updated_at on public.cycles;
create trigger cycles_set_updated_at
  before update on public.cycles
  for each row execute function public.set_updated_at();

drop trigger if exists daily_logs_set_updated_at on public.daily_logs;
create trigger daily_logs_set_updated_at
  before update on public.daily_logs
  for each row execute function public.set_updated_at();

drop trigger if exists symptoms_set_updated_at on public.symptoms;
create trigger symptoms_set_updated_at
  before update on public.symptoms
  for each row execute function public.set_updated_at();

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- daily_logs: multi-select moods, discharge & sex, lifestyle
-- ---------------------------------------------------------------------------
alter table public.daily_logs add column if not exists moods text[] not null default '{}';

update public.daily_logs
set moods = array[
  case mood
    when 'low' then 'sad'
    when 'medium' then 'calm'
    else 'happy'
  end
]
where mood is not null and cardinality(moods) = 0;

alter table public.daily_logs drop constraint if exists daily_logs_mood_check;
alter table public.daily_logs drop column if exists mood;
alter table public.daily_logs drop column if exists energy_level;

alter table public.daily_logs
  add column if not exists discharge text,
  add column if not exists protected_sex boolean not null default false,
  add column if not exists ovulation_test_positive boolean not null default false,
  add column if not exists water_glasses smallint,
  add column if not exists sleep_hours numeric(4, 1),
  add column if not exists workout boolean not null default false;

alter table public.daily_logs drop constraint if exists daily_logs_discharge_check;
alter table public.daily_logs
  add constraint daily_logs_discharge_check
  check (discharge is null or discharge in ('none', 'creamy', 'watery', 'egg_white'));

alter table public.daily_logs drop constraint if exists daily_logs_water_glasses_check;
alter table public.daily_logs
  add constraint daily_logs_water_glasses_check
  check (water_glasses is null or water_glasses between 0 and 20);

alter table public.daily_logs drop constraint if exists daily_logs_sleep_hours_check;
alter table public.daily_logs
  add constraint daily_logs_sleep_hours_check
  check (sleep_hours is null or sleep_hours between 0 and 24);

alter table public.daily_logs drop constraint if exists daily_logs_moods_check;
alter table public.daily_logs
  add constraint daily_logs_moods_check
  check (moods <@ array['happy', 'sad', 'energetic', 'irritable', 'calm', 'anxious']::text[]);

-- ---------------------------------------------------------------------------
-- user_settings: display name and reminder / mode preferences
-- ---------------------------------------------------------------------------
alter table public.user_settings
  add column if not exists display_name text not null default '',
  add column if not exists anonymous_mode boolean not null default false,
  add column if not exists pill_reminder boolean not null default false,
  add column if not exists water_reminder boolean not null default false,
  add column if not exists pregnancy_mode boolean not null default false;

-- notifications_enabled doubles as the "Period reminder" toggle.

-- ---------------------------------------------------------------------------
-- symptoms: built-in catalogue
-- ---------------------------------------------------------------------------
insert into public.symptoms (name, category, description) values
  ('Cramps', 'body', 'Lower abdominal cramps'),
  ('Headache', 'body', 'Headache or migraine'),
  ('Bloating', 'body', 'Feeling of abdominal fullness'),
  ('Acne', 'skin', 'Skin breakouts'),
  ('Tender breasts', 'body', 'Breast tenderness or soreness')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- Secret Chat (anonymous community)
-- ---------------------------------------------------------------------------
create table if not exists public.chat_posts (
  id uuid primary key default gen_random_uuid(),
  alias text not null default 'Anonymous',
  category text not null check (category in ('cycle', 'pregnancy', 'wellness')),
  body text not null check (char_length(body) between 1 and 1000),
  likes integer not null default 0 check (likes >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.chat_posts (id) on delete cascade,
  alias text not null default 'Anonymous',
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_posts_category_created on public.chat_posts (category, created_at desc);
create index if not exists idx_chat_comments_post_id on public.chat_comments (post_id);

alter table public.chat_posts enable row level security;
alter table public.chat_comments enable row level security;

-- Starter conversations so the community screen is not empty.
insert into public.chat_posts (id, alias, category, body, likes, created_at) values
  ('11111111-1111-4111-8111-111111111111', '🦋 Anonymous Butterfly', 'cycle',
   'Is anyone else more tired right before ovulation? Looking for tips!', 42, now() - interval '3 days'),
  ('22222222-2222-4222-8222-222222222222', '🌙 Quiet Moon', 'cycle',
   'My cycle got regular after changing my sleep schedule.', 87, now() - interval '2 days'),
  ('33333333-3333-4333-8333-333333333333', '🌷 Gentle Tulip', 'wellness',
   'Questions to ask your doctor at a first checkup?', 25, now() - interval '1 day')
on conflict (id) do nothing;

insert into public.chat_comments (id, post_id, alias, body, created_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', '🌙 Quiet Moon',
   'I notice the same thing! A short walk and an earlier night help me.', now() - interval '2 days'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '11111111-1111-4111-8111-111111111111', '🌷 Gentle Tulip',
   'Tracking it for a month showed my energy dips right before ovulation too.', now() - interval '2 days'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '22222222-2222-4222-8222-222222222222', '🦋 Anonymous Butterfly',
   'That is encouraging, thanks for sharing!', now() - interval '1 day'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', '33333333-3333-4333-8333-333333333333', '🌙 Quiet Moon',
   'Write them down beforehand so you do not forget.', now() - interval '20 hours')
on conflict (id) do nothing;
