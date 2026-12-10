-- =====================================================================
-- AXELERA · demo seed (illustrative data, NOT real)
-- Run AFTER migrations 0001 and 0002, in the Supabase SQL editor.
--
-- What it creates:
--   * 8 demo products (same ids and names as the dashboard's demo mode,
--     web/lib/demo/catalog.ts), flagged products.is_demo = true
--   * Winning scores for all of Algeria + 6 wilayas, flagged is_illustrative = true
--   * 2 demo local suppliers and their prices
--   * public.seed_demo_for_user(user_id): outcome logs, watchlist, alerts and a
--     saved profit calculation for ONE real account (e.g. the pitch account)
--
-- Every number here is made up and labelled as such in the UI.
-- Re-running is safe: it deletes the previous demo rows first.
-- To remove everything: run the block "UNSEED" at the bottom.
-- =====================================================================

begin;

-- ---------------------------------------------------------------- clean previous demo rows
delete from public.product_scores where is_illustrative;
delete from public.local_suppliers where notes = 'DEMO DATA';
delete from public.products where is_demo;   -- cascades to scores, prices, logs, watchlist...

-- ---------------------------------------------------------------- products
-- Signals per product (0–100; delivered as a 0–1 rate) drive the scores below.
create temporary table demo_seed_products (
  id uuid, slug text, name text, name_ar text, category_id smallint, description text,
  delivered numeric, demand int, margin int, competition int, sell_da int
) on commit drop;

insert into demo_seed_products values
 ('00000000-0000-4000-a000-000000000001','portable-blender','Portable blender','خلاط محمول',1,'USB-rechargeable personal blender, 380 ml.',0.79,84,72,46,3900),
 ('00000000-0000-4000-a000-000000000002','vegetable-chopper','Vegetable chopper','مفرمة خضار',1,'Manual pull-cord chopper with three blades.',0.74,71,64,58,2900),
 ('00000000-0000-4000-a000-000000000003','sensor-night-light','Motion sensor night light','مصباح ليلي بحساس حركة',1,'Magnetic LED strip that lights up when you walk by.',0.81,58,69,22,2400),
 ('00000000-0000-4000-a000-000000000004','ice-roller','Facial ice roller','أسطوانة ثلج للوجه',2,'Freezer-safe roller for the face and eyes.',0.68,77,81,63,1900),
 ('00000000-0000-4000-a000-000000000005','straightening-brush','Hair straightening brush','فرشاة فرد الشعر',2,'Ceramic heated brush, 5 temperature levels.',0.71,88,58,79,4500),
 ('00000000-0000-4000-a000-000000000006','scalp-massager','Electric scalp massager','جهاز تدليك فروة الرأس',2,'Waterproof rechargeable massager with 4 heads.',0.77,62,74,31,3200),
 ('00000000-0000-4000-a000-000000000007','magnetic-phone-holder','Magnetic phone holder','حامل هاتف مغناطيسي',5,'Dashboard and air-vent magnetic mount.',0.83,66,61,52,1800),
 ('00000000-0000-4000-a000-000000000008','mini-fan','Rechargeable mini fan','مروحة صغيرة قابلة للشحن',5,'Handheld fan with a desk stand, 3 speeds.',0.62,73,55,70,1700);

insert into public.products (id, name, name_ar, category_id, description, cover_path, is_demo)
select id, name, name_ar, category_id, description, 'demo/products/' || slug || '.svg', true
from demo_seed_products;

