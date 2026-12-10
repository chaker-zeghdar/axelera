-- =====================================================================
-- AXELERA · migration 0007: import partners + in-app chat (replaces WhatsApp)
--   import_partners       Algerian importers who bring products from China
--                         (price per kg, where they are, next flight…).
--   partner_conversations one chat per import request, between a seller and a partner.
--   partner_messages      the messages (Realtime). The first one is the ready-made request.
--   import_requests.partner_id  which partner the request went to.
-- The 3 partners inserted below are EXAMPLES for the pitch (is_demo = true): they answer
-- the first message automatically so the chat can be shown. Real partners: is_demo = false
-- (no auto-reply); replying for them comes with a partner page (option 2).
-- =====================================================================

create table if not exists public.import_partners (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  city             text,
  wilaya_id        smallint references public.wilayas(id),
  description      text,
  price_per_kg_da  integer not null check (price_per_kg_da > 0),
  trip_status      text not null check (trip_status in ('in_china', 'heading_to_china')),
  next_trip_date   date not null,            -- in_china: flight to Algeria; heading_to_china: flight to China
  return_date      date,                     -- heading_to_china: expected flight back to Algeria
  transit_days_min smallint,
  transit_days_max smallint,
  min_weight_kg    numeric(6,2) not null default 1,
  services         text[] not null default '{}',
  languages        text[] not null default '{}',
  rating           numeric(2,1) check (rating between 0 and 5),
  orders_done      integer not null default 0,
  is_demo          boolean not null default false,
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists import_partners_wilaya_idx on public.import_partners(wilaya_id);
drop trigger if exists import_partners_updated_at on public.import_partners;
create trigger import_partners_updated_at before update on public.import_partners
  for each row execute function public.set_updated_at();

alter table public.import_requests add column if not exists partner_id uuid
  references public.import_partners(id) on delete set null;
create index if not exists import_requests_partner_idx on public.import_requests(partner_id);

create table if not exists public.partner_conversations (
  id                bigint generated always as identity primary key,
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  partner_id        uuid not null references public.import_partners(id) on delete cascade,
  import_request_id bigint references public.import_requests(id) on delete set null,
  created_at        timestamptz not null default now(),
  last_message_at   timestamptz not null default now()
);
create index if not exists partner_conversations_user_idx on public.partner_conversations(user_id, last_message_at desc);
create index if not exists partner_conversations_partner_idx on public.partner_conversations(partner_id);
create index if not exists partner_conversations_request_idx on public.partner_conversations(import_request_id);

create table if not exists public.partner_messages (
  id              bigint generated always as identity primary key,
  conversation_id bigint not null references public.partner_conversations(id) on delete cascade,
  sender          text not null check (sender in ('user', 'partner')),
  body            text not null check (length(body) between 1 and 4000),
  created_at      timestamptz not null default now(),
  read_at         timestamptz
);
create index if not exists partner_messages_conversation_idx on public.partner_messages(conversation_id, created_at);

-- ---------------------------------------------------------------- security
alter table public.import_partners       enable row level security;
alter table public.partner_conversations enable row level security;
alter table public.partner_messages      enable row level security;

drop policy if exists "read active partners" on public.import_partners;
create policy "read active partners" on public.import_partners for select to authenticated
  using (active or (select public.is_admin()));

drop policy if exists "own conversations" on public.partner_conversations;
create policy "own conversations" on public.partner_conversations for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "start own conversations" on public.partner_conversations;
create policy "start own conversations" on public.partner_conversations for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "read own messages" on public.partner_messages;
create policy "read own messages" on public.partner_messages for select to authenticated
  using (exists (select 1 from public.partner_conversations c where c.id = conversation_id
                 and (c.user_id = (select auth.uid()) or (select public.is_admin()))));
drop policy if exists "send own messages" on public.partner_messages;
create policy "send own messages" on public.partner_messages for insert to authenticated
  with check (sender = 'user' and exists (select 1 from public.partner_conversations c
              where c.id = conversation_id and c.user_id = (select auth.uid())));

-- ---------------------------------------------------------------- triggers
-- Keep the conversation list ordered by the latest message.
create or replace function public.touch_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.partner_conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$;
drop trigger if exists partner_messages_touch on public.partner_messages;
create trigger partner_messages_touch after insert on public.partner_messages
  for each row execute function public.touch_conversation();

-- Example partners answer the first message automatically (pitch demo only).
create or replace function public.demo_partner_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  p public.import_partners;
  ref text;
begin
  if new.sender <> 'user' then return new; end if;
  select ip.* into p from public.partner_conversations c
    join public.import_partners ip on ip.id = c.partner_id where c.id = new.conversation_id;
  if not found or not p.is_demo then return new; end if;
  if exists (select 1 from public.partner_messages m
             where m.conversation_id = new.conversation_id and m.sender = 'partner') then
    return new;
  end if;
  select 'AX-' || c.import_request_id into ref from public.partner_conversations c where c.id = new.conversation_id;
  insert into public.partner_messages (conversation_id, sender, body, created_at)
  values (new.conversation_id, 'partner',
    'Bonjour, merci pour votre demande' || coalesce(' ' || ref, '') || ' ! ' ||
    case when p.trip_status = 'in_china'
      then 'Je suis en Chine en ce moment, mon prochain vol vers l''Algérie est le ' || to_char(p.next_trip_date, 'DD/MM') || '. '
      else 'Je pars en Chine le ' || to_char(p.next_trip_date, 'DD/MM') || ', retour prévu le ' || coalesce(to_char(p.return_date, 'DD/MM'), '—') || '. '
    end ||
    'Le transport est à ' || p.price_per_kg_da || ' DA/kg. Je vérifie le prix et le poids avec le fournisseur et je vous envoie le devis complet très vite.',
    new.created_at + interval '2 seconds');
  return new;
end;
$$;
drop trigger if exists partner_messages_demo_reply on public.partner_messages;
create trigger partner_messages_demo_reply after insert on public.partner_messages
  for each row execute function public.demo_partner_reply();

revoke execute on function public.touch_conversation() from public, anon, authenticated;
revoke execute on function public.demo_partner_reply() from public, anon, authenticated;

-- Realtime: new messages appear in the open chat.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                     and schemaname = 'public' and tablename = 'partner_messages') then
    alter publication supabase_realtime add table public.partner_messages;
  end if;
