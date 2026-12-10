-- =====================================================================
-- AXELERA · migration 0002
-- delivery_stats(): demo outcome logs (is_demo = true) no longer count
-- unless the caller asks for them. Production scores use real logs only.
-- =====================================================================

drop function if exists public.delivery_stats(integer, integer);

create or replace function public.delivery_stats(
  min_sellers  integer default 3,
  since_days   integer default 90,
  include_demo boolean default false
)
returns table (
  product_id     uuid,
  wilaya_id      smallint,      -- NULL row = all of Algeria
  sellers        bigint,
  orders         bigint,
  delivered      bigint,
  returned       bigint,
  delivered_rate numeric
)
language sql
stable
security definer
set search_path = public
as $$
  select o.product_id,
         o.wilaya_id,
         count(distinct o.user_id)                as sellers,
         sum(o.orders_total)                      as orders,
         sum(o.delivered)                         as delivered,
         sum(o.returned)                          as returned,
         round(sum(o.delivered)::numeric / nullif(sum(o.orders_total), 0), 4) as delivered_rate
  from public.outcome_logs o
  where o.period_end >= current_date - since_days
    and (include_demo or not o.is_demo)
  group by grouping sets ((o.product_id, o.wilaya_id), (o.product_id))
  having count(distinct o.user_id) >= min_sellers;
$$;

revoke all on function public.delivery_stats(integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.delivery_stats(integer, integer, boolean) to service_role;
