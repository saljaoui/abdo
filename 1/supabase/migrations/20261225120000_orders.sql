-- Orders, administrators, notification outbox and rate limiting.
-- The storefront writes through place_order() with the server-only secret key.
-- Administrators read with their own session, limited by Row Level Security.

create schema if not exists private;
revoke all on schema private from public;

create type public.order_status as enum ('new', 'confirmed', 'shipped', 'delivered', 'cancelled');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  idempotency_key uuid not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  phone text not null check (phone ~ '^\+212[5-7][0-9]{8}$'),
  city text not null check (char_length(city) between 2 and 80),
  address text not null check (char_length(address) between 4 and 250),
  notes text check (char_length(notes) <= 500),
  product text not null,
  quantity integer not null check (quantity between 1 and 99),
  unit_price_centimes integer not null check (unit_price_centimes > 0),
  delivery_centimes integer not null check (delivery_centimes >= 0),
  total_centimes integer not null
    generated always as (unit_price_centimes * quantity + delivery_centimes) stored,
  payment_method text not null check (payment_method in ('cash_on_delivery', 'to_confirm')),
  status public.order_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.orders is 'Customer orders. Contains personal data: never grant access to anon.';

create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_created_at_idx on public.orders (status, created_at desc);
create index orders_city_idx on public.orders (city);
create index orders_phone_created_at_idx on public.orders (phone, created_at desc);

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger orders_touch before update on public.orders
  for each row execute function private.touch_updated_at();

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.order_notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  channel text not null check (channel in ('telegram', 'whatsapp')),
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  -- One notification per channel, however many times an order is submitted.
  unique (order_id, channel)
);
create index order_notifications_due_idx on public.order_notifications (next_attempt_at)
  where status in ('pending', 'sending');

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
create index rate_limits_window_idx on private.rate_limits (window_start);

-- Access control ------------------------------------------------------------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.orders enable row level security;
alter table public.admin_users enable row level security;
alter table public.order_notifications enable row level security;
alter table private.rate_limits enable row level security;

revoke all on public.orders, public.admin_users, public.order_notifications
  from public, anon, authenticated;
grant select on public.orders, public.admin_users, public.order_notifications to authenticated;
-- Administrators may change the status and nothing else.
grant update (status) on public.orders to authenticated;
grant select on public.orders, public.order_notifications to service_role;

create policy "Administrators read orders" on public.orders
  for select to authenticated using ((select private.is_admin()));
create policy "Administrators update orders" on public.orders
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Administrators read notifications" on public.order_notifications
  for select to authenticated using ((select private.is_admin()));
create policy "Users see their own administrator entry" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

-- Storefront ----------------------------------------------------------------

-- outcome: created | duplicate | changed (same checkout, edited details) | limited
create function public.place_order(
  p_key uuid,
  p_name text,
  p_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_product text,
  p_quantity integer,
  p_unit_price integer,
  p_delivery integer,
  p_payment text,
  p_channels text[]
) returns table (id uuid, reference text, outcome text)
language plpgsql security definer set search_path = '' as $$
declare
  existing public.orders;
  new_id uuid;
  new_reference text;
begin
  -- Serialise simultaneous submissions of one checkout, then of one customer.
  perform pg_advisory_xact_lock(hashtextextended(p_key::text, 1));
  perform pg_advisory_xact_lock(hashtextextended(p_phone, 2));

  select o.* into existing from public.orders o where o.idempotency_key = p_key;
  if found then
    return query select existing.id, existing.reference,
      case when (existing.customer_name, existing.phone, existing.city, existing.address, existing.quantity)
             = (p_name, p_phone, p_city, p_address, p_quantity)
            and existing.notes is not distinct from p_notes
        then 'duplicate' else 'changed' end;
    return;
  end if;

  -- The same request again from another tab or after a page reload.
  select o.* into existing from public.orders o
  where o.phone = p_phone and o.quantity = p_quantity and o.address = p_address and o.city = p_city
    and o.status <> 'cancelled' and o.created_at > now() - interval '10 minutes'
  order by o.created_at desc limit 1;
  if found then
    return query select existing.id, existing.reference, 'duplicate'::text;
    return;
  end if;

  if (select count(*) from public.orders o
      where o.phone = p_phone and o.created_at > now() - interval '1 day') >= 5 then
    return query select null::uuid, null::text, 'limited'::text;
    return;
  end if;

  loop
    new_reference := upper(left(replace(gen_random_uuid()::text, '-', ''), 8));
    exit when not exists (select 1 from public.orders o where o.reference = new_reference);
  end loop;

  insert into public.orders (
    reference, idempotency_key, customer_name, phone, city, address, notes,
    product, quantity, unit_price_centimes, delivery_centimes, payment_method
  ) values (
    new_reference, p_key, p_name, p_phone, p_city, p_address, p_notes,
    p_product, p_quantity, p_unit_price, p_delivery, p_payment
  ) returning orders.id into new_id;

  -- Same transaction: an order can never be saved without its notification.
  insert into public.order_notifications (order_id, channel)
  select new_id, c from unnest(p_channels) as c;

  return query select new_id, new_reference, 'created'::text;
end $$;

