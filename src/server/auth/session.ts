import { getSupabaseServerClient } from '../db/supabase-server'
import type { User } from '@supabase/supabase-js'
import type { AppRole } from '~/features/auth/schemas'

export type CurrentProfile = {
  id: string
  rol: AppRole
}

/**
 * Devuelve el usuario autenticado de la petición actual o null.
 * Las rutas protegidas lo usarán en beforeLoad a partir de la Semana 1.
 */
export async function getUser() {
  const supabase = getSupabaseServerClient()
  const { data } = await supabase.auth.getUser()
  return data.user ?? null
}

/**
 * Lee el rol actual desde profiles, no desde app_metadata del JWT.
 * Devuelve null si el perfil no existe o si tiene un rol inválido.
 */
export async function getCurrentProfile(user: User): Promise<CurrentProfile | null> {
  const supabase = getSupabaseServerClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, rol')
    .eq('id', user.id)
    .maybeSingle()

  if (error) throw error
  if (!data || (data.rol !== 'admin' && data.rol !== 'vendedor')) return null

  return { id: data.id, rol: data.rol }
}