end $$;

-- ---------------------------------------------------------------- example partners (pitch)
insert into public.import_partners (name, city, wilaya_id, description, price_per_kg_da, trip_status,
  next_trip_date, return_date, transit_days_min, transit_days_max, min_weight_kg, services, languages,
  rating, orders_done, is_demo)
select v.* from (values
  ('Sahara Cargo Express', 'Alger', (select id from public.wilayas where name_fr = 'Alger'),
   'Achat direct à Guangzhou et Yiwu, contrôle qualité avant envoi, livraison partout en Algérie.',
   1650, 'in_china', current_date + 8, null::date, 5, 8, 1.0,
   array['Achat chez le fournisseur', 'Contrôle qualité', 'Photos avant envoi', 'Livraison 69 wilayas'],
   array['fr', 'ar'], 4.8, 312, true),
  ('Djazair Import Line', 'Oran', (select id from public.wilayas where name_fr = 'Oran'),
   'Groupage hebdomadaire, idéal pour les petites quantités et les tests de produits.',
   1890, 'heading_to_china', current_date + 12, current_date + 30, 7, 12, 0.5,
   array['Groupage', 'Négociation des prix', 'Paiement à la livraison'],
   array['fr', 'ar', 'en'], 4.6, 187, true),
  ('El Eulma China Shuttle', 'Sétif', (select id from public.wilayas where name_fr = 'Sétif'),
   'Spécialiste électronique et articles de maison, gros volumes, dédouanement inclus.',
   1450, 'in_china', current_date + 18, null::date, 6, 10, 5.0,
   array['Gros volumes', 'Dédouanement inclus', 'Stock à El Eulma'],
   array['ar', 'fr'], 4.7, 254, true)
) as v(name, city, wilaya_id, description, price_per_kg_da, trip_status, next_trip_date, return_date,
       transit_days_min, transit_days_max, min_weight_kg, services, languages, rating, orders_done, is_demo)
where not exists (select 1 from public.import_partners where is_demo);
