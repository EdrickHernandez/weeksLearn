-- La tabla profiles es la fuente de verdad del rol de negocio.

alter table public.profiles
  add column if not exists rol text;

-- Conservamos el admin existente y convertimos cualquier rol antiguo de
-- observación en vendedor. Los demás usuarios también quedan como vendedor.
update public.profiles p
set rol = case
  when (select u.raw_app_meta_data ->> 'rol'
        from auth.users u
        where u.id = p.id) = 'admin' then 'admin'
  else 'vendedor'
end
where p.rol is null;

alter table public.profiles
  alter column rol set default 'vendedor',
  alter column rol set not null;

alter table public.profiles
  add constraint profiles_rol_check
  check (rol in ('admin', 'vendedor'));

-- El rol ya no se obtiene del JWT, que puede estar desactualizado.
create or replace function public.mi_rol()
returns text
language sql
stable
as $$
  select coalesce(
    (
      select p.rol
      from public.profiles p
      where p.id = auth.uid()
    ),
    '(sin rol)'
  );
$$;

-- Un usuario autenticado no puede cambiar su propio rol desde la API.
-- Los cambios administrativos se realizan manualmente desde Supabase.
create or replace function public.proteger_rol_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.rol is distinct from new.rol and auth.uid() is not null then
    raise exception 'El rol solo puede cambiarse desde la administración del proyecto';
  end if;

  return new;
end;
$$;

drop trigger if exists proteger_rol_profile on public.profiles;
create trigger proteger_rol_profile
before update on public.profiles
for each row
execute function public.proteger_rol_profile();

-- Los roles admin y vendedor pueden leer despachos y sus bultos.
drop policy if exists select_conocidos on public.despachos;
create policy select_conocidos
on public.despachos
for select
using (mi_rol() in ('admin', 'vendedor'));

drop policy if exists select_bultos_conocidos on public.despacho_bultos;
create policy select_bultos_conocidos
on public.despacho_bultos
for select
using (mi_rol() in ('admin', 'vendedor'));

drop policy if exists entregas_select_conocidas on public.entregas;
create policy entregas_select_conocidas
on public.entregas
for select
using (mi_rol() in ('admin', 'vendedor'));
