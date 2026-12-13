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

            
        }
        
    }
}