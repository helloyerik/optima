-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- 1. Profiles Table
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique,
  full_name text,
  avatar_url text,
  xp integer default 0,
  level integer default 1,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Spaces Table
create table public.spaces (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  icon text,
  color text,
  is_archived boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Tasks Table
create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  space_id uuid references public.spaces(id) on delete set null,
  parent_id uuid references public.tasks(id) on delete set null,
  title text not null,
  description text,
  priority integer default 0,
  scheduled_start timestamp with time zone,
  scheduled_end timestamp with time zone,
  is_completed boolean default false,
  completed_at timestamp with time zone,
  recurrence_rule text,
  metadata jsonb default '{}'::jsonb,
  deleted_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Completion Logs Table
create table public.completion_logs (
  id uuid default gen_random_uuid() primary key,
  task_id uuid references public.tasks(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  completed_at date not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (task_id, completed_at)
);

-- 5. Time Logs Table
create table public.time_logs (
  id uuid default gen_random_uuid() primary key,
  task_id uuid references public.tasks(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  started_at timestamp with time zone not null,
  stopped_at timestamp with time zone,
  duration integer, -- Calculated duration in seconds
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes
create index tasks_user_id_idx on public.tasks(user_id);
create index tasks_space_id_idx on public.tasks(space_id);
create index tasks_scheduled_start_idx on public.tasks(scheduled_start);
create index tasks_is_completed_idx on public.tasks(is_completed);
create index completion_logs_user_id_idx on public.completion_logs(user_id);
create index time_logs_user_id_idx on public.time_logs(user_id);

-- RLS Policies
alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.tasks enable row level security;
alter table public.completion_logs enable row level security;
alter table public.time_logs enable row level security;

-- Profiles Policies
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Spaces Policies
create policy "Users can view own spaces" on public.spaces for select using (auth.uid() = user_id);
create policy "Users can create own spaces" on public.spaces for insert with check (auth.uid() = user_id);
create policy "Users can update own spaces" on public.spaces for update using (auth.uid() = user_id);
create policy "Users can delete own spaces" on public.spaces for delete using (auth.uid() = user_id);

-- Tasks Policies
create policy "Users can view own tasks" on public.tasks for select using (auth.uid() = user_id);
create policy "Users can create own tasks" on public.tasks for insert with check (auth.uid() = user_id);
create policy "Users can update own tasks" on public.tasks for update using (auth.uid() = user_id);
create policy "Users can delete own tasks" on public.tasks for delete using (auth.uid() = user_id);

-- Completion Logs Policies
create policy "Users can view own completion logs" on public.completion_logs for select using (auth.uid() = user_id);
create policy "Users can create own completion logs" on public.completion_logs for insert with check (auth.uid() = user_id);
create policy "Users can update own completion logs" on public.completion_logs for update using (auth.uid() = user_id);
create policy "Users can delete own completion logs" on public.completion_logs for delete using (auth.uid() = user_id);

-- Time Logs Policies
create policy "Users can view own time logs" on public.time_logs for select using (auth.uid() = user_id);
create policy "Users can create own time logs" on public.time_logs for insert with check (auth.uid() = user_id);
create policy "Users can update own time logs" on public.time_logs for update using (auth.uid() = user_id);
create policy "Users can delete own time logs" on public.time_logs for delete using (auth.uid() = user_id);


-- Function to handle updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_profiles_updated before update on public.profiles for each row execute procedure public.handle_updated_at();
create trigger on_spaces_updated before update on public.spaces for each row execute procedure public.handle_updated_at();
create trigger on_tasks_updated before update on public.tasks for each row execute procedure public.handle_updated_at();

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user creation (requires permissions on auth.users which supabase admin has)
-- This usually needs to be run in the supabase dashboard query editor or via specialized migration with permissions
-- Keeping it here for reference
-- create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
