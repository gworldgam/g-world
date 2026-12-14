-- Run this in Supabase Dashboard > SQL Editor.
-- This starter gives every new account 1,000 demo coins.
-- Coins have no cash value. Do not add client-side wallet top-ups.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  phone text not null,
  coins integer not null default 1000 check (coins >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.football_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  game_mode text not null default 'penalty_duel',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.football_rooms enable row level security;

create policy "Players can read their own profile"
on public.profiles for select to authenticated
using (auth.uid() = id);

-- Keep the wallet balance server-controlled: clients may edit only profile fields.
revoke update on public.profiles from authenticated;
grant update (username, phone) on public.profiles to authenticated;

create policy "Players can update their own profile"
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Authenticated players can see waiting rooms"
on public.football_rooms for select to authenticated
using (status = 'waiting' or host_id = auth.uid());

create policy "Players can create their own rooms"
on public.football_rooms for insert to authenticated
with check (host_id = auth.uid());

-- Profile creation is performed by a database trigger, not by the mobile client.
create or replace function public.create_player_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, phone, coins)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'username',''), 'Player_' || substr(new.id::text,1,8)),
    coalesce(new.raw_user_meta_data ->> 'phone',''),
    1000
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.create_player_profile();

-- Enable Realtime for the room lobby table in Dashboard > Database > Replication
-- if it is not already enabled for this project.
