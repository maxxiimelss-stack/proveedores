BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010000_AgregarCuentaCorriente'
)
BEGIN
    CREATE TABLE [Facturas] (
        [Id] int NOT NULL IDENTITY,
        [Fecha] datetime2 NOT NULL,
        [Monto] decimal(18,2) NOT NULL,
        [Descripcion] nvarchar(250) NULL,
        [NumeroComprobante] nvarchar(50) NULL,
        [Anulada] bit NOT NULL,
        [FechaAnulacion] datetime2 NULL,
        [ProveedorId] int NOT NULL,
        CONSTRAINT [PK_Facturas] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Facturas_Proveedores_ProveedorId] FOREIGN KEY ([ProveedorId]) REFERENCES [Proveedores] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010000_AgregarCuentaCorriente'
)
BEGIN
    CREATE TABLE [Pagos] (
        [Id] int NOT NULL IDENTITY,
        [Fecha] datetime2 NOT NULL,
        [Monto] decimal(18,2) NOT NULL,
        [Observacion] nvarchar(250) NULL,
        [MetodoPago] nvarchar(50) NULL,
        [Anulado] bit NOT NULL,
        [FechaAnulacion] datetime2 NULL,
        [ProveedorId] int NOT NULL,
        CONSTRAINT [PK_Pagos] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Pagos_Proveedores_ProveedorId] FOREIGN KEY ([ProveedorId]) REFERENCES [Proveedores] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010000_AgregarCuentaCorriente'
)
BEGIN
    CREATE INDEX [IX_Facturas_ProveedorId] ON [Facturas] ([ProveedorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010000_AgregarCuentaCorriente'
)
BEGIN
    CREATE INDEX [IX_Pagos_ProveedorId] ON [Pagos] ([ProveedorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010000_AgregarCuentaCorriente'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261216010000_AgregarCuentaCorriente', N'11.0.1');
END;

COMMIT;
GO

