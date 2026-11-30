import { createServerFn } from '@tanstack/react-start'
import { getCurrentProfile, getUser } from '~/server/auth/session'
import type { AppRole } from '~/features/auth/schemas'
import { getSupabaseServerClient } from '~/server/db/supabase-server'
import * as repo from '~/server/services/despachos'
import { crearExcelDespachos } from '~/server/services/exportar-despachos'
import {
  createDespachoInputSchema,
  createEntregaInputSchema,
  updateEntregaInputSchema,
  despachoIdSchema,
  listadoDespachosInputSchema,
  updateDespachoInputSchema,
  type Despacho,
  type DespachoResult,
  type EntregaResult,
  type PaginaDespachos,
  type ServiceError,
  exportDespachosInputSchema,
} from './schemas'
import {
  buildDespachoBultosValues,
  buildDespachoInsert,
  buildDespachoUpdate,
  buildEntregaInsert,
  toDespacho,
} from './service'

/**
 * Server Functions de despachos: ÚNICO puente hacia src/server/**.
 * Cada entrada se valida con Zod (.validator) y cada handler verifica la
 * sesión (getUser). Respuesta tipada: DespachoResult<T> en vez de throws,
 * para que los hooks de TanStack Query puedan distinguir 401/404/500.
 */

function unauthorized(): { ok: false; error: ServiceError } {
  return {
    ok: false,
    error: { code: 'unauthorized', message: 'Sesión no válida o expirada.', status: 401 },
  }
}

function forbidden(): { ok: false; error: ServiceError } {
  return {
    ok: false,
    error: {
      code: 'forbidden',
      message: 'No tienes permisos para realizar esta operación.',
      status: 403,
    },
  }
}

async function tieneRol(user: NonNullable<Awaited<ReturnType<typeof getUser>>>, roles: AppRole[]) {
  const profile = await getCurrentProfile(user)
  return profile !== null && roles.includes(profile.rol)
}

function notFound(): { ok: false; error: ServiceError } {
  return {
    ok: false,
    error: { code: 'not_found', message: 'El despacho no existe o no te pertenece.', status: 404 },
  }
}

/** Mensaje completo y legible por operación: nada de componer frases. */
function dbError(mensaje: string): { ok: false; error: ServiceError } {
  return {
    ok: false,
    error: { code: 'db_error', message: mensaje, status: 500 },
  }
}

function conflict(mensaje: string): { ok: false; error: ServiceError } {
  return { ok: false, error: { code: 'conflict', message: mensaje, status: 409 } }
}

export const listDespachosFn = createServerFn({ method: 'GET' })
  .validator(listadoDespachosInputSchema)
  .handler(async ({ data }): Promise<DespachoResult<PaginaDespachos>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin', 'vendedor']))) return forbidden()
      const db = getSupabaseServerClient()
      // Los filtros ya llegaron validados y normalizados (fronteras ISO UTC,
      // página 1-based). El repo los compone en la query PostgREST y trae
      // el COUNT total para armar el paginador.
      const pagina = await repo.listDespachos(db, data)
      return {
        ok: true,
        data: { despachos: pagina.despachos.map(toDespacho), total: pagina.total },
      }
    } catch (error) {
      console.error('[despachos] list falló:', error)
      return dbError('No se pudieron cargar los despachos. Intenta de nuevo.')
    }
  })

export const getDespachoFn = createServerFn({ method: 'GET' })
  .validator(despachoIdSchema)
  .handler(async ({ data }): Promise<DespachoResult<Despacho>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin', 'vendedor']))) return forbidden()
      const db = getSupabaseServerClient()
      const row = await repo.getDespacho(db, user.id, data.id)
      if (!row) return notFound()
      return { ok: true, data: toDespacho(row) }
    } catch (error) {
      console.error('[despachos] get falló:', error)
      return dbError('No se pudo obtener el despacho. Intenta de nuevo.')
    }
  })

export const createDespachoFn = createServerFn({ method: 'POST' })
  .validator(createDespachoInputSchema)
  .handler(async ({ data }): Promise<DespachoResult<Despacho>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin']))) return forbidden()
      const db = getSupabaseServerClient()
      // 1) el padre debe existir primero (la FK de bultos lo exige),
      // 2) luego sus bultos, 3) se relee completo para responder tipado.
      // Nota: son 3 llamadas REST sin transacción — si el paso 2 fallara,
      // quedaría un despacho sin bultos, editable para recuperarlo. MVP OK.
      const row = await repo.insertDespacho(db, user.id, buildDespachoInsert(data, user.id))
      await repo.insertBultos(db, row.id, buildDespachoBultosValues(data))
      const completo = await repo.getDespacho(db, user.id, row.id)
      if (!completo) return dbError('No se pudo confirmar el despacho creado. Intenta de nuevo.')
      return { ok: true, data: toDespacho(completo) }
    } catch (error) {
      console.error('[despachos] create falló:', error)
      return dbError('No se pudo crear el despacho. Intenta de nuevo.')
    }
  })

