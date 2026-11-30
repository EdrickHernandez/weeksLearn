import * as React from 'react'
import type { Despacho } from '../schemas'
import type { AppRole } from '~/features/auth/schemas'
import { formatClp, sumBultos } from '../service'
import {
  CheckboxSeleccion,
  CheckboxTodosSeleccion,
  useSeleccionExportacion,
} from './seleccion-exportacion'

/** Solo día-mes ("04-11"): la lista de jornada es idéntica a la del historial. */
const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
})

export type DespachosListaProps = {
  despachos: readonly Despacho[]
  onAbrirFicha: (despacho: Despacho) => void
  rol?: AppRole | null
}

/**
 * Listado del HISTORIAL con el mismo lenguaje de fila-documento que la
 * jornada: la lista define las columnas una vez y cada fila las hereda con
 * subgrid. La fila entera es el botón que abre la ficha — Editar/Eliminar
 * viven en la ficha (nada de acciones flotantes duplicadas).
 */
export function DespachosLista({ despachos, onAbrirFicha, rol }: DespachosListaProps) {
  return (
    <div className="historial-wrap">
      <section className="historial-lista" aria-label="Despachos del historial">
        {/* Cabecera visual de columnas (solo guía al ojo): los lectores de
            pantalla obtienen el contenido de las celdas, que se describen
            solas — mismo patrón que la cabecera de la jornada. */}
        <div className="fila-despacho fila-cabecera">
          <CheckboxTodosSeleccion cantidad={despachos.length} />
          <span>Fecha</span>
          <span>Doc.</span>
          <span>Guía</span>
          <span>Transporte</span>
          <span>Comuna</span>
          <span>Valor</span>
          <span>Bultos</span>
          <span>Peso</span>
          <span>Retiró</span>
          <span>Estado</span>
        </div>

        {despachos.map((despacho) => (
          <DespachoFilaHistorica
            key={despacho.id}
            despacho={despacho}
            onAbrirFicha={onAbrirFicha}
            rol={rol}
          />
        ))}
      </section>
    </div>
  )
}

type DespachoFilaHistoricaProps = {
  despacho: Despacho
  onAbrirFicha: (despacho: Despacho) => void
  rol?: AppRole | null
}

function DespachoFilaHistorica({ despacho, onAbrirFicha, rol }: DespachoFilaHistoricaProps) {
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
      <span className="fila-num" title={desglosePesos(despacho)}>
        {sumBultos(despacho.pesosBultos)} kg
      </span>
      <span className="trunc" title={despacho.retiradoPor ?? undefined}>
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

/** Desglose de pesos para el tooltip de la celda Peso (como en la jornada). */
function desglosePesos(despacho: Despacho): string {
  return despacho.pesosBultos.map((peso, i) => `Bulto ${i + 1}: ${peso} kg`).join(', ')
}
