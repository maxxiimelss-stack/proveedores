using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Entidades;

namespace StockControl.API.Datos
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions options) : base (options) 
        {
        }   
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // PedidoItem → Producto SIN cascada en la base (NO ACTION). SQL Server no permite dos caminos de
            // cascada hacia la misma tabla: Proveedor → Pedido → PedidoItem y Proveedor → Producto → PedidoItem.
            // Por eso ProductosController.Delete desvincula los ítems (ProductoId = null) antes de borrar.
            modelBuilder.Entity<PedidoItem>()
                .HasOne(i => i.Producto)
                .WithMany()
                .HasForeignKey(i => i.ProductoId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        }

        public DbSet<Pedido> Pedidos {get;set;} 
        public DbSet <Producto> Productos {get;set;}
        public DbSet <Proveedor> Proveedores {get;set;}
        public DbSet<Usuario> Usuarios { get; set; }
        public DbSet<Factura> Facturas { get; set; }
        public DbSet<Pago> Pagos { get; set; }
        public DbSet<NotaCredito> NotasCredito { get; set; }
        public DbSet<PedidoItem> PedidoItems { get; set; }
    }
}