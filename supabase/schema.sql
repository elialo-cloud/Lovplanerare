-- Lovplaneraren: shared plans without user accounts.
-- Anyone who can access the website can read, create, edit and delete plans.
-- Keep RLS enabled; access is limited to the public plans table.

drop index if exists public.saved_plans_user_updated_idx;

drop policy if exists "Users can read their saved plans" on public.saved_plans;
drop policy if exists "Users can create their saved plans" on public.saved_plans;
drop policy if exists "Users can update their saved plans" on public.saved_plans;
drop policy if exists "Users can delete their saved plans" on public.saved_plans;
drop policy if exists "Public can read saved plans" on public.saved_plans;
drop policy if exists "Public can create saved plans" on public.saved_plans;
drop policy if exists "Public can update saved plans" on public.saved_plans;
drop policy if exists "Public can delete saved plans" on public.saved_plans;

alter table public.saved_plans drop column if exists user_id;

alter table public.saved_plans enable row level security;

revoke all on table public.saved_plans from anon, authenticated;
grant select, insert, update, delete on table public.saved_plans to anon, authenticated;

create policy "Public can read saved plans"
  on public.saved_plans for select to anon, authenticated
  using (true);

create policy "Public can create saved plans"
  on public.saved_plans for insert to anon, authenticated
  with check (true);

create policy "Public can update saved plans"
  on public.saved_plans for update to anon, authenticated
  using (true) with check (true);

create policy "Public can delete saved plans"
  on public.saved_plans for delete to anon, authenticated
  using (true);

create index if not exists saved_plans_updated_idx
  on public.saved_plans (updated_at desc);