-- ---------------------------------------------------------------- scores
-- v1 formula (same as the worker, SUPABASE_WORKFLOW.md §4.4):
--   winning = 0.35·delivered + 0.25·demand + 0.25·margin + 0.15·(100 − competition)
-- Per-wilaya rows vary the signals a little, deterministically (hash of product + wilaya).
with w as (
  select id as wilaya_id, name_fr from public.wilayas
  where code in (16, 31, 19, 25, 9, 23)            -- Alger, Oran, Sétif, Constantine, Blida, Annaba
),
rows as (
  select p.*, w.wilaya_id, w.name_fr,
         -- deterministic jitter in [-1, 1)
         ((abs(hashtext(p.slug || w.wilaya_id)) % 1000) / 500.0 - 1) as j
  from demo_seed_products p cross join w
  union all
  select p.*, null::smallint, 'Algeria', 0 from demo_seed_products p
),
parts as (
  select id, wilaya_id, name_fr, demand, margin,
         least(0.95, greatest(0.35, delivered + j * 0.10))            as delivered_rate,
         least(100, greatest(0, competition + round(j * 15)::int))    as competition,
         (20 + (abs(hashtext(slug || coalesce(wilaya_id, 0))) % 140)) as sample_orders,
         (2 + (abs(hashtext(slug || 's' || coalesce(wilaya_id, 0))) % 6)) as sample_sellers
  from rows
)
insert into public.product_scores (
  product_id, wilaya_id, winning_score, demand_score, delivered_rate, margin_score,
  competition_score, active_pages, sample_orders, sample_sellers, is_illustrative, explanation
)
select id, wilaya_id,
       round(0.35 * delivered_rate * 100 + 0.25 * demand + 0.25 * margin + 0.15 * (100 - competition))::smallint,
       demand::smallint, round(delivered_rate, 4), margin::smallint, competition::smallint,
       round(competition * 0.6)::int,
       case when wilaya_id is null then sample_orders * 4 else sample_orders end,
       case when wilaya_id is null then sample_sellers * 2 else sample_sellers end,
       true,
       jsonb_build_object(
         'why', jsonb_build_array(
           format('Delivered %s%% in %s (illustrative)', round(delivered_rate * 100), name_fr),
           case when competition < 40 then 'Few pages selling it'
                when competition < 65 then 'Some competition'
                else 'Crowded: many pages already sell it' end,
           case when margin >= 65 then 'Healthy margin after delivery' else 'Thin margin: check your buy price' end
         ),
         'next_step', case when competition >= 65 then 'Look for a less crowded wilaya before testing'
                           else format('Test with a small batch in %s', name_fr) end
       )
from parts;

-- ---------------------------------------------------------------- local suppliers (demo)
insert into public.local_suppliers (id, name, wilaya_id, city, category_ids, notes, verified)
values
 ('00000000-0000-4000-b000-000000000001', 'Demo wholesaler · El Eulma',
  (select id from public.wilayas where code = 19), 'El Eulma', '{1,5}', 'DEMO DATA', true),
 ('00000000-0000-4000-b000-000000000002', 'Demo wholesaler · Alger',
  (select id from public.wilayas where code = 16), 'Alger', '{2,4}', 'DEMO DATA', true);

insert into public.local_supplier_prices (local_supplier_id, product_id, price_da, moq, lead_days)
values
 ('00000000-0000-4000-b000-000000000001','00000000-0000-4000-a000-000000000001',1650,10,2),
 ('00000000-0000-4000-b000-000000000001','00000000-0000-4000-a000-000000000002',1100,20,2),
 ('00000000-0000-4000-b000-000000000001','00000000-0000-4000-a000-000000000003', 780,20,3),
 ('00000000-0000-4000-b000-000000000001','00000000-0000-4000-a000-000000000007', 520,50,2),
 ('00000000-0000-4000-b000-000000000001','00000000-0000-4000-a000-000000000008', 850,30,2),
 ('00000000-0000-4000-b000-000000000002','00000000-0000-4000-a000-000000000004', 450,30,1),
 ('00000000-0000-4000-b000-000000000002','00000000-0000-4000-a000-000000000005',2300,10,3),
 ('00000000-0000-4000-b000-000000000002','00000000-0000-4000-a000-000000000006',1400,10,2);

