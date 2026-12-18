---
name: 10-weeks-architecture
description: >-
  Mantener actualizado el mapa arquitectónico y de flujo de datos del proyecto
  Fullstack Starter de 10 semanas. Usar esta skill cuando se agregue, edite,
  renombre o elimine una ruta, feature, Server Function, schema Zod, servicio
  server-side, tabla o migración Supabase, política GRANT/RLS, suscripción
  Realtime, variable de entorno, script de importación, integración externa o
  flujo de autenticación; también cuando se solicite una vista general de la
  arquitectura o el origen y destino de los datos.
---

# Arquitectura del proyecto de 10 semanas

Esta skill mantiene una vista completa del MVP actual: desde las rutas y
componentes React hasta TanStack Start, Supabase Auth, PostgreSQL, RLS
(Row Level Security, seguridad a nivel de fila), Realtime y los procesos
administrativos como la importación de despachos.

El mapa debe describir **todo el proyecto existente**. No separar módulos entre
“producto real” y “scaffolding”: el repositorio completo es el MVP y cada pieza
presente debe quedar documentada según su comportamiento actual.

## Fuente de verdad

| Artefacto           | Ruta                                     | Regla                               |
| ------------------- | ---------------------------------------- | ----------------------------------- |
| Mapa arquitectónico | `docs/architecture/10-weeks-map.md`      | Única fuente de verdad que se edita |
| Diagramas           | Dentro de `10-weeks-map.md` como Mermaid | Deben reflejar el texto y el código |
| Skill               | Esta instrucción                         | Describe cómo mantener el mapa      |

No inventar módulos futuros. Si una convención menciona webhooks, OAuth,
workers o jobs que todavía no existen en el código, documentarlos como
“planificado” solamente si el roadmap los identifica explícitamente; de lo
contrario, no incluirlos en el mapa actual.

## Stack y capas reales

Usar estas capas, en este orden lógico:

1. **client** — React, TanStack Router, componentes, formularios y estado de UI.
2. **feature** — contratos Zod, lógica de dominio, queries y mutations de cada feature.
3. **server** — TanStack Start Server Functions, sesión, clientes Supabase y servicios.
4. **data** — Supabase Database/PostgreSQL, tablas, constraints, migraciones y RLS.
5. **realtime** — Supabase Realtime y la invalidación de caché de TanStack Query.
6. **external** — Supabase Auth, Supabase Storage si se utiliza, Vercel y proveedores externos reales.
7. **ops** — scripts, importadores, tests, CI y comandos de migración.

No crear una capa API Hono, un paquete `shared`, colas, cron jobs o bindings de
Cloudflare: no forman parte de la arquitectura actual.

## Inventario que debe mantenerse

### Rutas

Leer `src/routes/` y `src/routeTree.gen.ts`. Documentar cada ruta existente,
su guard `beforeLoad`, sus parámetros de URL y la pantalla que monta.

Como mínimo comprobar:

- `/` y sus filtros/paginación.
- `/login` y su redirección para usuarios autenticados.
- cualquier otra ruta registrada en el árbol generado.

### Providers y estado

Documentar en `src/routes/-root.tsx`:

- `QueryClientProvider`.
- `ReduxProvider`.
- Router y outlet.
- Devtools que solo existan en desarrollo.

Distinguir siempre:

- datos remotos y resultados de Server Functions → TanStack Query;
- estado local de formularios → componentes React;
- estado de UI global complejo → Redux Toolkit;
- filtros compartibles → parámetros de URL.

### Features

Para cada carpeta `src/features/<nombre>/`, documentar:

- `components/`: qué interfaz presenta y qué eventos produce;
- `schemas.ts`: contratos Zod y tipos inferidos;
- `service.ts`: transformaciones y reglas de dominio puras;
- `functions.ts`: Server Functions, validación, autorización y errores;
- `queries/`: lecturas y sus query keys;
- `mutations/`: escrituras e invalidaciones;
- cualquier integración Realtime o exportación.

La feature `despachos` debe detallar como mínimo los flujos de:

- listado, búsqueda, filtros y paginación;
- creación, edición y eliminación de despachos;
- bultos y pesos;
- registro y edición de entregas;
- estados derivados por existencia de entrega;
- exportación Excel;
- actualización por Realtime.

La feature `auth` debe detallar login, logout, lectura de sesión, perfil y rol.

### Frontera servidor

Leer siempre `src/server/` y verificar que el mapa refleje:

- creación del cliente Supabase con cookies y sesión del usuario;
- cliente con `SUPABASE_SERVICE_ROLE_KEY`, solo cuando realmente sea usado;
- lectura de usuario y perfil;
- servicios de dominio que consultan o escriben Supabase;
- generación server-side de archivos Excel.

La dirección normal del flujo es:

```text
componente React
  → hook TanStack Query
  → Server Function
  → validación Zod + autorización
  → servicio server-side
  → cliente Supabase
  → PostgreSQL/RLS
```

No describir `src/server/**` como importable desde componentes, queries,
mutations o rutas. El puente normal son las Server Functions de la feature.

### Supabase y PostgreSQL

Leer las migraciones, no inferir el esquema solo desde TypeScript. Documentar:

- tablas y relaciones;
- columnas relevantes para el dominio;
- claves foráneas, `CHECK`, `UNIQUE` y `ON DELETE`;
- evolución de columnas mediante migraciones;
- índices que cambien el comportamiento de consulta;
- tablas publicadas en Realtime.

Para cada tabla, separar explícitamente:

