using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockControl.API.Migrations;

/// <inheritdoc />
public partial class _20261216164213_RecepcionIvaYNotasCredito : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<decimal>(
            name: "DescuentoHabitual",
            table: "Proveedores",
            type: "decimal(5,2)",
            precision: 5,
            scale: 2,
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<bool>(
            name: "PreciosSinIva",
            table: "Proveedores",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.CreateTable(
            name: "NotasCredito",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Fecha = table.Column<DateTime>(type: "datetime2", nullable: false),
                Monto = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                Motivo = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                NumeroComprobante = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                Anulada = table.Column<bool>(type: "bit", nullable: false),
                FechaAnulacion = table.Column<DateTime>(type: "datetime2", nullable: true),
                ProveedorId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_NotasCredito", x => x.Id);
                table.ForeignKey(
                    name: "FK_NotasCredito_Proveedores_ProveedorId",
                    column: x => x.ProveedorId,
                    principalTable: "Proveedores",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_NotasCredito_ProveedorId",
            table: "NotasCredito",
            column: "ProveedorId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "NotasCredito");

        migrationBuilder.DropColumn(
            name: "DescuentoHabitual",
            table: "Proveedores");

        migrationBuilder.DropColumn(
            name: "PreciosSinIva",
            table: "Proveedores");
    }
}
