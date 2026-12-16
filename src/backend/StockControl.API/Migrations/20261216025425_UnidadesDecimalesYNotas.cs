using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockControl.API.Migrations;

/// <inheritdoc />
public partial class _20261216025425_UnidadesDecimalesYNotas : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<decimal>(
            name: "StockMinimo",
            table: "Productos",
            type: "decimal(10,2)",
            precision: 10,
            scale: 2,
            nullable: false,
            oldClrType: typeof(int),
            oldType: "int");

        migrationBuilder.AlterColumn<decimal>(
            name: "StockActual",
            table: "Productos",
            type: "decimal(10,2)",
            precision: 10,
            scale: 2,
            nullable: false,
            oldClrType: typeof(int),
            oldType: "int");

        migrationBuilder.AddColumn<string>(
            name: "UnidadDefecto",
            table: "Productos",
            type: "nvarchar(30)",
            maxLength: 30,
            nullable: true);

        migrationBuilder.AlterColumn<decimal>(
            name: "CantidadRecibida",
            table: "PedidoItems",
            type: "decimal(10,2)",
            precision: 10,
            scale: 2,
            nullable: true,
            oldClrType: typeof(int),
            oldType: "int",
            oldNullable: true);

        migrationBuilder.AlterColumn<decimal>(
            name: "CantidadPedida",
            table: "PedidoItems",
            type: "decimal(10,2)",
            precision: 10,
            scale: 2,
            nullable: false,
            oldClrType: typeof(int),
            oldType: "int");

        migrationBuilder.AddColumn<string>(
            name: "Nota",
            table: "PedidoItems",
            type: "nvarchar(200)",
            maxLength: 200,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Unidad",
            table: "PedidoItems",
            type: "nvarchar(30)",
            maxLength: 30,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "UnidadDefecto",
            table: "Productos");

        migrationBuilder.DropColumn(
            name: "Nota",
            table: "PedidoItems");

        migrationBuilder.DropColumn(
            name: "Unidad",
            table: "PedidoItems");

        migrationBuilder.AlterColumn<int>(
            name: "StockMinimo",
            table: "Productos",
            type: "int",
            nullable: false,
            oldClrType: typeof(decimal),
            oldType: "decimal(10,2)",
            oldPrecision: 10,
            oldScale: 2);

        migrationBuilder.AlterColumn<int>(
            name: "StockActual",
            table: "Productos",
            type: "int",
            nullable: false,
            oldClrType: typeof(decimal),
            oldType: "decimal(10,2)",
            oldPrecision: 10,
            oldScale: 2);

        migrationBuilder.AlterColumn<int>(
            name: "CantidadRecibida",
            table: "PedidoItems",
            type: "int",
            nullable: true,
            oldClrType: typeof(decimal),
            oldType: "decimal(10,2)",
            oldPrecision: 10,
            oldScale: 2,
            oldNullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "CantidadPedida",
            table: "PedidoItems",
            type: "int",
            nullable: false,
            oldClrType: typeof(decimal),
            oldType: "decimal(10,2)",
            oldPrecision: 10,
            oldScale: 2);
    }
}