export const createEntregaFn = createServerFn({ method: 'POST' })
  .validator(createEntregaInputSchema)
  .handler(async ({ data }): Promise<EntregaResult<{ despachoId: string }>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin']))) return forbidden()
      const db = getSupabaseServerClient()
      const propio = await repo.despachoPropio(db, user.id, data.despachoId)
      if (!propio) return notFound()

      const row = await repo.insertEntrega(db, buildEntregaInsert(data.despachoId, data.entrega))
      return { ok: true, data: { despachoId: row.despacho_id } }
    } catch (error) {
      console.error('[entregas] create falló:', error)
      return dbError('No se pudo registrar la entrega. Intenta de nuevo.')
    }
  })

export const updateEntregaFn = createServerFn({ method: 'POST' })
  .validator(updateEntregaInputSchema)
  .handler(async ({ data }): Promise<EntregaResult<{ despachoId: string }>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin']))) return forbidden()
      const db = getSupabaseServerClient()
      const row = await repo.updateEntrega(
        db,
        data.despachoId,
        buildEntregaInsert(data.despachoId, data.entrega),
      )
      if (!row) return notFound()
      return { ok: true, data: { despachoId: row.despacho_id } }
    } catch (error) {
      console.error('[entregas] update falló:', error)
      return dbError('No se pudo actualizar la entrega. Intenta de nuevo.')
    }
  })

export const updateDespachoFn = createServerFn({ method: 'POST' })
  .validator(updateDespachoInputSchema)
  .handler(async ({ data }): Promise<DespachoResult<Despacho>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin']))) return forbidden()
      const db = getSupabaseServerClient()
      const { id, ...input } = data
      const row = await repo.updateDespacho(db, user.id, id, buildDespachoUpdate(input))
      if (!row) return notFound()
      // Reemplazo completo de bultos: borrar los viejos e insertar los nuevos
      // (estrategia simple y correcta; el diff fino no vale su complejidad).
      await repo.deleteBultos(db, id)
      await repo.insertBultos(db, id, buildDespachoBultosValues(input))
      const completo = await repo.getDespacho(db, user.id, id)
      if (!completo)
        return dbError('No se pudo confirmar el despacho actualizado. Intenta de nuevo.')
      return { ok: true, data: toDespacho(completo) }
    } catch (error) {
      console.error('[despachos] update falló:', error)
      return dbError('No se pudo actualizar el despacho. Intenta de nuevo.')
    }
  })

export const deleteDespachoFn = createServerFn({ method: 'POST' })
  .validator(despachoIdSchema)
  .handler(async ({ data }): Promise<DespachoResult<{ id: string }>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin']))) return forbidden()
      const db = getSupabaseServerClient()
      if (await repo.despachoTieneEntrega(db, data.id)) {
        return conflict('No se puede eliminar un despacho que ya fue entregado.')
      }
      const eliminado = await repo.deleteDespacho(db, user.id, data.id)
      if (!eliminado) return notFound()
      return { ok: true, data: { id: data.id } }
    } catch (error) {
      console.error('[despachos] delete falló:', error)
      return dbError('No se pudo eliminar el despacho. Intenta de nuevo.')
    }
  })

export const exportarDespachosFn = createServerFn({ method: 'POST' })
  .validator(exportDespachosInputSchema)
  .handler(async ({ data }): Promise<DespachoResult<{ base64: string; nombreArchivo: string }>> => {
    const user = await getUser()
    if (!user) return unauthorized()

    try {
      if (!(await tieneRol(user, ['admin']))) return forbidden()

      const despachos = await repo.getDespachosByIds(getSupabaseServerClient(), data.ids)
      const idsEncontrados = new Set(despachos.map(({ id }) => id))
      if (data.ids.some((id) => !idsEncontrados.has(id))) {
        return conflict('No se pudo exportar: uno de los despachos seleccionados ya no existe.')
      }

      const bytes = await crearExcelDespachos(despachos.map(toDespacho))
      return {
        ok: true,
        data: { base64: Buffer.from(bytes).toString('base64'), nombreArchivo: data.nombreArchivo },
      }
    } catch (error) {
      console.error('[despachos] export falló:', error)
      return dbError('No se pudo exportar. Intenta de nuevo.')
    }
  })
