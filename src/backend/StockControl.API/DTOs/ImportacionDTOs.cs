namespace StockControl.API.DTOs
{
    /// <summary>Una fila que NO se va a importar (o que se importa con un dato descartado), con el motivo.</summary>
    public class FilaAvisoDTO
    {
        public int Fila { get; set; }
        public string? Nombre { get; set; }
        public string Motivo { get; set; } = null!;
    }

    /// <summary>Un producto del Excel tal como se va a crear o actualizar.</summary>
    public class ProductoImportadoDTO
    {
        public int Fila { get; set; }
        public string Nombre { get; set; } = null!;
        /// <summary>Proveedor con el que queda. Null = se mantiene el que tenía (fila sin proveedor).</summary>
        public string? Proveedor { get; set; }
        public decimal PrecioCosto { get; set; }
        public string? Unidad { get; set; }
        public decimal? StockActual { get; set; }
        public decimal? StockMinimo { get; set; }

        // Solo en las actualizaciones: cómo estaba antes, para mostrar "antes → después".
        public decimal? PrecioAnterior { get; set; }
        public string? ProveedorAnterior { get; set; }
        /// <summary>Descripción corta de lo que cambia, ej: ["Costo", "Proveedor"].</summary>
        public List<string> Cambios { get; set; } = [];
    }

    /// <summary>Respuesta de POST /api/productos/importar/preview. No guarda nada.</summary>
    public class ImportacionProductosPreviewDTO
    {
        public List<ProductoImportadoDTO> Nuevos { get; set; } = [];
        public List<ProductoImportadoDTO> Actualizados { get; set; } = [];
        /// <summary>Filas válidas cuyo producto ya está exactamente igual: no se tocan.</summary>
        public int SinCambios { get; set; }
        /// <summary>Proveedores que no existen y se van a crear automáticamente (sin teléfono).</summary>
        public List<string> ProveedoresNuevos { get; set; } = [];
        public List<FilaAvisoDTO> Omitidas { get; set; } = [];
        /// <summary>Filas vacías o separadoras (títulos de sección) que se saltean sin aviso.</summary>
        public int FilasIgnoradas { get; set; }
    }

    /// <summary>Un proveedor del Excel tal como se va a crear o actualizar.</summary>
    public class ProveedorImportadoDTO
    {
        public int Fila { get; set; }
        public string RazonSocial { get; set; } = null!;
        public string? Telefono { get; set; }
        public bool? EsContraBoleta { get; set; }
        public decimal? DescuentoHabitual { get; set; }
        public bool? PreciosSinIva { get; set; }
        public List<string> Cambios { get; set; } = [];
    }

    /// <summary>Respuesta de POST /api/proveedores/importar/preview. No guarda nada.</summary>
    public class ImportacionProveedoresPreviewDTO
    {
        public List<ProveedorImportadoDTO> Nuevos { get; set; } = [];
        public List<ProveedorImportadoDTO> Actualizados { get; set; } = [];
        public int SinCambios { get; set; }
        public List<FilaAvisoDTO> Omitidas { get; set; } = [];
        /// <summary>Filas que se importan, pero con algún dato descartado (ej: teléfono inválido).</summary>
        public List<FilaAvisoDTO> Avisos { get; set; } = [];
        public int FilasIgnoradas { get; set; }
    }

    /// <summary>Respuesta de los POST .../importar/confirmar.</summary>
    public class ResultadoImportacionDTO
    {
        public int Creados { get; set; }
        public int Actualizados { get; set; }
        public int SinCambios { get; set; }
        public int ProveedoresCreados { get; set; }
        public int Omitidas { get; set; }
    }
}
