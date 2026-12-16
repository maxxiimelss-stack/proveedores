BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216164213_RecepcionIvaYNotasCredito'
)
BEGIN
    ALTER TABLE [Proveedores] ADD [DescuentoHabitual] decimal(5,2) NOT NULL DEFAULT 0.0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216164213_RecepcionIvaYNotasCredito'
)
BEGIN
    ALTER TABLE [Proveedores] ADD [PreciosSinIva] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216164213_RecepcionIvaYNotasCredito'
)
BEGIN
    CREATE TABLE [NotasCredito] (
        [Id] int NOT NULL IDENTITY,
        [Fecha] datetime2 NOT NULL,
        [Monto] decimal(18,2) NOT NULL,
        [Motivo] nvarchar(250) NULL,
        [NumeroComprobante] nvarchar(50) NULL,
        [Anulada] bit NOT NULL,
        [FechaAnulacion] datetime2 NULL,
        [ProveedorId] int NOT NULL,
        CONSTRAINT [PK_NotasCredito] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_NotasCredito_Proveedores_ProveedorId] FOREIGN KEY ([ProveedorId]) REFERENCES [Proveedores] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216164213_RecepcionIvaYNotasCredito'
)
BEGIN
    CREATE INDEX [IX_NotasCredito_ProveedorId] ON [NotasCredito] ([ProveedorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216164213_RecepcionIvaYNotasCredito'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261216164213_RecepcionIvaYNotasCredito', N'11.0.1');
END;

COMMIT;
GO

