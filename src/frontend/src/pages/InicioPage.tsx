// Pantalla de Inicio: arriba 3 KPIs simétricos (pedidos, monto y alertas del mes); abajo, en PC,
// una grilla 7/5 con lo urgente (qué falta pedir) a la izquierda y el detalle por proveedor a la derecha.
// Las dos cargas viven acá (y no en cada tarjeta) porque las comparten los KPIs y las secciones:
// así se piden UNA sola vez. Si una falla, la otra se sigue viendo.
import { AlertasBajoStock } from '../components/inicio/AlertasBajoStock'
import { KpisInicio } from '../components/inicio/KpisInicio'
import { ResumenPorProveedor } from '../components/inicio/ResumenMes'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { useApi } from '../hooks/useApi'
import { productosService, proveedoresService } from '../services'
import { formatearFechaLarga } from '../utils/formato'

export function InicioPage() {
  const proveedores = useApi(proveedoresService.getAll)
  const bajoStock = useApi(productosService.getBajoStock)

  return (
    <>
      <EncabezadoPagina titulo="Inicio" subtitulo={formatearFechaLarga()} />
      <KpisInicio proveedores={proveedores} bajoStock={bajoStock} />
      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <AlertasBajoStock estado={bajoStock} />
        </div>
        <div className="lg:col-span-5">
          <ResumenPorProveedor estado={proveedores} />
        </div>
      </div>
    </>
  )
}
