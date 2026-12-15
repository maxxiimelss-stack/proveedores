BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261215021258_AgregarPrecioCostoProducto'
)
BEGIN
    ALTER TABLE [Productos] ADD [PrecioCosto] decimal(18,2) NOT NULL DEFAULT 0.0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261215021258_AgregarPrecioCostoProducto'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261215021258_AgregarPrecioCostoProducto', N'11.0.1');
END;

COMMIT;
GO

