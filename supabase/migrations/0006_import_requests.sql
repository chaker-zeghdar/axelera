-- =====================================================================
-- AXELERA · migration 0006: "Import with our partner" (option 1: WhatsApp)
--   A seller picks a China supplier offer and sends an import request to an Algerian
--   importer (Rabah Sourcing) on WhatsApp. The request is kept here so the seller can
--   follow it (status, the importer's order number), updated by the seller for now.
--   The partner's name / WhatsApp number live in app_settings.import_partner, so the
--   pitch placeholder number can be replaced without a deploy.
-- =====================================================================

create table if not exists public.import_requests (
  id                bigint generated always as identity primary key,
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  partner           text not null default 'rabah_sourcing',
  supplier_offer_id bigint references public.supplier_offers(id) on delete set null,
  product_id        uuid references public.products(id) on delete set null,
  title             text,
  product_url       text,
  image_url         text,
  unit_price_usd    numeric(12,2),
  quantity          integer not null check (quantity > 0),
  color             text,
  wilaya_id         smallint references public.wilayas(id),
  notes             text,
  status            text not null default 'sent'
                    check (status in ('sent','quote_received','ordered','delivered','cancelled')),
  partner_ref       text,                 -- the importer's order number, e.g. RS-1234
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists import_requests_user_idx on public.import_requests(user_id, created_at desc);
create index if not exists import_requests_offer_idx on public.import_requests(supplier_offer_id);
create index if not exists import_requests_product_idx on public.import_requests(product_id);
create index if not exists import_requests_wilaya_idx on public.import_requests(wilaya_id);

drop trigger if exists import_requests_updated_at on public.import_requests;
create trigger import_requests_updated_at before update on public.import_requests
  for each row execute function public.set_updated_at();

alter table public.import_requests enable row level security;
drop policy if exists "own import requests" on public.import_requests;
create policy "own import requests" on public.import_requests for all to authenticated
  using ((user_id = (select auth.uid())) or (select public.is_admin()))
  with check (user_id = (select auth.uid()));

insert into public.app_settings (key, value, note) values
  ('import_partner',
   '{"name": "Rabah Sourcing", "whatsapp": "+213 500 00 00 00", "website": "https://rabahsourcing.com/fr", "placeholder": true}',
   'Importer for "Import with our partner". PITCH PLACEHOLDER number: replace whatsapp with the real one once agreed.')
on conflict (key) do nothing;