-- ---------------------------------------------------------------- per-account demo data
create or replace function public.seed_demo_for_user(p_user uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  oran   smallint := (select id from wilayas where code = 31);
  setif  smallint := (select id from wilayas where code = 19);
  alger  smallint := (select id from wilayas where code = 16);
  blender uuid := '00000000-0000-4000-a000-000000000001';
  roller  uuid := '00000000-0000-4000-a000-000000000004';
  light   uuid := '00000000-0000-4000-a000-000000000003';
  wk int;
begin
  if not exists (select 1 from auth.users where id = p_user) then
    raise exception 'No auth user with id %', p_user;
  end if;

  delete from outcome_logs where user_id = p_user and is_demo;
  delete from watchlist    where user_id = p_user and product_id in (select id from products where is_demo);
  delete from alerts       where user_id = p_user and data ->> 'demo' = 'true';
  delete from profit_calcs where user_id = p_user and label like 'Demo:%';

  update profiles set home_wilaya_id = coalesce(home_wilaya_id, oran),
                      category_ids = case when category_ids = '{}' then '{1,2}' else category_ids end,
                      onboarded = true
  where id = p_user;

  -- 6 weeks of illustrative results
  for wk in 0..5 loop
    insert into outcome_logs (user_id, product_id, wilaya_id, period_start, period_end,
                              orders_total, delivered, returned, sell_price_da, buy_price_da,
                              ad_spend_da, delivery_fee_da, return_fee_da, channel, is_demo)
    values
     (p_user, blender, oran,  current_date - (wk + 1) * 7, current_date - wk * 7 - 1,
      30 + wk * 3, 23 + wk * 2, 5 + (wk % 3), 3900, 1650, 9000 + wk * 500, 600, 250, 'facebook', true),
     (p_user, blender, setif, current_date - (wk + 1) * 7, current_date - wk * 7 - 1,
      18 + wk, 14 + wk, 3, 3900, 1650, 5000, 650, 250, 'tiktok', true),
     (p_user, roller,  alger, current_date - (wk + 1) * 7, current_date - wk * 7 - 1,
      25 + wk * 2, 16 + wk, 7 - (wk % 2), 1900, 450, 6000, 500, 200, 'instagram', true);
  end loop;

  insert into watchlist (user_id, product_id, wilaya_id) values
    (p_user, blender, oran), (p_user, light, setif), (p_user, roller, alger)
  on conflict do nothing;

  insert into alerts (user_id, product_id, wilaya_id, kind, title, body, data) values
    (p_user, roller, alger, 'saturation', 'Facial ice roller is getting crowded in Alger',
     'Many pages started selling it this month. Oran looks less crowded.', '{"demo": true}'),
    (p_user, light, setif, 'score_up', 'Motion sensor night light: score up in Sétif',
     'Delivered rate improved over the last two weeks.', '{"demo": true}'),
    (p_user, blender, oran, 'trending', 'Portable blender is trending in Oran',
     'More active ads than last week.', '{"demo": true}');

  insert into profit_calcs (user_id, product_id, wilaya_id, label, buy_price_da, sell_price_da,
                            ad_cost_per_order_da, delivery_fee_da, return_fee_da, refusal_rate)
  values (p_user, blender, oran, 'Demo: first test in Oran', 1650, 3900, 350, 600, 250, 0.20);

  return 'Demo data ready for ' || p_user;
end;
$$;

revoke all on function public.seed_demo_for_user(uuid) from public, anon, authenticated;

commit;

-- ---------------------------------------------------------------- how to use
-- 1. Sign up in the app with the pitch account.
-- 2. select public.seed_demo_for_user((select id from auth.users where email = 'pitch@example.com'));
--
-- UNSEED (removes every demo row):
--   begin;
--   delete from public.alerts where data ->> 'demo' = 'true';
--   delete from public.profit_calcs where label like 'Demo:%';
--   delete from public.product_scores where is_illustrative;
--   delete from public.local_suppliers where notes = 'DEMO DATA';
--   delete from public.products where is_demo;
--   drop function if exists public.seed_demo_for_user(uuid);
--   commit;
