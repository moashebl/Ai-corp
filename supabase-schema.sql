-- Optional Supabase PostgreSQL Schema for Online Cross-Device Multiplayer
-- Run this in your Supabase SQL Editor when you want friends on different devices to share live companies!

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  default_title text default 'Founder & CEO',
  default_role_id text default 'ceo',
  avatar jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  motto text default '',
  invite_code text not null unique,
  is_public boolean default true,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  office_state jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.company_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_in_company text not null check (role_in_company in ('owner', 'employee')),
  job_title text not null,
  character_id text not null,
  joined_at timestamptz default now(),
  unique(company_id, user_id)
);

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  role_in_company text not null,
  text text not null,
  created_at timestamptz default now()
);
