import ExcelJS from 'exceljs'
import type { Despacho } from '~/features/despachos/schemas'
import { despachoAFila, formatClp, sumValorClp } from '~/features/despachos/service'

export async function crearExcelDespachos(despachos: readonly Despacho[]): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  const hoja = workbook.addWorksheet('Jornada')

  hoja.columns = [
    { header: 'Fecha/Hora', key: 'despachadoAt', width: 17 },
    { header: 'Documento', key: 'documento', width: 16 },
    { header: 'N° Guía', key: 'numeroGuia', width: 12 },
    { header: 'Transporte', key: 'transporte', width: 18 },
    { header: 'Comuna', key: 'comuna', width: 14 },
    { header: 'Valor', key: 'valorClp', width: 14 },
    { header: 'Bultos', key: 'bultos', width: 8 },
    { header: 'Embalaje', key: 'tipoEmbalaje', width: 11 },
    { header: 'Pesos (kg)', key: 'pesosBultos', width: 14 },
    { header: 'Dirección', key: 'direccion', width: 26 },
    { header: 'Teléfono', key: 'telefono', width: 14 },
    { header: 'Contacto', key: 'contacto', width: 14 },
    { header: 'Retirado por', key: 'retiradoPor', width: 16 },
    { header: 'Vehículo', key: 'vehiculo', width: 12 },
  ]

  for (const despacho of despachos) hoja.addRow(despachoAFila(despacho))
  hoja.addRow({
    documento: `${despachos.length} despachos`,
    valorClp: formatClp(sumValorClp(despachos)),
  })

  return new Uint8Array(await workbook.xlsx.writeBuffer())
}
