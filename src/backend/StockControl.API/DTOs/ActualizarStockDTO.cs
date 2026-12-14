using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    public class ActualizarStockDTO
    {
        [Range(0, int.MaxValue, ErrorMessage = "El stock no puede ser negativo.")]
        public int StockActual { get; set; }
    }
}