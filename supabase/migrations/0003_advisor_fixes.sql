-- =====================================================================
-- AXELERA · migration 0003: fixes from the Supabase advisors
--   1. Trigger-only functions are no longer callable through the API.
--   2. is_admin() is not callable by signed-out visitors.
--   3. set_updated_at() gets a fixed search_path.
--   4. RLS policies call auth.uid() / is_admin() once per query, not per row.
--   5. Indexes on the 21 foreign keys that had none.
-- Behaviour is unchanged: same rows allowed, same rows blocked.
-- =====================================================================

-- 1-2. Function privileges.
--      Trigger functions run from their triggers without EXECUTE being granted to anyone.
revoke execute on function public.handle_new_user()        from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.set_updated_at()         from public, anon, authenticated;
--      is_admin() is used inside RLS policies, so signed-in users keep EXECUTE.
revoke execute on function public.is_admin() from public, anon;
grant  execute on function public.is_admin() to authenticated;

-- 3. Fixed search_path.
alter function public.set_updated_at() set search_path = '';

-- 4. Policies: same conditions, evaluated once per statement.
alter policy "own ad kits" on public.ad_kits
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "read own alerts" on public.alerts
  using ((user_id = (select auth.uid())));
alter policy "update own alerts" on public.alerts
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "read own api usage" on public.api_usage
  using (((user_id = (select auth.uid())) OR (select public.is_admin())));
alter policy "read own index jobs" on public.index_jobs
  using (((user_id = (select auth.uid())) OR (select public.is_admin())));
alter policy "add local price" on public.local_supplier_prices
  with check ((added_by = (select auth.uid())));
alter policy "add local supplier" on public.local_suppliers
  with check (((added_by = (select auth.uid())) AND (verified = false)));
alter policy "edit own local supplier" on public.local_suppliers
  using (((added_by = (select auth.uid())) OR (select public.is_admin())))
  with check ((((added_by = (select auth.uid())) AND (verified = false)) OR (select public.is_admin())));
alter policy "read local suppliers" on public.local_suppliers
  using ((verified OR (added_by = (select auth.uid())) OR (select public.is_admin())));
alter policy "own outcome logs" on public.outcome_logs
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "own product suppliers" on public.product_suppliers
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "create product" on public.products
  with check ((created_by = (select auth.uid())));
alter policy "edit own product" on public.products
  using (((created_by = (select auth.uid())) OR (select public.is_admin())))
  with check (((created_by = (select auth.uid())) OR (select public.is_admin())));
alter policy "read own profile" on public.profiles
  using (((id = (select auth.uid())) OR (select public.is_admin())));
alter policy "update own profile" on public.profiles
  using (((id = (select auth.uid())) OR (select public.is_admin())))
  with check (((id = (select auth.uid())) OR (select public.is_admin())));
alter policy "own profit calcs" on public.profit_calcs
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "read own search results" on public.search_results
  using ((EXISTS ( SELECT 1 FROM searches s WHERE ((s.id = search_results.search_id) AND (s.user_id = (select auth.uid()))))));
alter policy "create own searches" on public.searches
  with check ((user_id = (select auth.uid())));
alter policy "delete own searches" on public.searches
  using ((user_id = (select auth.uid())));
alter policy "read own searches" on public.searches
  using ((user_id = (select auth.uid())));
alter policy "update own searches" on public.searches
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "own watchlist" on public.watchlist
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));

-- 5. Foreign-key indexes.
create index if not exists ad_kits_product_id_idx on public.ad_kits(product_id);
create index if not exists alerts_product_id_idx on public.alerts(product_id);
create index if not exists alerts_wilaya_id_idx on public.alerts(wilaya_id);
create index if not exists items_index_job_id_idx on public.items(index_job_id);
create index if not exists local_supplier_prices_added_by_idx on public.local_supplier_prices(added_by);
create index if not exists local_supplier_prices_local_supplier_id_idx on public.local_supplier_prices(local_supplier_id);
create index if not exists local_suppliers_added_by_idx on public.local_suppliers(added_by);
create index if not exists outcome_logs_wilaya_id_idx on public.outcome_logs(wilaya_id);
create index if not exists product_suppliers_local_supplier_id_idx on public.product_suppliers(local_supplier_id);
create index if not exists product_suppliers_product_id_idx on public.product_suppliers(product_id);
create index if not exists product_suppliers_supplier_offer_id_idx on public.product_suppliers(supplier_offer_id);
create index if not exists products_created_by_idx on public.products(created_by);
create index if not exists profiles_home_wilaya_id_idx on public.profiles(home_wilaya_id);
create index if not exists profit_calcs_product_id_idx on public.profit_calcs(product_id);
create index if not exists profit_calcs_wilaya_id_idx on public.profit_calcs(wilaya_id);
create index if not exists search_results_best_frame_id_idx on public.search_results(best_frame_id);
create index if not exists search_results_item_id_idx on public.search_results(item_id);
create index if not exists searches_product_id_idx on public.searches(product_id);
create index if not exists waitlist_wilaya_id_idx on public.waitlist(wilaya_id);
create index if not exists watchlist_product_id_idx on public.watchlist(product_id);
create index if not exists watchlist_wilaya_id_idx on public.watchlist(wilaya_id);
