-- Create profiles table
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  display_name text,
  date_of_birth text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create cycles table
create table if not exists public.cycles (
  id uuid references auth.users on delete cascade not null primary key,
  user_id uuid references auth.users on delete cascade not null,
  start_date timestamp with time zone not null,
  end_date timestamp with time zone,
  cycle_length integer,
  period_length integer,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create daily_logs table
create table if not exists public.daily_logs (
  id uuid references auth.users on delete cascade not null primary key,
  user_id uuid references auth.users on delete cascade not null,
  log_date date not null,
  flow_intensity text,
  pain_level integer,
  mood text,
  energy_level integer,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create symptoms table (catalog of possible symptoms)
create table if not exists public.symptoms (
  id uuid references auth.users on delete cascade not null primary key,
  name text not null,
  category text,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create daily_symptoms table (links daily logs to symptoms)
create table if not exists public.daily_symptoms (
  id uuid references auth.users on delete cascade not null primary key,
  user_id uuid references auth.users on delete cascade not null,
  daily_log_id uuid references public.daily_logs on delete cascade not null,
  symptom_id uuid references public.symptoms on delete cascade not null,
  severity integer not null default 1,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create user_settings table
create table if not exists public.user_settings (
  id uuid references auth.users on delete cascade not null primary key,
  user_id uuid references auth.users on delete cascade not null unique,
  average_cycle_length integer default 28,
  average_period_length default 5,
  notifications_enabled boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.cycles enable row level security;
alter table public.daily_logs enable row level security;
alter table public.symptoms enable row level security;
alter table public.daily_symptoms enable row level security;
alter table public.user_settings enable row level security;

-- Create RLS policies

-- Profiles policies
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Cycles policies
create policy "Users can view own cycles" on public.cycles
  for select using (auth.uid() = user_id);

create policy "Users can create own cycles" on public.cycles
  for insert with check (auth.uid() = user_id);

create policy "Users can update own cycles" on public.cycles
  for update using (auth.uid() = user_id);

create policy "Users can delete own cycles" on public.cycles
  for delete using (auth.uid() = user_id);

-- Daily logs policies
create policy "Users can view own daily logs" on public.daily_logs
  for select using (auth.uid() = user_id);

create policy "Users can create own daily logs" on public.daily_logs
  for insert with check (auth.uid() = user_id);

create policy "Users can update own daily logs" on public.daily_logs
  for update using (auth.uid() = user_id);

create policy "Users can delete own daily logs" on public.daily_logs
  for delete using (auth.uid() = user_id);

-- Symptoms policies
create policy "Users can view own symptoms" on public.symptoms
  for select using (auth.uid() = user_id);

create policy "Users can create own symptoms" on public.symptoms
  for insert with check (auth.uid() = user_id);

create policy "Users can update own symptoms" on public.symptoms
  for update using (auth.uid() = user_id);

create policy "Users can delete own symptoms" on public.symptoms
  for delete using (auth.uid() = user_id);

-- Daily symptoms policies
create policy "Users can view own daily symptoms" on public.daily_symptoms
  for select using (auth.uid() = user_id);

create policy "Users can create own daily symptoms" on public.daily_symptoms
  for insert with check (auth.uid() = user_id);

create policy "Users can update own daily symptoms" on public.daily_symptoms
  for update using (auth.uid() = user_id);

create policy "Users can delete own daily symptoms" on public.daily_symptoms
  for delete using (auth.uid() = user_id);

-- User settings policies
create policy "Users can view own settings" on public.user_settings
  for select using (auth.uid() = user_id);

create policy "Users can update own settings" on public.user_settings
  for update using (auth.uid() = user_id);

-- Create indexes for performance
create index idx_cycles_user_id on public.cycles(user_id);
create index idx_cycles_start_date on public.cycles(start_date);
create index idx_daily_logs_user_id on public.daily_logs(user_id);
create index idx_daily_logs_log_date on public.daily_logs(log_date);
create index idx_daily_symptoms_user_id on public.daily_symptoms(user_id);
create index idx_daily_symptoms_daily_log_id on public.daily_symptoms(daily_log_id);
create index idx_daily_symptoms_symptom_id on public.daily_symptoms(symptom_id);
create index idx_user_settings_user_id on public.user_settings(user_id);

-- Create unique constraint to prevent duplicate daily logs per user per date
-- This is handled at the application level with a unique index
create unique index if not exists uq_daily_logs_user_date on public.daily_logs(user_id, log_date);