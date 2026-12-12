using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockControl.API.Migrations;

/// <inheritdoc />
public partial class _20261212025618_Inicial : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Proveedores",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                RazonSocial = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                Telefono = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                EsContraBoleta = table.Column<bool>(type: "bit", nullable: false),
                Activo = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Proveedores", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Pedidos",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Fecha = table.Column<DateTime>(type: "datetime2", nullable: false),
                MontoTotal = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                ProveedorId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Pedidos", x => x.Id);
                table.ForeignKey(
                    name: "FK_Pedidos_Proveedores_ProveedorId",
                    column: x => x.ProveedorId,
                    principalTable: "Proveedores",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Productos",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Nombre = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                StockActual = table.Column<int>(type: "int", nullable: false),
                StockMinimo = table.Column<int>(type: "int", nullable: false),
                ProveedorId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Productos", x => x.Id);
                table.ForeignKey(
                    name: "FK_Productos_Proveedores_ProveedorId",
                    column: x => x.ProveedorId,
                    principalTable: "Proveedores",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Pedidos_ProveedorId",
            table: "Pedidos",
            column: "ProveedorId");

        migrationBuilder.CreateIndex(
            name: "IX_Productos_ProveedorId",
            table: "Productos",
            column: "ProveedorId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Pedidos");

        migrationBuilder.DropTable(
            name: "Productos");

        migrationBuilder.DropTable(
            name: "Proveedores");
    }
}
