create table public.etat_utilisateur (
  user_id uuid primary key references auth.users (id) on delete cascade,
  favoris smallint[] not null default '{}',
  reglages jsonb not null default '{}'::jsonb,
  position jsonb,
  modifie_le timestamptz not null default now(),
  constraint favoris_max check (cardinality(favoris) <= 114),
  constraint reglages_taille check (pg_column_size(reglages) < 8192),
  constraint position_taille check (position is null or pg_column_size(position) < 1024)
);
alter table public.etat_utilisateur enable row level security;
revoke all on public.etat_utilisateur from anon, authenticated;
grant select, insert, update, delete on public.etat_utilisateur to authenticated;
create policy "lire son etat" on public.etat_utilisateur for select to authenticated using ((select auth.uid()) = user_id);
create policy "creer son etat" on public.etat_utilisateur for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "modifier son etat" on public.etat_utilisateur for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "effacer son etat" on public.etat_utilisateur for delete to authenticated using ((select auth.uid()) = user_id);

create function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non connecte'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;
