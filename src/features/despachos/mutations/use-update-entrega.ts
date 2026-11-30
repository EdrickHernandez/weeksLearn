import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateEntregaFn } from '../functions'
import type { EntregaInput } from '../schemas'
import { unwrapEntregaResult } from '../unwrap'
import { despachoKeys } from '../queries/use-despachos'

type ActualizarEntregaInput = {
  despachoId: string
  entrega: EntregaInput
}

export function useUpdateEntregaMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ despachoId, entrega }: ActualizarEntregaInput) =>
      updateEntregaFn({ data: { despachoId, entrega } }).then(unwrapEntregaResult),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: despachoKeys.lists() }),
  })
}
