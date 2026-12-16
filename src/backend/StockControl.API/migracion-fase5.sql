BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    DECLARE @var nvarchar(max);
    SELECT @var = QUOTENAME(OBJECT_NAME([c].[default_object_id]))
    FROM [sys].[columns] [c]
    WHERE [c].[object_id] = OBJECT_ID(N'[Productos]') AND [c].[name] = N'StockMinimo';
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [Productos] DROP CONSTRAINT ' + @var + ';');
    ALTER TABLE [Productos] ALTER COLUMN [StockMinimo] decimal(10,2) NOT NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    DECLARE @var1 nvarchar(max);
    SELECT @var1 = QUOTENAME(OBJECT_NAME([c].[default_object_id]))
    FROM [sys].[columns] [c]
    WHERE [c].[object_id] = OBJECT_ID(N'[Productos]') AND [c].[name] = N'StockActual';
    IF @var1 IS NOT NULL EXEC(N'ALTER TABLE [Productos] DROP CONSTRAINT ' + @var1 + ';');
    ALTER TABLE [Productos] ALTER COLUMN [StockActual] decimal(10,2) NOT NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    ALTER TABLE [Productos] ADD [UnidadDefecto] nvarchar(30) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    DECLARE @var2 nvarchar(max);
    SELECT @var2 = QUOTENAME(OBJECT_NAME([c].[default_object_id]))
    FROM [sys].[columns] [c]
    WHERE [c].[object_id] = OBJECT_ID(N'[PedidoItems]') AND [c].[name] = N'CantidadRecibida';
    IF @var2 IS NOT NULL EXEC(N'ALTER TABLE [PedidoItems] DROP CONSTRAINT ' + @var2 + ';');
    ALTER TABLE [PedidoItems] ALTER COLUMN [CantidadRecibida] decimal(10,2) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    DECLARE @var3 nvarchar(max);
    SELECT @var3 = QUOTENAME(OBJECT_NAME([c].[default_object_id]))
    FROM [sys].[columns] [c]
    WHERE [c].[object_id] = OBJECT_ID(N'[PedidoItems]') AND [c].[name] = N'CantidadPedida';
    IF @var3 IS NOT NULL EXEC(N'ALTER TABLE [PedidoItems] DROP CONSTRAINT ' + @var3 + ';');
    ALTER TABLE [PedidoItems] ALTER COLUMN [CantidadPedida] decimal(10,2) NOT NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    ALTER TABLE [PedidoItems] ADD [Nota] nvarchar(200) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    ALTER TABLE [PedidoItems] ADD [Unidad] nvarchar(30) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261216025425_UnidadesDecimalesYNotas'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261216025425_UnidadesDecimalesYNotas', N'11.0.1');
END;

COMMIT;
GO

