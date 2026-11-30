-- Realtime evalúa las políticas de cambios usando el rol anon.
-- RLS sigue limitando las filas visibles de profiles.
grant select on public.profiles to anon;
