BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010831_AgregarPedidoItemsYEstado'
)
BEGIN
    ALTER TABLE [Pedidos] ADD [Estado] nvarchar(20) NOT NULL DEFAULT N'Recibido';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010831_AgregarPedidoItemsYEstado'
)
BEGIN
    ALTER TABLE [Pedidos] ADD [FechaRecepcion] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010831_AgregarPedidoItemsYEstado'
)
BEGIN
    CREATE TABLE [PedidoItems] (
        [Id] int NOT NULL IDENTITY,
        [PedidoId] int NOT NULL,
        [ProductoId] int NULL,
        [NombreProducto] nvarchar(100) NOT NULL,
        [CantidadPedida] int NOT NULL,
        [CantidadRecibida] int NULL,
        [PrecioCostoUnitario] decimal(18,2) NOT NULL,
        CONSTRAINT [PK_PedidoItems] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_PedidoItems_Pedidos_PedidoId] FOREIGN KEY ([PedidoId]) REFERENCES [Pedidos] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_PedidoItems_Productos_ProductoId] FOREIGN KEY ([ProductoId]) REFERENCES [Productos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010831_AgregarPedidoItemsYEstado'
)
BEGIN
    CREATE INDEX [IX_PedidoItems_PedidoId] ON [PedidoItems] ([PedidoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010831_AgregarPedidoItemsYEstado'
)
BEGIN
    CREATE INDEX [IX_PedidoItems_ProductoId] ON [PedidoItems] ([ProductoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216010831_AgregarPedidoItemsYEstado'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261216010831_AgregarPedidoItemsYEstado', N'11.0.1');
END;

COMMIT;
GO

