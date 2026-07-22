create extension if not exists pgcrypto;

create table if not exists public.coaching_sessions (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  prompt text not null,
  response text not null,
  profile jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists coaching_sessions_created_at_idx
  on public.coaching_sessions (created_at desc);
