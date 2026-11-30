import * as React from 'react'
import type { Despacho } from '../schemas'
import type { AppRole } from '~/features/auth/schemas'
import { formatClp, sumBultos } from '../service'
import { CheckboxSeleccion, useSeleccionExportacion } from './seleccion-exportacion'

/** Fecha alone de la jornada: solo día-mes ("04-11") — la lista es idéntica al historial. */
const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
})

export type DespachoFilaProps = {
  despacho: Despacho
  onAbrirFicha: (despacho: Despacho) => void
  rol?: AppRole | null
}

/**
 * Fila-documento de la jornada: TODO el despacho visible en una línea
 * (las elásticas truncan con ellipsis + tooltip) y LA FILA ENTERA es el
 * botón que abre la ficha completa en el dialog — no hay acciones
 * flotantes: la ficha es descubrible, teclado (Enter/Espacio) y hover
 * incluidos.
 */
export function DespachoFila({ despacho, onAbrirFicha, rol }: DespachoFilaProps) {
  const seleccion = useSeleccionExportacion()
  const enModoSeleccion = seleccion?.modoSeleccion ?? false
  const abrir = () => onAbrirFicha(despacho)

  return (
    <article
      className={`fila-despacho${despacho.entregado ? ' fila-entregada' : ''}${
        enModoSeleccion ? ' fila-con-seleccion' : ''
      }`}
      role={enModoSeleccion ? undefined : 'button'}
      tabIndex={enModoSeleccion ? undefined : 0}
      title={enModoSeleccion ? undefined : 'Abrir ficha del despacho'}
      onClick={enModoSeleccion ? undefined : abrir}
      onKeyDown={
        enModoSeleccion
          ? undefined
          : (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                abrir()
              }
            }
      }
    >
      <CheckboxSeleccion
        id={despacho.id}
        etiqueta={`Seleccionar despacho ${despacho.numeroDocumento}`}
      />
      <time className="fila-hora" dateTime={despacho.despachadoAt}>
        {FORMATO_FECHA.format(new Date(despacho.despachadoAt))}
      </time>
      <span className="fila-doc">
        {abreviaturaDocumento(despacho.tipoDocumento)} {despacho.numeroDocumento}
      </span>
      <span className="fila-num">{despacho.numeroGuia}</span>
      <span className="trunc" title={despacho.transporte}>
        {despacho.transporte}
      </span>
      <span className="trunc" title={despacho.comuna}>
        {despacho.comuna}
        {!despacho.comunaEnCatalogo ? (
          <span
            className="badge-warn"
            title="Comuna fuera del catálogo oficial"
            aria-label="Comuna fuera del catálogo"
          >
            ⚠
          </span>
        ) : null}
      </span>
      <span className="fila-num">{formatClp(despacho.valorClp)}</span>
      <span className="fila-num">{despacho.bultos}</span>
      <span className="fila-num" title={sumTooltip(despacho)}>
        {sumBultos(despacho.pesosBultos)} kg
      </span>
      <span className="fila-retirado trunc" title={despacho.retiradoPor ?? undefined}>
        {despacho.retiradoPor ?? '—'}
      </span>
      <span className={`estado-entrega${despacho.entregado ? ' entregado' : ' pendiente'}`}>
        {despacho.entregado ? 'Entregado' : rol === 'admin' ? 'Pendiente' : 'En ruta'}
      </span>
    </article>
  )
}

function abreviaturaDocumento(tipo: Despacho['tipoDocumento']): string {
  if (tipo === 'factura') return 'Fact.'
  if (tipo === 'boleta') return 'Bol.'
  return 'NVI'
}

/** Desglose de pesos para el tooltip de la celda Peso. */
function sumTooltip(despacho: Despacho): string {
  return despacho.pesosBultos.map((peso, i) => `Bulto ${i + 1}: ${peso} kg`).join(', ')
}
