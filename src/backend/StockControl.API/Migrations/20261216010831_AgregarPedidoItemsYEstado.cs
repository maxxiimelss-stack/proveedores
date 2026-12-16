using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockControl.API.Migrations;

/// <inheritdoc />
public partial class _20261216010831_AgregarPedidoItemsYEstado : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Estado",
            table: "Pedidos",
            type: "nvarchar(20)",
            maxLength: 20,
            nullable: false,
            // Los pedidos que ya existen se cargaron a mano y registran compras que ya llegaron.
            defaultValue: "Recibido");

        migrationBuilder.AddColumn<DateTime>(
            name: "FechaRecepcion",
            table: "Pedidos",
            type: "datetime2",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "PedidoItems",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                PedidoId = table.Column<int>(type: "int", nullable: false),
                ProductoId = table.Column<int>(type: "int", nullable: true),
                NombreProducto = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                CantidadPedida = table.Column<int>(type: "int", nullable: false),
                CantidadRecibida = table.Column<int>(type: "int", nullable: true),
                PrecioCostoUnitario = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_PedidoItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_PedidoItems_Pedidos_PedidoId",
                    column: x => x.PedidoId,
                    principalTable: "Pedidos",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_PedidoItems_Productos_ProductoId",
                    column: x => x.ProductoId,
                    principalTable: "Productos",
                    principalColumn: "Id");
            });

        migrationBuilder.CreateIndex(
            name: "IX_PedidoItems_PedidoId",
            table: "PedidoItems",
            column: "PedidoId");

        migrationBuilder.CreateIndex(
            name: "IX_PedidoItems_ProductoId",
            table: "PedidoItems",
            column: "ProductoId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "PedidoItems");

        migrationBuilder.DropColumn(
            name: "Estado",
            table: "Pedidos");

        migrationBuilder.DropColumn(
            name: "FechaRecepcion",
            table: "Pedidos");
    }
}
