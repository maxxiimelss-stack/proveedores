using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockControl.API.Migrations;

/// <inheritdoc />
public partial class _20261216010000_AgregarCuentaCorriente : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Facturas",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Fecha = table.Column<DateTime>(type: "datetime2", nullable: false),
                Monto = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                Descripcion = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                NumeroComprobante = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                Anulada = table.Column<bool>(type: "bit", nullable: false),
                FechaAnulacion = table.Column<DateTime>(type: "datetime2", nullable: true),
                ProveedorId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Facturas", x => x.Id);
                table.ForeignKey(
                    name: "FK_Facturas_Proveedores_ProveedorId",
                    column: x => x.ProveedorId,
                    principalTable: "Proveedores",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Pagos",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Fecha = table.Column<DateTime>(type: "datetime2", nullable: false),
                Monto = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                Observacion = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                MetodoPago = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                Anulado = table.Column<bool>(type: "bit", nullable: false),
                FechaAnulacion = table.Column<DateTime>(type: "datetime2", nullable: true),
                ProveedorId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Pagos", x => x.Id);
                table.ForeignKey(
                    name: "FK_Pagos_Proveedores_ProveedorId",
                    column: x => x.ProveedorId,
                    principalTable: "Proveedores",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Facturas_ProveedorId",
            table: "Facturas",
            column: "ProveedorId");

        migrationBuilder.CreateIndex(
            name: "IX_Pagos_ProveedorId",
            table: "Pagos",
            column: "ProveedorId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Facturas");

        migrationBuilder.DropTable(
            name: "Pagos");
    }
}
