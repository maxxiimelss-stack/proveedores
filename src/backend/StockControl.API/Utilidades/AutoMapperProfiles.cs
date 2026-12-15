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

            CreateMap<ProductoCreacionDTO, Producto>();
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

            // Solo salida: el alta de usuarios se arma a mano en AuthController para hashear la contraseña.
            CreateMap<Usuario, UsuarioDTO>();
        }
    }
}
