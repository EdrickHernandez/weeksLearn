-- En el MVP todos los usuarios autenticados pueden ver las entregas de los
-- despachos visibles. La autorización de escritura continúa siendo exclusiva
-- del admin.
drop policy if exists entregas_select_conocidas on public.entregas;

create policy entregas_select_authenticated
on public.entregas
for select
to authenticated
using (true);
