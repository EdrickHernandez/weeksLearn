-- Realtime evalúa las políticas de entregas desde un proceso interno.
-- SECURITY DEFINER permite que mi_rol() consulte el perfil actual aunque ese
-- proceso no tenga un GRANT directo sobre public.profiles.
create or replace function public.mi_rol()
returns text
language sql
stable
security definer
set search_path = ''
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
