// Pantalla de Inicio: lo urgente primero (qué falta pedir) y después el resumen del mes.
// Cada sección carga sus propios datos: si una falla, la otra se sigue viendo.
// En PC se reparten en 2 columnas (alertas 2/3, resumen 1/3) para aprovechar el ancho.
import { AlertasBajoStock } from '../components/inicio/AlertasBajoStock'
import { ResumenMes } from '../components/inicio/ResumenMes'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { formatearFechaLarga } from '../utils/formato'

export function InicioPage() {
  return (
    <>
      <EncabezadoPagina titulo="Inicio" subtitulo={formatearFechaLarga()} />
      <div className="grid gap-10 lg:grid-cols-3 lg:gap-8">
        <div className="lg:col-span-2">
          <AlertasBajoStock />
        </div>
        <div>
          <ResumenMes />
        </div>
      </div>
    </>
  )
}
