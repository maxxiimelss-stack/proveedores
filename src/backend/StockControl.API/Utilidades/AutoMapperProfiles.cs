using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime;
using System.Threading.Tasks;
using AutoMapper;
using StockControl.API.Entidades;
using StockControl.API.DTOs; 

namespace StockControl.API.Utilidades
{
    public class AutoMapperProfiles : Profile
    {
        public AutoMapperProfiles()
        {
            CreateMap<Proveedor, ProveedorDTO>()
                .ForMember(dto => dto.RazonSocial, 
                    config => config.MapFrom(proveedor => $"{proveedor.RazonSocial}")); 
            CreateMap<ProveedorCreacionDTO,Proveedor>(); 

            CreateMap<ProductoCreacionDTO, Producto>(); 
            CreateMap<Producto, ProductoDTO>()
                .ForMember(dto => dto.NombreProveedor,
                    opciones => opciones.MapFrom(entidad => entidad.Proveedor.RazonSocial));

            CreateMap<PedidoCreacionDTO, Pedido>(); 
            CreateMap<Pedido, PedidoDTO>()
                .ForMember(dto => dto.NombreProveedor,
                    opciones => opciones.MapFrom(entidad => entidad.Proveedor.RazonSocial));  
        }
        
    }
}