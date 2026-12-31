-- =============================================================================
-- eMarket — Idempotent Database Initialization Script (SQL Server 2022)
-- Creates the two isolated databases:
--   1. eMarketDB       (29 business tables)
--   2. eMarketBackupDB (3 backup metadata/log tables)
-- =============================================================================

IF DB_ID(N'eMarketDB') IS NULL
BEGIN
    CREATE DATABASE [eMarketDB];
    PRINT N'Created database eMarketDB.';
END
ELSE
BEGIN
    PRINT N'Database eMarketDB already exists.';
END
GO

IF DB_ID(N'eMarketBackupDB') IS NULL
BEGIN
    CREATE DATABASE [eMarketBackupDB];
    PRINT N'Created database eMarketBackupDB.';
END
ELSE
BEGIN
    PRINT N'Database eMarketBackupDB already exists.';
END
GO
