-- Una entrega registrada puede editarse, pero nunca eliminarse.
drop policy if exists entregas_delete_admin on public.entregas;

-- Un despacho entregado tampoco puede eliminarse.
drop policy if exists despachos_delete_admin on public.despachos;
create policy despachos_delete_admin
on public.despachos
for delete
using (
  mi_rol() = 'admin'
  and user_id = auth.uid()
  and not exists (
    select 1
    from public.entregas e
    where e.despacho_id = id
  )
);
