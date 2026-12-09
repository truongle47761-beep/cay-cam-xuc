create extension if not exists pgcrypto;

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 240),
  display_name text not null default 'Một người bạn',
  created_at timestamptz not null default now()
);

create table if not exists public.wish_reactions (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  reaction text not null check (reaction in ('heart','laugh','cry')),
  visitor_id text not null,
  created_at timestamptz not null default now(),
  unique (wish_id, reaction, visitor_id)
);

create table if not exists public.ornaments (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 120),
  symbol text not null default '✦',
  color text not null default '#f4d58e',
  x numeric not null default 50 check (x between 5 and 95),
  y numeric not null default 50 check (y between 5 and 90),
  created_at timestamptz not null default now()
);

create index if not exists wishes_created_at_idx on public.wishes(created_at);
create index if not exists reactions_wish_id_idx on public.wish_reactions(wish_id);
create index if not exists ornaments_created_at_idx on public.ornaments(created_at);

-- Public browser access is intentionally not enabled. The Vercel API uses
-- SUPABASE_SERVICE_ROLE_KEY on the server and validates all incoming fields.
alter table public.wishes enable row level security;
alter table public.wish_reactions enable row level security;
alter table public.ornaments enable row level security;

-- Run by the Vercel Cron endpoint daily. Cascading FK removes reactions too.
create or replace function public.delete_expired_community_content()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.wishes where created_at < now() - interval '30 days';
  delete from public.ornaments where created_at < now() - interval '30 days';
$$;

-- Only the server-side service role may invoke the cleanup function.
revoke all on function public.delete_expired_community_content() from public;
revoke all on function public.delete_expired_community_content() from anon;
revoke all on function public.delete_expired_community_content() from authenticated;
grant execute on function public.delete_expired_community_content() to service_role;
