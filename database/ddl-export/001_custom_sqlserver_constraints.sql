-- =============================================================================
-- eMarket — Custom T-SQL Constraints, Computed Columns, Indexes & Views
-- Reference: docs/CODEBASE_PLAN.md §2.3
-- Run AFTER Prisma schema push/migration on [eMarketDB]
-- Safe to re-run (idempotent checks included)
-- =============================================================================

USE [eMarketDB];
GO

-- 1. Cột tính toán lưu cứng (PERSISTED) cho order_items
IF NOT EXISTS (
    SELECT 1
    FROM sys.computed_columns
    WHERE object_id = OBJECT_ID(N'[dbo].[order_items]')
      AND name = N'line_total'
)
BEGIN
    IF COL_LENGTH(N'dbo.order_items', N'line_total') IS NOT NULL
    BEGIN
        ALTER TABLE [dbo].[order_items] DROP COLUMN [line_total];
    END

    ALTER TABLE [dbo].[order_items]
      ADD [line_total] AS ([quantity] * [unit_price] - [discount_amount]) PERSISTED;
END
GO

-- 2. Filtered Unique Indexes (cho phép nhiều giá trị NULL)
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'[dbo].[products]')
      AND name = N'UX_products_barcode_not_null'
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UX_products_barcode_not_null]
      ON [dbo].[products]([barcode])
      WHERE [barcode] IS NOT NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'[dbo].[customers]')
      AND name = N'UX_customers_card_code_not_null'
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UX_customers_card_code_not_null]
      ON [dbo].[customers]([card_code])
      WHERE [card_code] IS NOT NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'[dbo].[orders]')
      AND name = N'UX_orders_offline_ref_not_null'
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UX_orders_offline_ref_not_null]
      ON [dbo].[orders]([offline_ref])
      WHERE [offline_ref] IS NOT NULL;
END
GO

-- 3. Index tối ưu truy vấn FEFO theo lô & HSD
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'[dbo].[product_batches]')
      AND name = N'IX_product_batches_fefo'
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_product_batches_fefo]
      ON [dbo].[product_batches]([warehouse_id], [product_id], [expiry_date])
      WHERE [qty_remaining] > 0;
END
GO

-- 4. CHECK constraints chống âm kho, âm tiền và ép giá trị hợp lệ
IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'[dbo].[inventory_balances]')
      AND name = N'CK_inv_non_negative'
)
BEGIN
    ALTER TABLE [dbo].[inventory_balances]
      ADD CONSTRAINT [CK_inv_non_negative]
      CHECK (
          [quantity_on_hand] >= 0
          AND [quantity_reserved] >= 0
          AND [quantity_available] >= 0
      );
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'[dbo].[order_items]')
      AND name = N'CK_order_items_valid'
)
BEGIN
    ALTER TABLE [dbo].[order_items]
      ADD CONSTRAINT [CK_order_items_valid]
      CHECK (
          [quantity] > 0
          AND [unit_price] >= 0
          AND [discount_amount] >= 0
          AND [discount_amount] <= [quantity] * [unit_price]
      );
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'[dbo].[orders]')
      AND name = N'CK_orders_total_non_negative'
)
BEGIN
    ALTER TABLE [dbo].[orders]
      ADD CONSTRAINT [CK_orders_total_non_negative]
      CHECK ([total_amount] >= 0);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'[dbo].[payments]')
      AND name = N'CK_payments_transfer_no_change'
)
BEGIN
    ALTER TABLE [dbo].[payments]
      ADD CONSTRAINT [CK_payments_transfer_no_change]
      CHECK (
          ([payment_method] = 'CASH' AND [change_amount] >= 0)
          OR ([payment_method] = 'BANK_TRANSFER' AND [change_amount] = 0)
      );
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'[dbo].[customers]')
      AND name = N'CK_customers_phone_len'
)
BEGIN
    ALTER TABLE [dbo].[customers]
      ADD CONSTRAINT [CK_customers_phone_len]
      CHECK (LEN([phone]) >= 10);
END
GO

-- 5. View tương thích tên biểu mẫu Form 5 Epic 1
CREATE OR ALTER VIEW [dbo].[employees] AS
  SELECT
      [user_id] AS [employee_id],
      [user_code],
      [username],
      [full_name],
      [role],
      [store_id],
      [warehouse_id],
      [status]
  FROM [dbo].[user_accounts];
GO
