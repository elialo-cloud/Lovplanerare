-- Lovplaneraren: shared plans without user accounts.
-- Visitors can read, create and edit shared plans. Deletion requires a PIN.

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
grant select, insert, update on table public.saved_plans to anon, authenticated;

create policy "Public can read saved plans"
  on public.saved_plans for select to anon, authenticated
  using (true);

create policy "Public can create saved plans"
  on public.saved_plans for insert to anon, authenticated
  with check (true);

create policy "Public can update saved plans"
  on public.saved_plans for update to anon, authenticated
  using (true) with check (true);

create index if not exists saved_plans_updated_idx
  on public.saved_plans (updated_at desc);

-- Enable Supabase Realtime events for shared holiday plans.
do $realtime$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'saved_plans'
  ) then
    alter publication supabase_realtime add table public.saved_plans;
  end if;
end;
$realtime$;


-- Store only a bcrypt hash of the deletion PIN in a private schema.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.app_security_settings (
  setting_key text primary key,
  setting_value text not null
);
revoke all on table private.app_security_settings from public, anon, authenticated;

-- IMPORTANT: Replace BYT_UT_TILL_EGEN_PIN with your own 6–8 digit PIN before running this SQL.
insert into private.app_security_settings (setting_key, setting_value)
values ('delete_pin_hash', extensions.crypt('BYT_UT_TILL_EGEN_PIN', extensions.gen_salt('bf')))
on conflict (setting_key) do update
set setting_value = excluded.setting_value;

create or replace function public.delete_saved_plan_with_pin(p_plan_id uuid, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_hash text;
begin
  select setting_value
    into stored_hash
    from private.app_security_settings
    where setting_key = 'delete_pin_hash';

  if stored_hash is null
     or p_pin is null
     or extensions.crypt(p_pin, stored_hash) is distinct from stored_hash then
    return false;
  end if;

  delete from public.saved_plans where id = p_plan_id;
  return found;
end;
$$;

revoke all on function public.delete_saved_plan_with_pin(uuid, text) from public, anon, authenticated;
grant execute on function public.delete_saved_plan_with_pin(uuid, text) to anon, authenticated;
