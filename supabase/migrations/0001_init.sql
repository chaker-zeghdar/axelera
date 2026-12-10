-- =====================================================================
-- AXELERA · Supabase schema v1
-- Run once on a fresh Supabase project (SQL editor or `supabase db push`).
--
-- Contents
--   0. Extensions and helpers
--   1. Reference data: wilayas, categories
--   2. Accounts: profiles (linked to auth.users)
--   3. Product catalogue: products
--   4. Creatives index (teammate's Product Finder): index_jobs, items,
--      tiktok_details, meta_ad_details, ad_media, frames
--   5. Photo search: searches, search_results, match_frames()
--   6. Sourcing caches: store_results, supplier_offers, supplier_offer_details
--   7. Local sourcing: local_suppliers, local_supplier_prices, product_suppliers
--   8. Delivered score: outcome_logs, product_scores, delivery_stats()
--   9. Seller tools: profit_calcs, ad_kits, watchlist, alerts
--  10. Landing page: waitlist
--  11. Costs: api_usage, monthly_spend view
--  12. Row Level Security
--  13. Storage buckets and policies
--  14. App settings
--  15. Realtime publication
--
-- Rules
--   * The browser uses the anon key + the user's session: RLS applies.
--   * The worker (VPS, Python) uses the service_role key: it bypasses RLS.
--     Shared/cached tables have NO insert/update policies on purpose,
--     so only the worker can write them.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Extensions and helpers
-- ---------------------------------------------------------------------
create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 1. Reference data
-- ---------------------------------------------------------------------
create table public.wilayas (
  id                    smallint generated always as identity primary key,
  code                  smallint unique,          -- official number (1..69); NULL until verified
  name_fr               text not null unique,
  name_ar               text not null,
  example_delivery_fee_da integer,                -- TODO: fill with real fees (home delivery)
  example_stopdesk_fee_da integer,                -- TODO: fill with real fees (stop desk)
  is_new_2026           boolean not null default false
);

comment on table public.wilayas is
  '69 wilayas (loi n° 26-06, avril 2026). Codes 59-69 left NULL: sources disagree, verify in the Journal officiel n° 25.';

insert into public.wilayas (code, name_fr, name_ar) values
 (1,'Adrar','أدرار'),(2,'Chlef','الشلف'),(3,'Laghouat','الأغواط'),(4,'Oum El Bouaghi','أم البواقي'),
 (5,'Batna','باتنة'),(6,'Béjaïa','بجاية'),(7,'Biskra','بسكرة'),(8,'Béchar','بشار'),
 (9,'Blida','البليدة'),(10,'Bouira','البويرة'),(11,'Tamanrasset','تمنراست'),(12,'Tébessa','تبسة'),
 (13,'Tlemcen','تلمسان'),(14,'Tiaret','تيارت'),(15,'Tizi Ouzou','تيزي وزو'),(16,'Alger','الجزائر'),
 (17,'Djelfa','الجلفة'),(18,'Jijel','جيجل'),(19,'Sétif','سطيف'),(20,'Saïda','سعيدة'),
 (21,'Skikda','سكيكدة'),(22,'Sidi Bel Abbès','سيدي بلعباس'),(23,'Annaba','عنابة'),(24,'Guelma','قالمة'),
 (25,'Constantine','قسنطينة'),(26,'Médéa','المدية'),(27,'Mostaganem','مستغانم'),(28,'M''Sila','المسيلة'),
 (29,'Mascara','معسكر'),(30,'Ouargla','ورقلة'),(31,'Oran','وهران'),(32,'El Bayadh','البيض'),
 (33,'Illizi','إليزي'),(34,'Bordj Bou Arréridj','برج بوعريريج'),(35,'Boumerdès','بومرداس'),(36,'El Tarf','الطارف'),
 (37,'Tindouf','تندوف'),(38,'Tissemsilt','تيسمسيلت'),(39,'El Oued','الوادي'),(40,'Khenchela','خنشلة'),
 (41,'Souk Ahras','سوق أهراس'),(42,'Tipaza','تيبازة'),(43,'Mila','ميلة'),(44,'Aïn Defla','عين الدفلى'),
 (45,'Naâma','النعامة'),(46,'Aïn Témouchent','عين تموشنت'),(47,'Ghardaïa','غرداية'),(48,'Relizane','غليزان'),
 (49,'Timimoun','تيميمون'),(50,'Bordj Badji Mokhtar','برج باجي مختار'),(51,'Ouled Djellal','أولاد جلال'),(52,'Béni Abbès','بني عباس'),
 (53,'In Salah','عين صالح'),(54,'In Guezzam','عين قزام'),(55,'Touggourt','تقرت'),(56,'Djanet','جانت'),
 (57,'El M''Ghair','المغير'),(58,'El Meniaa','المنيعة');

insert into public.wilayas (code, name_fr, name_ar, is_new_2026) values
 (null,'Aflou','أفلو',true),(null,'Barika','بريكة',true),(null,'El Kantara','القنطرة',true),
 (null,'Bir El Ater','بئر العاتر',true),(null,'El Aricha','العريشة',true),(null,'Ksar Chellala','قصر الشلالة',true),
 (null,'Aïn Oussara','عين وسارة',true),(null,'Messaad','مسعد',true),(null,'Ksar El Boukhari','قصر البخاري',true),
 (null,'Bou Saâda','بوسعادة',true),(null,'El Abiodh Sidi Cheikh','الأبيض سيدي الشيخ',true);

create table public.categories (
  id      smallint generated always as identity primary key,
  slug    text not null unique,
  name_en text not null,
  name_fr text not null,
  name_ar text not null
);

insert into public.categories (slug, name_en, name_fr, name_ar) values
 ('home-kitchen','Home & kitchen','Maison & cuisine','المنزل والمطبخ'),
 ('beauty','Beauty & care','Beauté & soins','التجميل والعناية'),
 ('fashion','Fashion & accessories','Mode & accessoires','الموضة والإكسسوارات'),
 ('kids','Kids & baby','Enfants & bébé','الأطفال والرضع'),
 ('electronics','Electronics accessories','Accessoires électroniques','إكسسوارات إلكترونية'),
 ('sports','Sports & outdoors','Sport & plein air','الرياضة والهواء الطلق'),
 ('auto','Car accessories','Accessoires auto','إكسسوارات السيارات'),
 ('health','Health & wellness','Santé & bien-être','الصحة والعافية'),
 ('other','Other','Autre','أخرى');

-- ---------------------------------------------------------------------
-- 2. Accounts
-- ---------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  full_name       text,
  role            text not null default 'user' check (role in ('user','admin')),
  plan            text not null default 'beta' check (plan in ('beta','free','pro','business')),
  language        text not null default 'fr' check (language in ('fr','ar','en')),
  home_wilaya_id  smallint references public.wilayas(id),
  category_ids    smallint[] not null default '{}',
  monthly_budget_usd numeric(10,2) not null default 5.00,   -- cap on paid API calls (Apify, Jina, SerpApi, LLM)
  onboarded       boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  last_login_at   timestamptz
);

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

