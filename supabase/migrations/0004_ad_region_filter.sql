-- =====================================================================
-- AXELERA · migration 0004: ad region filter for photo search
--   1. meta_ad_details.market: the Ad Library country an ad was indexed with
--      ('DZ', 'FR'…), or 'ALL' for the worldwide search. Same meaning as the
--      Product Finder's "Ads region" menu.
--   2. searches.market: the region a search asks for. NULL = all regions.
--   3. match_frames() gets a market argument and now applies both filters
--      (source and market) INSIDE the vector search, so a filtered search
--      still returns up to match_count items. Before, the source filter ran
--      after the 300 nearest frames were picked, so "Meta only" could return
--      few or no ads when TikTok frames filled the candidates.
-- TikTok videos have no region: the market filter applies to Meta ads only.
-- =====================================================================

-- 1. Region of each ad.
alter table public.meta_ad_details add column if not exists market text
  check (market is null or market = 'ALL' or market ~ '^[A-Z]{2}$');
create index if not exists meta_ad_market_idx on public.meta_ad_details(market);

-- 2. Region asked for by a search.
alter table public.searches add column if not exists market text
  check (market is null or market = 'ALL' or market ~ '^[A-Z]{2}$');

-- 3. Same name, one more argument: drop the old signature so calls stay unambiguous.
drop function if exists public.match_frames(extensions.vector, text, integer, integer);

create or replace function public.match_frames(
  query_embedding extensions.vector(1024),
  source_filter   text    default 'all',
  match_count     integer default 30,
  candidate_count integer default 300,
  market          text    default null      -- NULL = all regions; 'DZ', 'ALL'…: Meta ads of that region only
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
  -- hnsw.ef_search must be >= the number of candidates we ask for (max 1000).
  perform set_config('hnsw.ef_search', least(greatest(candidate_count, 40), 1000)::text, true);
  -- With a filter, keep scanning the index until enough rows pass it (pgvector >= 0.8).
  perform set_config('hnsw.iterative_scan', 'relaxed_order', true);

  if source_filter = 'all' and match_frames.market is null then
    -- No filter: the plain HNSW index scan, as in 0001.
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
      order by c.item_id, c.distance
    )
    select b.item_id, b.frame_id, b.t_seconds, b.thumb_path, 1 - b.distance as score
    from best b
    order by b.distance
    limit match_count;
  else
    -- Filtered: only frames of items that pass the filters are candidates.
    return query
    with candidates as (
      select f.id, f.item_id, f.t_seconds, f.thumb_path,
             f.embedding <=> query_embedding as distance
      from public.frames f
      join public.items i on i.id = f.item_id
      left join public.meta_ad_details m on m.item_id = f.item_id
      where (source_filter = 'all' or i.source = source_filter)
        and (match_frames.market is null or i.source <> 'meta' or m.market = match_frames.market)
      order by f.embedding <=> query_embedding
      limit candidate_count
    ),
    best as (
      select distinct on (c.item_id)
             c.item_id, c.id as frame_id, c.t_seconds, c.thumb_path, c.distance
      from candidates c
      order by c.item_id, c.distance
    )
    select b.item_id, b.frame_id, b.t_seconds, b.thumb_path, 1 - b.distance as score
    from best b
    order by b.distance
    limit match_count;
  end if;
end;
$$;