1. **GRANT (permisos de tabla):** operaciones permitidas al rol de base de datos,
   como `SELECT`, `INSERT`, `UPDATE` o `DELETE`.
2. **RLS (Row Level Security, seguridad a nivel de fila):** predicados que
   determinan qué filas puede leer o modificar el usuario autenticado.

No decir que RLS “otorga” permisos de tabla. Un flujo autorizado normalmente
necesita que ambas capas sean compatibles.

Documentar también el origen del rol actual (`profiles.rol`, JWT u otro), sin
mezclar el modelo final con referencias históricas de documentos anteriores.

### Realtime

Para cada suscripción, documentar:

- nombre del canal;
- tablas y eventos observados;
- archivo que crea la suscripción;
- qué query se invalida;
- qué datos vuelven a consultarse;
- qué políticas/grants hacen posible la lectura.

Indicar que Realtime es un mecanismo de notificación/revalidación si el código
no usa el evento como fuente de verdad. PostgreSQL y el refetch siguen siendo
la autoridad.

### Variables y despliegue

Leer `.env.example`, `src/lib/env.ts`, `src/server/env.ts`, `vite.config.ts`
y la documentación de deploy. Separar:

- variables públicas con prefijo `VITE_`;
- secretos solo-servidor;
- cookies de sesión;
- build Nitro;
- preview por Pull Request y producción desde `main` si esa configuración
  continúa vigente.

Nunca escribir valores reales de secretos, tokens, usuarios o datos de clientes.

### Scripts y operaciones

Documentar scripts que tengan impacto en datos o despliegue, especialmente:

- `pnpm db:new`;
- `pnpm db:reset`;
- `pnpm db:push`;
- `pnpm db:pull`;
- `pnpm db:diff`;
- `pnpm import:despachos`.

El importador debe describirse como proceso administrativo separado del tráfico
normal del navegador, incluyendo validación, `dry-run`, uso de service role,
idempotencia y límites de seguridad observados en el código.

## Convenciones del mapa

Cada módulo documentado debe incluir:

- **Ubicación:** ruta del repositorio.
- **Responsabilidad:** qué hace y qué no hace.
- **Entradas:** usuario, URL, formulario, cookie, Server Function, evento o archivo.
- **Salidas:** UI, query cache, respuesta, escritura, descarga o evento.
- **Transformaciones:** validación, normalización, conversión de nombres, hashing,
  paginación, agregación o generación de archivos.
- **Autorización:** guard de UI, comprobación server-side, GRANT y RLS aplicables.
- **Dependencias:** otros módulos que invoca o de los que recibe datos.
- **Fuente:** archivo o migración que demuestra el comportamiento.

Usar nombres de archivos reales y no nombres conceptuales inventados. Cuando
dos archivos implementen partes de un mismo flujo, mantenerlos como nodos
separados si tienen responsabilidades diferentes.

## Diagramas Mermaid mínimos

El mapa debe contener al menos:

1. Un diagrama de capas general.
2. Un flujo de autenticación.
3. Un flujo de lectura de despachos.
4. Un flujo de creación o actualización de despacho.
5. Un flujo de registro de entrega y Realtime.
6. Un flujo de exportación Excel.
7. Un diagrama de autorización que separe Server Function, GRANT y RLS.

Un diagrama no debe mostrar como activo algo que no exista en el código.

## Cuándo actualizar el mapa

Actualizarlo después de cualquier cambio que altere el flujo de datos, incluido:

- nueva, modificada o eliminada ruta;
- nuevo filtro, parámetro URL o guard;
- nuevo schema Zod o cambio de contrato;
- nueva query, mutation o invalidación;
- nueva Server Function o cambio de rol requerido;
- cambio en servicios server-side o exportación;
- nueva tabla, columna, relación, constraint, índice o migración;
- cambio en `GRANT`, RLS, `SECURITY DEFINER` o rol de usuario;
- nueva tabla/evento Realtime;
- cambio en cookies, variables de entorno o secretos;
- modificación del importador o de scripts que escriban datos;
- cambio de deploy, CI o build que altere el runtime.

Cambios puramente visuales, de copy o de estilos no requieren actualización,
salvo que cambien entradas, salidas, permisos o responsabilidades.

## Procedimiento obligatorio

1. Leer primero el código y las migraciones modificadas.
2. Seguir el flujo desde la entrada hasta la persistencia o salida.
3. Actualizar `docs/architecture/10-weeks-map.md`.
4. Revisar los cuatro ejes:
   - funcional: estados vacíos, errores, duplicados, concurrencia y límites;
   - seguridad: validación server-side, secretos, GRANT y RLS;
   - rendimiento: consultas, paginación, invalidaciones y generación de archivos;
   - mantenibilidad: responsabilidades, nombres, duplicación y fuentes históricas.
5. Buscar referencias obsoletas a nombres de rutas, funciones, tablas o roles.
6. Ejecutar como mínimo:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

7. Confirmar que el mapa no describe planes como funcionalidades existentes.
8. Revisar en conjunto el Markdown y los diagramas Mermaid.

## Qué no hacer

- No copiar la arquitectura de otro proyecto.
- No inventar API REST, Hono, paquetes compartidos, colas o cron jobs.
- No editar migraciones ya aplicadas para “corregir” el mapa.
- No documentar solamente componentes: seguir los datos hasta PostgreSQL.
- No usar la UI como única prueba de autorización.
- No afirmar que un usuario puede modificar filas sin verificar Server Functions,
  GRANT y RLS.
- No incluir secretos ni datos reales.
- No ocultar discrepancias entre documentación histórica y código final:
  registrarlas como evolución o deuda documental.
