-- Náhľady a modely z generátora. Prístup má len serverová funkcia.
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('sketch', 'model')),
  parent uuid references public.generations (id) on delete cascade,
  meshy_id text,
  status text not null default 'reserved' check (status in ('reserved', 'running', 'done', 'failed')),
  device text not null,
  ip_hash text not null,
  email text,
  credits int not null,
  error text,
  created_at timestamptz not null default now()
);
create index on public.generations (created_at);
-- Z jedného náhľadu najviac jeden model
create unique index one_model_per_sketch on public.generations (parent) where kind = 'model' and status <> 'failed';
alter table public.generations enable row level security;

-- Overí limity a zapíše pokus naraz, aby ich súbežné požiadavky neobišli
create function public.reserve_generation(
  p_kind text, p_device text, p_ip text, p_credits int,
  p_device_max int, p_ip_max int, p_daily_credits int,
  p_parent uuid default null, p_email text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_from timestamptz := date_trunc('day', now() at time zone 'Europe/Bratislava') at time zone 'Europe/Bratislava';
begin
  perform pg_advisory_xact_lock(727001);
  if (select count(*) from public.generations where kind = p_kind and status <> 'failed' and created_at >= v_from and device = p_device) >= p_device_max then
    raise exception 'LIMIT_DEVICE';
  end if;
  if (select count(*) from public.generations where kind = p_kind and status <> 'failed' and created_at >= v_from and ip_hash = p_ip) >= p_ip_max then
    raise exception 'LIMIT_DEVICE';
  end if;
  if (select coalesce(sum(credits), 0) from public.generations where status <> 'failed' and created_at >= v_from) + p_credits > p_daily_credits then
    raise exception 'LIMIT_BUDGET';
  end if;
  insert into public.generations (kind, parent, device, ip_hash, email, credits)
  values (p_kind, p_parent, p_device, p_ip, p_email, p_credits) returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.reserve_generation from public;
do $$ begin
  if exists (select from pg_roles where rolname = 'service_role') then
    revoke execute on function public.reserve_generation from anon, authenticated;
    grant execute on function public.reserve_generation to service_role;
    revoke all on public.generations from anon, authenticated;
    grant select, insert, update, delete on public.generations to service_role;
    insert into storage.buckets (id, name, public) values ('generations', 'generations', false) on conflict do nothing;
  end if;
end $$;
