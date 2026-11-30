-- El GRANT habilita el acceso a la tabla; RLS seguirá limitando la fila visible.
grant select on public.profiles to authenticated;