create function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  bucket timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  total integer;
begin
  insert into private.rate_limits as r (key, window_start) values (p_key, bucket)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into total;
  if random() < 0.02 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;
  return total <= p_limit;
end $$;

-- Notification outbox -------------------------------------------------------

create function public.claim_notifications(p_limit integer)
returns table (id uuid, order_id uuid, channel text, attempts integer)
language plpgsql security definer set search_path = '' as $$
begin
  -- A worker that died on its last attempt.
  update public.order_notifications n
  set status = 'failed', last_error = coalesce(n.last_error, 'interrupted')
  where n.status = 'sending' and n.next_attempt_at <= now() and n.attempts >= 12;

  -- While sending, next_attempt_at is the lease: an interrupted send is retried after it.
  return query
  update public.order_notifications n
  set status = 'sending', attempts = n.attempts + 1, next_attempt_at = now() + interval '2 minutes'
  where n.id in (
    select d.id from public.order_notifications d
    where d.status in ('pending', 'sending') and d.next_attempt_at <= now()
    order by d.next_attempt_at
    limit p_limit
    for update skip locked
  )
  returning n.id, n.order_id, n.channel, n.attempts;
end $$;

create function public.finish_notification(
  p_id uuid, p_attempt integer, p_error text, p_retry_after integer default null
) returns void
language sql security definer set search_path = '' as $$
  update public.order_notifications n set
    status = case when p_error is null then 'sent' when n.attempts >= 12 then 'failed' else 'pending' end,
    sent_at = case when p_error is null then now() end,
    last_error = left(p_error, 300),
    next_attempt_at = now() + greatest(
      least(interval '1 minute' * power(2, n.attempts - 1), interval '6 hours'),
      make_interval(secs => coalesce(p_retry_after, 0)))
  where n.id = p_id and n.status = 'sending' and n.attempts = p_attempt;
$$;

create function public.retry_notifications(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.order_notifications
  set status = 'pending', attempts = 0, next_attempt_at = now()
  where order_id = p_order and status in ('pending', 'failed');
end $$;

-- Dashboard (security invoker: Row Level Security applies) -------------------

create function public.order_stats()
returns table (total bigint, new bigint, confirmed bigint, shipped bigint, delivered bigint,
  cancelled bigint, revenue_centimes bigint)
language sql stable set search_path = '' as $$
  select count(*),
    count(*) filter (where status = 'new'),
    count(*) filter (where status = 'confirmed'),
    count(*) filter (where status = 'shipped'),
    count(*) filter (where status = 'delivered'),
    count(*) filter (where status = 'cancelled'),
    coalesce(sum(total_centimes) filter (where status = 'delivered'), 0)::bigint
  from public.orders;
$$;

create function public.order_cities() returns setof text
language sql stable set search_path = '' as $$
  select distinct city from public.orders order by city;
$$;

create function public.search_orders(
  p_search text default null,
  p_phone text default null,
  p_city text default null,
  p_status public.order_status default null,
  p_from date default null,
  p_to date default null,
  p_limit integer default 25,
  p_offset integer default 0
) returns table (
  id uuid, reference text, customer_name text, phone text, city text, address text, notes text,
  product text, quantity integer, unit_price_centimes integer, delivery_centimes integer,
  total_centimes integer, payment_method text, status public.order_status,
  created_at timestamptz, updated_at timestamptz, matches bigint
)
language sql stable set search_path = '' as $$
  select o.id, o.reference, o.customer_name, o.phone, o.city, o.address, o.notes, o.product,
    o.quantity, o.unit_price_centimes, o.delivery_centimes, o.total_centimes, o.payment_method,
    o.status, o.created_at, o.updated_at, count(*) over ()
  from public.orders o
  where (p_search is null
      or position(lower(p_search) in lower(o.customer_name)) > 0
      or position(upper(p_search) in o.reference) > 0
      or (p_phone is not null and position(p_phone in o.phone) > 0))
    and (p_city is null or o.city = p_city)
    and (p_status is null or o.status = p_status)
    and (p_from is null or o.created_at >= p_from::timestamp at time zone 'Africa/Casablanca')
    and (p_to is null or o.created_at < (p_to + 1)::timestamp at time zone 'Africa/Casablanca')
  order by o.created_at desc, o.id
  limit least(greatest(p_limit, 1), 1000) offset greatest(p_offset, 0);
$$;

-- Functions are executable by everyone unless revoked.
revoke all on function
  public.place_order(uuid, text, text, text, text, text, text, integer, integer, integer, text, text[]),
  public.hit_rate_limit(text, integer, integer),
  public.claim_notifications(integer),
  public.finish_notification(uuid, integer, text, integer),
  public.retry_notifications(uuid),
  public.order_stats(),
  public.order_cities(),
  public.search_orders(text, text, text, public.order_status, date, date, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.place_order(uuid, text, text, text, text, text, text, integer, integer, integer, text, text[]),
  public.hit_rate_limit(text, integer, integer),
  public.claim_notifications(integer),
  public.finish_notification(uuid, integer, text, integer)
to service_role;
grant execute on function
  public.retry_notifications(uuid),
  public.order_stats(),
  public.order_cities(),
  public.search_orders(text, text, text, public.order_status, date, date, integer, integer)
to authenticated;
