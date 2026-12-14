using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    public class ActualizarStockDTO
    {
        [AllowedValues(1, -1, ErrorMessage = "El delta debe ser +1 o -1.")]
        public int Delta { get; set; }
    }
}
