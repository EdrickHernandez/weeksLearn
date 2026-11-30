import { z } from 'zod'

export const appRoleSchema = z.enum(['admin', 'vendedor'])
export type AppRole = z.infer<typeof appRoleSchema>

/** Usuario autenticado expuesto a la UI (mínimo necesario). */
export const sessionUserSchema = z.object({
  id: z.uuid(),
  email: z.email().nullable(),
  rol: appRoleSchema.nullable(),
})

export type SessionUser = z.infer<typeof sessionUserSchema>
