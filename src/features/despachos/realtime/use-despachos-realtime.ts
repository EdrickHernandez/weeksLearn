import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getSupabaseBrowserClient } from '~/lib/supabase-browser'
import { despachoKeys } from '../queries/use-despachos'

/**
 * Revalida despachos cuando cambia una entrega. La base de datos sigue siendo
 * la fuente de verdad: Realtime solo avisa que debemos volver a consultar.
 */
export function useDespachosRealtime() {
  const queryClient = useQueryClient()

  React.useEffect(() => {
    const supabase = getSupabaseBrowserClient()
    const refrescarDespachos = () => {
      void queryClient.invalidateQueries({ queryKey: despachoKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: despachoKeys.details() })
    }
    const canal = supabase
      .channel('entregas-despachos')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'entregas' }, () => {
        refrescarDespachos()
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'entregas' }, () => {
        refrescarDespachos()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'despachos' }, () => {
        refrescarDespachos()
      })
      .subscribe((status: string, error: Error | null) => {
        console.log('[realtime status]', status, error)
      })

    return () => {
      void supabase.removeChannel(canal)
    }
  }, [queryClient])
}