-- Create a profile automatically for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Stop users from promoting themselves or changing their own plan/budget.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.plan := old.plan;
    new.monthly_budget_usd := old.monthly_budget_usd;
  end if;
  return new;
end;
$$;

create trigger profiles_protect before update on public.profiles
for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- 3. Products (groups every video, ad, store and supplier showing the same item)
-- ---------------------------------------------------------------------
create table public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  name_ar       text,
  category_id   smallint references public.categories(id),
  description   text,
  cover_path    text,                       -- Storage path in bucket product-images
  status        text not null default 'active' check (status in ('active','archived')),
  is_demo       boolean not null default false,  -- seeded/illustrative product
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index products_category_idx on public.products(category_id);
create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);

create trigger products_updated_at before update on public.products
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 4. Creatives index (teammate's tables, adapted: uuid users, product link)
-- ---------------------------------------------------------------------
create table public.index_jobs (
  id            bigint generated always as identity primary key,
  user_id       uuid references auth.users(id) on delete set null,
  source        text not null check (source in ('tiktok','meta')),
  keywords      text[] not null default '{}',
  hashtags      text[] not null default '{}',     -- TikTok only
  profiles      text[] not null default '{}',     -- TikTok only
  country       text,                             -- Meta only: ALL, DZ, FR...
  per_source    integer,
  apify_run_id  text,
  status        text not null default 'queued' check (status in ('queued','running','done','failed')),
  found         integer not null default 0,
  added         integer not null default 0,
  skipped       integer not null default 0,
  error         text,
  created_at    timestamptz not null default now(),
  started_at    timestamptz,
  finished_at   timestamptz
);

create index index_jobs_user_idx on public.index_jobs(user_id, created_at desc);

create table public.items (
  id            text primary key,                 -- TikTok video id, or meta_<adArchiveID>
  source        text not null check (source in ('tiktok','meta')),
  url           text not null,
  author        text,
  text          text,
  cover_url     text,
  plays         bigint not null default 0,
  created       timestamptz,
  product_id    uuid references public.products(id) on delete set null,
  index_job_id  bigint references public.index_jobs(id) on delete set null,
  indexed_at    timestamptz not null default now(),
  raw           jsonb
);

create index items_source_idx on public.items(source);
create index items_created_idx on public.items(created);
create index items_author_idx on public.items(author);
create index items_product_idx on public.items(product_id);

create table public.tiktok_details (
  item_id       text primary key references public.items(id) on delete cascade,
  video_id      text,
  likes         bigint,
  comments      bigint,
  shares        bigint,
  saves         bigint,
  duration_s    integer,
  hashtags      text[],
  music         text,
  author_name   text,
  author_fans   bigint,
  author_avatar text
);

create table public.meta_ad_details (
  item_id          text primary key references public.items(id) on delete cascade,
  ad_archive_id    text unique,
  is_active        boolean,
  start_date       date,
  end_date         date,
  days_running     integer,
  platforms        text[],
  countries        text[],
  cta              text,
  title            text,
  caption          text,
  link_description text,
  landing_url      text,
  display_format   text,
  page_url         text,
  page_likes       bigint,
  page_avatar      text,
  cards            jsonb
);

create index meta_ad_active_idx on public.meta_ad_details(is_active);
create index meta_ad_days_idx on public.meta_ad_details(days_running desc);

create table public.ad_media (
  id            bigint generated always as identity primary key,
  item_id       text not null references public.items(id) on delete cascade,
  kind          text not null check (kind in ('video','image','poster','card_image')),
  original_url  text,
  stored_path   text not null,                    -- Storage path in bucket ad-media
  bytes         integer,
  position      smallint not null default 0
);

create index ad_media_item_idx on public.ad_media(item_id, position);

create table public.frames (
  id            bigint generated always as identity primary key,
  item_id       text not null references public.items(id) on delete cascade,
  t_seconds     real,                             -- NULL for images, 0 for the cover
  thumb_path    text,                             -- Storage path in bucket thumbs
  embedding     extensions.vector(1024) not null  -- Jina embedding, normalised
);

create index frames_item_idx on public.frames(item_id);
create index frames_embedding_idx on public.frames
  using hnsw (embedding extensions.vector_cosine_ops);

-- ---------------------------------------------------------------------
-- 5. Photo search
-- ---------------------------------------------------------------------
create table public.searches (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  image_hash    text not null,                    -- sha256 of the uploaded JPEG
  image_path    text,                             -- Storage path: search-uploads/<user_id>/<hash>.jpg
  embedding     extensions.vector(1024),
  source_filter text not null default 'all' check (source_filter in ('all','tiktok','meta')),
  product_id    uuid references public.products(id) on delete set null,  -- set when the user saves it as a product
  status        text not null default 'queued' check (status in ('queued','running','done','failed')),
  error         text,
  created_at    timestamptz not null default now()
);

create index searches_user_idx on public.searches(user_id, created_at desc);
create index searches_hash_idx on public.searches(image_hash);

create table public.search_results (
  search_id     bigint not null references public.searches(id) on delete cascade,
  item_id       text not null references public.items(id) on delete cascade,
  rank          smallint not null,
  score         real not null,                    -- cosine similarity; >= 0.60 shown as "likely match"
  best_frame_id bigint references public.frames(id) on delete set null,
  verified      boolean,                          -- optional AI check
  primary key (search_id, item_id)
);

-- Nearest items for a photo. Uses the HNSW index first (top candidate frames),
-- then keeps the best frame per item. Call from the worker or via RPC.
create or replace function public.match_frames(
  query_embedding extensions.vector(1024),
  source_filter   text default 'all',
  match_count     integer default 30,
  candidate_count integer default 300
)
returns table (
  item_id    text,
  frame_id   bigint,
  t_seconds  real,
  thumb_path text,
  score      double precision
)
language plpgsql
volatile
set search_path = public, extensions
as $$
begin
  -- hnsw.ef_search must be >= the number of candidates we ask for (max 1000)
  perform set_config('hnsw.ef_search', least(greatest(candidate_count, 40), 1000)::text, true);

  return query
  with candidates as (
    select f.id, f.item_id, f.t_seconds, f.thumb_path,
           f.embedding <=> query_embedding as distance
    from public.frames f
    order by f.embedding <=> query_embedding
    limit candidate_count
  ),
  best as (
    select distinct on (c.item_id)
           c.item_id, c.id as frame_id, c.t_seconds, c.thumb_path, c.distance
    from candidates c
    join public.items i on i.id = c.item_id
    where source_filter = 'all' or i.source = source_filter
    order by c.item_id, c.distance
  )
  select b.item_id, b.frame_id, b.t_seconds, b.thumb_path, 1 - b.distance as score
  from best b
  order by b.distance
  limit match_count;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Sourcing caches (shared between users, written by the worker only)
-- ---------------------------------------------------------------------
create table public.store_results (
  id            bigint generated always as identity primary key,
  image_hash    text not null,
  country       text not null default 'dz',
  rank          smallint,
  title         text,
  url           text,
  shop          text,
  shop_icon     text,
  image_url     text,
  price_text    text,
  price_value   numeric(12,2),
  currency      text,
  in_stock      boolean,
  fetched_at    timestamptz not null default now()
);

create index store_results_key_idx on public.store_results(image_hash, country);

create table public.supplier_offers (
  id                 bigint generated always as identity primary key,
  image_hash         text not null,
  site               text not null check (site in ('1688','alibaba','aliexpress')),
  rank               smallint,
  product_url        text not null,
  title              text,
  price_usd          numeric(12,2),
  price_max_usd      numeric(12,2),
  original_price_usd numeric(12,2),
  discount_pct       smallint,
  moq                integer,
  sold               bigint,
  rating             real,
  reviews            integer,
  supplier_name      text,
  supplier_url       text,
  supplier_location  text,
  supplier_years     smallint,
  badge              text,
  similarity         real,
  images             text[],
  specs              jsonb,
  extra              jsonb,
  fetched_at         timestamptz not null default now()
);

create index supplier_offers_key_idx on public.supplier_offers(image_hash, site);
create index supplier_offers_url_idx on public.supplier_offers(product_url);

create table public.supplier_offer_details (
  product_url   text primary key,
  site          text not null check (site in ('1688','alibaba','aliexpress')),
  title         text,
  images        text[],
  video_url     text,
  price_tiers   jsonb,
  moq           integer,
  unit          text,
  variants      jsonb,
  sku_count     integer,
  stock         bigint,
  sold          bigint,
  specs         jsonb,
  shipping      jsonb,
  sample        jsonb,
  services      text[],
  supplier      jsonb,
  reviews       jsonb,
  fetched_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. Local sourcing (Algerian wholesalers)
-- ---------------------------------------------------------------------
create table public.local_suppliers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  wilaya_id     smallint references public.wilayas(id),
  city          text,                              -- e.g. El Eulma, Hamiz
  address       text,
  phone         text,
  whatsapp      text,
  category_ids  smallint[] not null default '{}',
  notes         text,
  verified      boolean not null default false,    -- set by an admin
  added_by      uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index local_suppliers_wilaya_idx on public.local_suppliers(wilaya_id);

create trigger local_suppliers_updated_at before update on public.local_suppliers
for each row execute function public.set_updated_at();

create table public.local_supplier_prices (
  id                uuid primary key default gen_random_uuid(),
  local_supplier_id uuid not null references public.local_suppliers(id) on delete cascade,
  product_id        uuid not null references public.products(id) on delete cascade,
  price_da          integer not null check (price_da >= 0),
  moq               integer,
  lead_days         smallint,
  observed_at       date not null default current_date,
  added_by          uuid references auth.users(id) on delete set null,
  created_at        timestamptz not null default now()
);

create index local_supplier_prices_product_idx on public.local_supplier_prices(product_id);

-- A seller's chosen sources for a product (one row per option they keep).
create table public.product_suppliers (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  product_id          uuid not null references public.products(id) on delete cascade,
  supplier_offer_id   bigint references public.supplier_offers(id) on delete cascade,
  local_supplier_id   uuid references public.local_suppliers(id) on delete cascade,
  is_preferred        boolean not null default false,
  note                text,
  created_at          timestamptz not null default now(),
  check (num_nonnulls(supplier_offer_id, local_supplier_id) = 1)
);

create index product_suppliers_user_idx on public.product_suppliers(user_id, product_id);

-- ---------------------------------------------------------------------
-- 8. Delivered score
-- ---------------------------------------------------------------------
-- A seller logs results in batches: "Portable blender, Oran, this week:
-- 40 orders, 31 delivered, 7 returned". Private to the seller.
create table public.outcome_logs (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  product_id      uuid not null references public.products(id) on delete cascade,
  wilaya_id       smallint not null references public.wilayas(id),
  period_start    date not null,
  period_end      date not null,
  orders_total    integer not null check (orders_total > 0),
  delivered       integer not null default 0 check (delivered >= 0),
  returned        integer not null default 0 check (returned >= 0),   -- refused at the door or sent back
  sell_price_da   integer check (sell_price_da >= 0),
  buy_price_da    integer check (buy_price_da >= 0),
  ad_spend_da     integer check (ad_spend_da >= 0),                   -- total for the batch
  delivery_fee_da integer check (delivery_fee_da >= 0),               -- per order
  return_fee_da   integer check (return_fee_da >= 0),                 -- per returned parcel
  channel         text check (channel in ('facebook','instagram','tiktok','website','other')),
  is_demo         boolean not null default false,
  created_at      timestamptz not null default now(),
  check (period_end >= period_start),
  check (delivered + returned <= orders_total)
);

create index outcome_logs_user_idx on public.outcome_logs(user_id, created_at desc);
create index outcome_logs_product_idx on public.outcome_logs(product_id, wilaya_id, period_end);

-- Computed by the worker. wilaya_id NULL = all of Algeria.
create table public.product_scores (
  id                 bigint generated always as identity primary key,
  product_id         uuid not null references public.products(id) on delete cascade,
  wilaya_id          smallint references public.wilayas(id),
  winning_score      smallint not null check (winning_score between 0 and 100),
  demand_score       smallint check (demand_score between 0 and 100),
  delivered_rate     numeric(5,4) check (delivered_rate between 0 and 1),
  margin_score       smallint check (margin_score between 0 and 100),
  competition_score  smallint check (competition_score between 0 and 100),  -- higher = more crowded
  active_pages       integer,          -- distinct pages/authors selling it (saturation)
  sample_orders      integer not null default 0,
  sample_sellers     integer not null default 0,
  is_illustrative    boolean not null default false,  -- true for seeded demo scores
  explanation        jsonb,            -- {"why": [...], "next_step": "..."} for the UI
  computed_at        timestamptz not null default now()
);

create unique index product_scores_unique_idx
  on public.product_scores(product_id, coalesce(wilaya_id, 0));
create index product_scores_rank_idx on public.product_scores(wilaya_id, winning_score desc);

-- Anonymised delivery stats across ALL sellers. Runs as definer so it can read
-- every outcome_log, but only returns groups with at least `min_sellers`
-- different sellers, so no single seller's numbers can be read back.
-- Use min_sellers = 3 in production; 1 only for the demo.
create or replace function public.delivery_stats(min_sellers integer default 3, since_days integer default 90)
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
  group by grouping sets ((o.product_id, o.wilaya_id), (o.product_id))
  having count(distinct o.user_id) >= min_sellers;
$$;

-- Only the worker (service_role) may call it.
revoke all on function public.delivery_stats(integer, integer) from public, anon, authenticated;
grant execute on function public.delivery_stats(integer, integer) to service_role;

-- ---------------------------------------------------------------------
-- 9. Seller tools
-- ---------------------------------------------------------------------
create table public.profit_calcs (
  id                 bigint generated always as identity primary key,
  user_id            uuid not null references auth.users(id) on delete cascade,
  product_id         uuid references public.products(id) on delete set null,
  wilaya_id          smallint references public.wilayas(id),
  label              text,
  buy_price_da       integer not null check (buy_price_da >= 0),
  sell_price_da      integer not null check (sell_price_da >= 0),
  ad_cost_per_order_da integer not null default 0 check (ad_cost_per_order_da >= 0),
  delivery_fee_da    integer not null default 0 check (delivery_fee_da >= 0),
  return_fee_da      integer not null default 0 check (return_fee_da >= 0),
  refusal_rate       numeric(5,4) not null check (refusal_rate between 0 and 1),
  -- results computed in the app (lib/profit.ts) and stored for history
  profit_per_delivered_da integer,
  profit_per_100_orders_da integer,
  breakeven_refusal_rate  numeric(5,4),
  created_at         timestamptz not null default now()
);

create index profit_calcs_user_idx on public.profit_calcs(user_id, created_at desc);

create table public.ad_kits (
  id                 bigint generated always as identity primary key,
  user_id            uuid not null references auth.users(id) on delete cascade,
  product_id         uuid references public.products(id) on delete set null,
  language           text not null check (language in ('darija','ar','fr')),
  tone               text,                       -- e.g. friendly, urgent, premium
  hook               text,
  body               text not null,
  cta                text,
  hashtags           text[],
  suggested_price_da integer,
  target_wilaya_ids  smallint[] not null default '{}',
  model              text,                       -- which LLM produced it
  input_tokens       integer,
  output_tokens      integer,
  is_favorite        boolean not null default false,
  created_at         timestamptz not null default now()
);

create index ad_kits_user_idx on public.ad_kits(user_id, created_at desc);

create table public.watchlist (
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid not null references public.products(id) on delete cascade,
  wilaya_id   smallint references public.wilayas(id),
  notify      boolean not null default true,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.alerts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid references public.products(id) on delete cascade,
  wilaya_id   smallint references public.wilayas(id),
  kind        text not null check (kind in ('saturation','score_up','score_down','trending','system')),
  title       text not null,
  body        text,
  data        jsonb,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index alerts_user_idx on public.alerts(user_id, read_at, created_at desc);

-- ---------------------------------------------------------------------
-- 10. Landing page waitlist
-- ---------------------------------------------------------------------
create table public.waitlist (
  id          bigint generated always as identity primary key,
  email       text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone       text check (phone is null or phone ~ '^0[5-7][0-9]{8}$'),
  wilaya_id   smallint references public.wilayas(id),
  source      text default 'landing',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 11. Costs
-- ---------------------------------------------------------------------
create table public.api_usage (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users(id) on delete set null,   -- NULL for system jobs
  provider    text not null check (provider in ('apify','jina','serpapi','llm')),
  action      text not null,   -- index_tiktok, index_meta, suppliers_1688, supplier_details, lens, embed, ad_kit...
  units       integer,
  cost_usd    numeric(10,4) not null default 0,
  ref         text,
  created_at  timestamptz not null default now()
);

create index api_usage_provider_idx on public.api_usage(provider, created_at);
create index api_usage_user_idx on public.api_usage(user_id, created_at);

-- This month's spend per user (security_invoker: RLS of api_usage applies).
create view public.monthly_spend
with (security_invoker = true) as
select user_id,
       date_trunc('month', created_at) as month,
       sum(cost_usd) as cost_usd,
       count(*)      as calls
from public.api_usage
group by user_id, date_trunc('month', created_at);

-- ---------------------------------------------------------------------
-- 12. Row Level Security
-- ---------------------------------------------------------------------
alter table public.wilayas                enable row level security;
alter table public.categories             enable row level security;
alter table public.profiles               enable row level security;
alter table public.products               enable row level security;
alter table public.index_jobs             enable row level security;
alter table public.items                  enable row level security;
alter table public.tiktok_details         enable row level security;
alter table public.meta_ad_details        enable row level security;
alter table public.ad_media               enable row level security;
alter table public.frames                 enable row level security;
alter table public.searches               enable row level security;
alter table public.search_results         enable row level security;
alter table public.store_results          enable row level security;
alter table public.supplier_offers        enable row level security;
alter table public.supplier_offer_details enable row level security;
alter table public.local_suppliers        enable row level security;
alter table public.local_supplier_prices  enable row level security;
alter table public.product_suppliers      enable row level security;
alter table public.outcome_logs           enable row level security;
alter table public.product_scores         enable row level security;
alter table public.profit_calcs           enable row level security;
alter table public.ad_kits                enable row level security;
alter table public.watchlist              enable row level security;
alter table public.alerts                 enable row level security;
alter table public.waitlist               enable row level security;
alter table public.api_usage              enable row level security;

-- Public reference data
create policy "wilayas readable by all"    on public.wilayas    for select to anon, authenticated using (true);
create policy "categories readable by all" on public.categories for select to anon, authenticated using (true);

-- Profiles
create policy "read own profile"   on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- Shared catalogue and caches: read for signed-in users, written by the worker only
create policy "read products"               on public.products               for select to authenticated using (true);
create policy "read items"                  on public.items                  for select to authenticated using (true);
create policy "read tiktok details"         on public.tiktok_details         for select to authenticated using (true);
create policy "read meta ad details"        on public.meta_ad_details        for select to authenticated using (true);
create policy "read ad media"               on public.ad_media               for select to authenticated using (true);
create policy "read frames"                 on public.frames                 for select to authenticated using (true);
create policy "read store results"          on public.store_results          for select to authenticated using (true);
create policy "read supplier offers"        on public.supplier_offers        for select to authenticated using (true);
create policy "read supplier offer details" on public.supplier_offer_details for select to authenticated using (true);
create policy "read product scores"         on public.product_scores         for select to authenticated using (true);

-- Sellers can create a product (e.g. "save this search as a product")
create policy "create product" on public.products for insert to authenticated with check (created_by = auth.uid());
create policy "edit own product" on public.products for update to authenticated
  using (created_by = auth.uid() or public.is_admin()) with check (created_by = auth.uid() or public.is_admin());

-- Index jobs: users see their own runs; admins see all. Created through the worker API.
create policy "read own index jobs" on public.index_jobs for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Searches: private per user. The browser creates the row; the worker fills it.
create policy "read own searches"   on public.searches for select to authenticated using (user_id = auth.uid());
create policy "create own searches" on public.searches for insert to authenticated with check (user_id = auth.uid());
create policy "update own searches" on public.searches for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own searches" on public.searches for delete to authenticated using (user_id = auth.uid());

create policy "read own search results" on public.search_results for select to authenticated
  using (exists (select 1 from public.searches s where s.id = search_id and s.user_id = auth.uid()));

-- Local suppliers: see verified ones and your own; add your own (unverified)
create policy "read local suppliers" on public.local_suppliers for select to authenticated
  using (verified or added_by = auth.uid() or public.is_admin());
create policy "add local supplier" on public.local_suppliers for insert to authenticated
  with check (added_by = auth.uid() and verified = false);
create policy "edit own local supplier" on public.local_suppliers for update to authenticated
  using (added_by = auth.uid() or public.is_admin())
  with check ((added_by = auth.uid() and verified = false) or public.is_admin());

create policy "read local prices" on public.local_supplier_prices for select to authenticated using (true);
create policy "add local price"   on public.local_supplier_prices for insert to authenticated with check (added_by = auth.uid());

-- Private seller data: full control over own rows
create policy "own product suppliers" on public.product_suppliers for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own outcome logs"      on public.outcome_logs      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own profit calcs"      on public.profit_calcs      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own ad kits"           on public.ad_kits           for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own watchlist"         on public.watchlist         for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Alerts: created by the worker; users read and mark as read
create policy "read own alerts"   on public.alerts for select to authenticated using (user_id = auth.uid());
create policy "update own alerts" on public.alerts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Waitlist: anyone can join, nobody can read it from the browser
create policy "join waitlist" on public.waitlist for insert to anon, authenticated with check (true);

-- Costs: users see their own spend; admins see everything
create policy "read own api usage" on public.api_usage for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------
-- 13. Storage buckets
--   search-uploads  private  photos users upload: <user_id>/<sha256>.jpg
--   thumbs          private  frame thumbnails (signed-in users read)
--   ad-media        private  saved ad videos/images (signed-in users read)
--   product-images  public   product covers
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('search-uploads', 'search-uploads', false, 10485760, array['image/jpeg','image/png','image/webp']),
  ('thumbs',         'thumbs',         false, 5242880,  array['image/jpeg','image/webp']),
  ('ad-media',       'ad-media',       false, 104857600, array['video/mp4','image/jpeg','image/png','image/webp']),
  ('product-images', 'product-images', true,  10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "upload own search photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'search-uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read own search photos" on storage.objects for select to authenticated
  using (bucket_id = 'search-uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own search photos" on storage.objects for delete to authenticated
  using (bucket_id = 'search-uploads' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "read thumbs and ad media" on storage.objects for select to authenticated
  using (bucket_id in ('thumbs', 'ad-media'));

-- product-images is public for reading; writes only by the worker (service_role).

-- ---------------------------------------------------------------------
-- 14. App settings (worker config the UI can read)
-- ---------------------------------------------------------------------
create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  note        text,
  updated_at  timestamptz not null default now()
);

alter table public.app_settings enable row level security;
create policy "read app settings" on public.app_settings for select to authenticated using (true);

insert into public.app_settings (key, value, note) values
  ('usd_to_dzd', 'null', 'TODO: set the rate the team decides to use for import cost estimates'),
  ('score_weights', '{"delivered":0.35,"demand":0.25,"margin":0.25,"competition":0.15}', 'Winning score v1 weights'),
  ('likely_match_threshold', '0.60', 'Photo search: score shown as likely match'),
  ('min_sellers_for_stats', '1', 'Demo value. Set to 3 in production (privacy)');

-- ---------------------------------------------------------------------
-- 15. Realtime: live status for searches, index jobs and alerts
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.searches, public.index_jobs, public.alerts;
  end if;
end;
$$;
