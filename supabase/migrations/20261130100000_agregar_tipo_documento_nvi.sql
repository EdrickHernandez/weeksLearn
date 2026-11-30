do $$
declare
  restriccion text;
begin
  select conname
  into restriccion
  from pg_constraint
  where conrelid = 'public.despachos'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%tipo_documento%';

  if restriccion is not null then
    execute format('alter table public.despachos drop constraint %I', restriccion);
  end if;
end $$;

alter table public.despachos
  add constraint despachos_tipo_documento_check
  check (tipo_documento in ('factura', 'boleta', 'nvi'));
