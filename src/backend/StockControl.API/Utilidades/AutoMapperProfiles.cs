using AutoMapper;
using StockControl.API.Entidades;
using StockControl.API.DTOs;

namespace StockControl.API.Utilidades
{
    public class AutoMapperProfiles : Profile
    {
        public AutoMapperProfiles()
        {
            // Las métricas del mes se completan en el controller con una consulta agrupada.
            CreateMap<Proveedor, ProveedorDTO>()
                .ForMember(dto => dto.PedidosMes, opciones => opciones.Ignore())
                .ForMember(dto => dto.MontoMes, opciones => opciones.Ignore());

            // EsContraBoleta solo se mapea si viene en el request (evita que el PUT lo pise a false).
            CreateMap<ProveedorCreacionDTO, Proveedor>()
                .ForMember(entidad => entidad.EsContraBoleta, opciones =>
                {
                    opciones.PreCondition(dto => dto.EsContraBoleta.HasValue);
                    opciones.MapFrom(dto => dto.EsContraBoleta!.Value);
                });

            // UnidadDefecto: "" o "  " se guarda como NULL (= unidades sueltas).
            CreateMap<ProductoCreacionDTO, Producto>()
                .ForMember(entidad => entidad.UnidadDefecto, opciones => opciones.MapFrom(dto => TextoOpcional(dto.UnidadDefecto)));
            CreateMap<Producto, ProductoDTO>()
                .ForMember(dto => dto.NombreProveedor,
                    opciones => opciones.MapFrom(entidad => entidad.Proveedor.RazonSocial))
                .ForMember(dto => dto.TelefonoProveedor,
                    opciones => opciones.MapFrom(entidad => entidad.Proveedor.Telefono));

            // Fecha se asigna en el controller (UtcNow si no viene).
            CreateMap<PedidoCreacionDTO, Pedido>()
                .ForMember(entidad => entidad.Fecha, opciones => opciones.Ignore());
            CreateMap<Pedido, PedidoDTO>()
                .ForMember(dto => dto.NombreProveedor,
                    opciones => opciones.MapFrom(entidad => entidad.Proveedor.RazonSocial));
            // Solo salida: los ítems se arman a mano en PedidosController.Armar (nombre y costo salen de la base).
            // UnidadProducto requiere .ThenInclude(i => i.Producto) en la consulta; si el producto se borró, queda null.
            CreateMap<PedidoItem, PedidoItemDTO>()
                .ForMember(dto => dto.UnidadProducto,
                    opciones => opciones.MapFrom(entidad => entidad.Producto != null ? entidad.Producto.UnidadDefecto : null));

            // ---------- Cuenta corriente (Fase 3) ----------
            // Fecha se asigna en el controller (UtcNow si no viene), igual que en Pedido.
            // Los textos opcionales se guardan recortados, y "" / "   " se guardan como NULL.
            CreateMap<FacturaCreacionDTO, Factura>()
                .ForMember(entidad => entidad.Fecha, opciones => opciones.Ignore())
                .ForMember(entidad => entidad.Descripcion, opciones => opciones.MapFrom(dto => TextoOpcional(dto.Descripcion)))
                .ForMember(entidad => entidad.NumeroComprobante, opciones => opciones.MapFrom(dto => TextoOpcional(dto.NumeroComprobante)));
            CreateMap<Factura, FacturaDTO>();

            CreateMap<PagoCreacionDTO, Pago>()
                .ForMember(entidad => entidad.Fecha, opciones => opciones.Ignore())
                .ForMember(entidad => entidad.Observacion, opciones => opciones.MapFrom(dto => TextoOpcional(dto.Observacion)))
                .ForMember(entidad => entidad.MetodoPago, opciones => opciones.MapFrom(dto => TextoOpcional(dto.MetodoPago)));
            CreateMap<Pago, PagoDTO>();
            // El historial (CuentaCorrienteDTO) NO se arma con AutoMapper: tiene lógica de negocio
            // (orden, saldo acumulado) y vive en CalculadoraCuentaCorriente para poder testearla.

            // Solo salida: el alta de usuarios se arma a mano en AuthController para hashear la contraseña.
            CreateMap<Usuario, UsuarioDTO>();
        }

        private static string? TextoOpcional(string? texto) =>
            string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
    }
}
