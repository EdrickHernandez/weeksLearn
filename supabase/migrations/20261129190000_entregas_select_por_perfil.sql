-- Realtime necesita evaluar explícitamente qué perfiles pueden recibir cambios.
drop policy if exists entregas_select_conocidas on public.entregas;

create policy entregas_select_conocidas
on public.entregas
for select
using (
  exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.rol in ('admin', 'vendedor')
  )
);
