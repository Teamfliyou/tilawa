-- Totaux d'écoute anonymes : une ligne par jour, sourate, qari et plateforme.
-- Rien sur les personnes : ni compte, ni appareil, ni adresse, ni heure.
create table public.ecoutes_jour (
  jour date not null,
  sourate smallint not null check (sourate between 1 and 114),
  qari text not null check (length(qari) between 1 and 30),
  plateforme text not null check (plateforme in ('web', 'android')),
  ecoutes bigint not null default 0 check (ecoutes >= 0),
  secondes bigint not null default 0 check (secondes >= 0),
  primary key (jour, sourate, qari, plateforme)
);
alter table public.ecoutes_jour enable row level security;
revoke all on public.ecoutes_jour from public, anon, authenticated;
grant select, insert, update on public.ecoutes_jour to service_role;

-- Seul le serveur (clé secrète) appelle ces deux fonctions.
create function public.noter_ecoutes(p_plateforme text, p_lignes jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.ecoutes_jour as t (jour, sourate, qari, plateforme, ecoutes, secondes)
  select l.jour, l.sourate, l.qari, p_plateforme, sum(l.ecoutes), sum(l.secondes)
  from jsonb_to_recordset(p_lignes) as l(jour date, sourate smallint, qari text, ecoutes int, secondes int)
  group by l.jour, l.sourate, l.qari
  order by l.jour, l.sourate, l.qari
  on conflict (jour, sourate, qari, plateforme)
  do update set ecoutes = t.ecoutes + excluded.ecoutes, secondes = t.secondes + excluded.secondes;
$$;

create function public.lire_ecoutes(p_depuis date) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with p as (select * from public.ecoutes_jour where jour >= p_depuis)
  select jsonb_build_object(
    'debut', (select min(jour) from public.ecoutes_jour),
    'jours', (select coalesce(jsonb_agg(x order by x.cle), '[]') from (select jour as cle, sum(ecoutes) as ecoutes, sum(secondes) as secondes from p group by jour) x),
    'sourates', (select coalesce(jsonb_agg(x order by x.secondes desc, x.cle), '[]') from (select sourate as cle, sum(ecoutes) as ecoutes, sum(secondes) as secondes from p group by sourate) x),
    'qaris', (select coalesce(jsonb_agg(x order by x.secondes desc, x.cle), '[]') from (select qari as cle, sum(ecoutes) as ecoutes, sum(secondes) as secondes from p group by qari) x),
    'plateformes', (select coalesce(jsonb_agg(x order by x.secondes desc, x.cle), '[]') from (select plateforme as cle, sum(ecoutes) as ecoutes, sum(secondes) as secondes from p group by plateforme) x)
  );
$$;
revoke all on function public.noter_ecoutes(text, jsonb) from public, anon, authenticated;
revoke all on function public.lire_ecoutes(date) from public, anon, authenticated;
grant execute on function public.noter_ecoutes(text, jsonb) to service_role;
grant execute on function public.lire_ecoutes(date) to service_role;
