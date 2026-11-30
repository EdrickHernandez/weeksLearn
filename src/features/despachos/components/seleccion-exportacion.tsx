import * as React from 'react'
import type { Despacho } from '../schemas'

export type SeleccionExportacionProps = {
  despachos: readonly Despacho[]
  onExportar: (ids: readonly string[]) => void
  resumen?: React.ReactNode
  children: React.ReactNode
  permitirExportacion?: boolean
}

const IDS_VACIOS = new Set<string>()

type SeleccionContextValue = {
  modoSeleccion: boolean
  idsSeleccionados: ReadonlySet<string>
  todosSeleccionados: boolean
  alternarDespacho: (id: string) => void
  alternarTodos: () => void
}

const SeleccionContext = React.createContext<SeleccionContextValue | null>(null)

export function useSeleccionExportacion(): SeleccionContextValue | null {
  return React.useContext(SeleccionContext)
}

/** Celda que vive en la misma fila grid que el despacho. */
export function CheckboxSeleccion({ id, etiqueta }: { id: string; etiqueta: string }) {
  const seleccion = useSeleccionExportacion()
  if (!seleccion?.modoSeleccion) return null

  return (
    <span className="celda-seleccion">
      <input
        type="checkbox"
        checked={seleccion.idsSeleccionados.has(id)}
        onChange={() => seleccion.alternarDespacho(id)}
        aria-label={etiqueta}
      />
    </span>
  )
}

/** Celda de cabecera para seleccionar todas las filas visibles. */
export function CheckboxTodosSeleccion({ cantidad }: { cantidad: number }) {
  const seleccion = useSeleccionExportacion()
  if (!seleccion?.modoSeleccion) return null

  return (
    <span className="celda-seleccion">
      <input
        type="checkbox"
        checked={seleccion.todosSeleccionados}
        onChange={seleccion.alternarTodos}
        disabled={cantidad === 0}
        aria-label="Seleccionar todos los despachos visibles"
      />
    </span>
  )
}

/**
 * Coordina la selección temporal del conjunto visible.
 * Los ids ya existen en cada despacho; este componente solo guarda cuáles
 * fueron marcados y deja la exportación de datos al dashboard.
 */
export function SeleccionExportacion({
  despachos,
  onExportar,
  resumen,
  children,
  permitirExportacion = true,
}: SeleccionExportacionProps) {
  const [modoSeleccion, setModoSeleccion] = React.useState(false)
  const [seleccion, setSeleccion] = React.useState<{ clave: string; ids: Set<string> }>(() => ({
    clave: '',
    ids: new Set(),
  }))
  const claveVisibles = despachos.map(({ id }) => id).join('|')
  // Si la firma cambió, la selección anterior ya no pertenece a este conjunto visible.
  // Se considera vacía sin mutar estado ni disparar un render adicional.
  const idsSeleccionados = seleccion.clave === claveVisibles ? seleccion.ids : IDS_VACIOS

  const todosSeleccionados =
    despachos.length > 0 && despachos.every(({ id }) => idsSeleccionados.has(id))

  function alternarDespacho(id: string) {
    setSeleccion((anterior) => {
      const base = anterior.clave === claveVisibles ? anterior.ids : IDS_VACIOS
      const siguientes = new Set(base)
      if (siguientes.has(id)) siguientes.delete(id)
      else siguientes.add(id)
      return { clave: claveVisibles, ids: siguientes }
    })
  }

  function alternarTodos() {
    setSeleccion((anterior) => {
      const base = anterior.clave === claveVisibles ? anterior.ids : IDS_VACIOS
      const siguientes = new Set(base)
      if (todosSeleccionados) {
        despachos.forEach(({ id }) => siguientes.delete(id))
      } else {
        despachos.forEach(({ id }) => siguientes.add(id))
      }
      return { clave: claveVisibles, ids: siguientes }
    })
  }

  function cancelar() {
    setModoSeleccion(false)
    setSeleccion({ clave: claveVisibles, ids: new Set() })
  }

  function exportarSeleccionados() {
    onExportar([...idsSeleccionados])
  }

  const contextValue = {
    modoSeleccion,
    idsSeleccionados,
    todosSeleccionados,
    alternarDespacho,
    alternarTodos,
  }

  return (
    <SeleccionContext.Provider value={contextValue}>
      <section
        className={`seleccion-exportacion${modoSeleccion ? ' modo-seleccion' : ''}`}
        aria-label="Selección para exportar"
      >
        <div className="seleccion-exportacion-acciones">
          <div className="seleccion-exportacion-resumen">{resumen}</div>
          {permitirExportacion && !modoSeleccion ? (
            <button type="button" onClick={() => setModoSeleccion(true)}>
              Marcar para exportar
            </button>
          ) : permitirExportacion ? (
            <>
              <span className="muted" aria-live="polite">
                {idsSeleccionados.size} seleccionados
              </span>
              <button
                type="button"
                onClick={exportarSeleccionados}
                disabled={idsSeleccionados.size === 0}
              >
                Exportar seleccionados
              </button>
              <button type="button" className="btn-ghost" onClick={cancelar}>
                Cancelar
              </button>
            </>
          ) : null}
        </div>

        {children}
      </section>
    </SeleccionContext.Provider>
  )
}
