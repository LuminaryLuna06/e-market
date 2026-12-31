# Kế Hoạch Xây Dựng Codebase Dự Án eMarket

> **Tài liệu thiết kế kỹ thuật & lộ trình triển khai mã nguồn (Giai đoạn 2)**  
> Học phần: Đồ án Công nghệ phần mềm (CNPM – K69) | Nhóm thực hiện: **Nhóm 1 – Lớp 69CS1**  
> Căn cứ tài liệu: [README.md](../README.md), `docs/v2-final/Form-No.7-TS-eMarket.docx`, `docs/v2-final/Form-No.4-CD-Epic1..4.docx`, `docs/v2-final/Form-No.5-TD-Epic1..4.docx`

---

## 1. Mục tiêu & Công nghệ đã chốt (Locked Tech Stack)

Toàn bộ kiến trúc codebase được tối ưu cho **nhóm 5 thành viên** làm việc song song trên **macOS và Windows**, bám sát 4 phân hệ nghiệp vụ (`EPIC-01` → `EPIC-04`) và đảm bảo dễ trình diễn khi bảo vệ đồ án.

| Tầng | Công nghệ đã chốt | Vai trò & Lý do lựa chọn |
| :--- | :--- | :--- |
| **Backend Runtime** | **Node.js 22 LTS + NestJS 11 (TypeScript)** | Tách module tự nhiên theo từng Epic (`pos`, `inventory`, `catalog`, `backup`, `kiosk`, `portal`); DI và EventEmitter phù hợp cài đặt `Strategy Pattern` & `Observer Pattern` sát UML. |
| **API & Validation** | **Swagger/OpenAPI (`/api/docs`)**, `class-validator`, `class-transformer` | Tự sinh tài liệu API chuẩn hóa đưa vào báo cáo; kiểm tra chặt DTO đầu vào và ép kiểu dữ liệu. |
| **Scheduler & Realtime** | `@nestjs/schedule`, `@nestjs/event-emitter`, `@nestjs/websockets` (Socket.IO) | Chạy Cron Job `Daily Backup` và xét hạng thành viên cuối Quý; phát sự kiện nội bộ và đẩy cảnh báo tồn kho (`stock_alerts`) / chế độ bảo trì theo thời gian thực. |
| **Security & Utility** | `@nestjs/jwt`, `bcryptjs`, `@nestjs/throttler`, `exceljs` | Xác thực JWT + RBAC, mã hóa mật khẩu/PIN Quản lý ca, Rate Limit Kiosk (`30 req/phút/IP`), Import Excel danh mục và xuất file báo cáo dòng lỗi `.xlsx`. |
| **Frontend Core** | **React 19 + Vite + TypeScript** | Một ứng dụng SPA duy nhất chia 4 nhóm route (`/pos`, `/kiosk`, `/portal`, `/admin`), khởi động nhanh với Vite HMR, không lặp mã nguồn. |
| **UI & Styling** | **Tailwind CSS + shadcn/ui** | Tùy biến theo design tokens trong [UI_THEME_RECOMMENDATIONS.md](./UI_THEME_RECOMMENDATIONS.md), tái sử dụng chung `BaseCrudLayout`, modal và badge trạng thái. |
| **Client State & Data** | **React Router v7**, **TanStack Query**, **Zustand** | Quản lý điều hướng theo quyền, đồng bộ cache server API và giữ trạng thái giỏ hàng POS/phiên người dùng. |
| **Offline & Camera/QR** | **Dexie.js (`IndexedDB`)**, `html5-qrcode`, `qrcode.react`, `socket.io-client` | Lưu tạm đơn POS (`OFF-...`) khi mất mạng; quét mã vạch/QR qua camera PC/điện thoại; sinh mã QR thẻ hội viên và VietQR mô phỏng; nhận cảnh báo kho real-time. |
| **Database** | **Microsoft SQL Server 2022 (Docker Compose)** | Đảm bảo môi trường đồng nhất trên cả macOS và Windows với 2 CSDL độc lập: `eMarketDB` (nghiệp vụ) và `eMarketBackupDB` (metadata sao lưu/khôi phục). |
| **ORM & Data Access** | **Prisma ORM** (2 schema: `schema.prisma`, `backup.prisma`) + **Raw T-SQL** | Prisma sinh kiểu TypeScript cho truy vấn CRUD thông thường; T-SQL migration bổ sung computed column `PERSISTED` và filtered unique index; `$queryRaw`/`$executeRaw` xử lý `WITH (UPDLOCK, ROWLOCK)` và `BACKUP`/`RESTORE`. |

### 1.1. Ranh giới phạm vi tuân thủ (In-Scope / Out-of-Scope)

- **Trong phạm vi (In-Scope):**
  - `EPIC-01`: Bán hàng tại quầy (POS), quản lý ca (`Z-Report`), định danh/đăng ký nhanh hội viên 5 giây, Pricing Tier 1/2/3, tích/tiêu điểm & Voucher, thanh toán tiền mặt/VietQR mô phỏng, Void Bill có kiểm soát PIN Quản lý ca, Offline Mode.
  - `EPIC-02`: Quản lý kho & tồn kho đa kho, gọi hàng cửa hàng → kho, nhập kho/xuất kho duyệt 4 mắt, chuyển kho nội bộ, quản lý lô/HSD (**FEFO**), chống âm kho, cảnh báo ngưỡng `Min / Max / OUT_OF_STOCK / NEAR_EXPIRY`.
  - `EPIC-03`: Quản lý danh mục dùng chung (`products`, `categories`, kèm `suppliers` bổ sung phục vụ Epic 2) trên `BaseCrudLayout`, Import Excel báo cáo dòng lỗi, `Audit Log`, `Daily Backup` & `Restore` trên `eMarketBackupDB`.
  - `EPIC-04`: Trạm Kiosk Web tra cứu công cộng (không đăng nhập, chỉ đọc, ẩn giá vốn/tồn kho, reset 45 giây), đăng ký & cấp thẻ điện tử `STANDARD` tức thì, xét hạng Quý (`STANDARD` / `ELITE` / `VIP`), Cổng Web xem lịch sử mua sắm.
  - **Môi trường phần cứng:** 100% Web chạy trên **PC/Laptop & Smartphone** (không dùng máy POS, máy in nhiệt 80mm, đầu đọc đa tia, cân điện tử hay két tiền RJ11 vật lý).
- **Ngoài phạm vi (Out-of-Scope):** Không xây dựng quản lý công nợ, kế toán kho/kế toán công nợ, báo cáo thống kê biểu đồ và xuất file Excel/PDF báo cáo doanh thu. Không lặp nghiệp vụ điểm thưởng/Voucher hay tác nhân Thu ngân ở `EPIC-04`.

---

## 2. Đối soát & Hợp nhất Lược đồ CSDL liên phân hệ

Khi đối chiếu chéo 4 bản `docs/v2-final/Form-No.5-TD-Epic*.docx`, có **7 điểm lệch/thiếu** cần chuẩn hóa trước khi viết Prisma schema và migration:

| # | Vấn đề phát hiện giữa 4 bản Form 5 | Nguồn gốc | Phương án chuẩn hóa cuối cùng |
| :-: | :--- | :--- | :--- |
| 1 | `orders` & `work_shifts` tham chiếu `stores(store_id)`, còn Epic 2 quản lý `warehouses(id)` | Epic 1 vs Epic 2 | Thêm bảng `stores(store_id, store_code, name, address, phone, warehouse_id UNIQUE FK -> warehouses.id, status, created_at, updated_at)` và thêm `warehouse_type VARCHAR(20)` (`CENTRAL` / `STORE`) vào `warehouses` để mỗi chi nhánh ánh xạ 1-1 với kho cửa hàng của nó. |
| 2 | `orders.cashier_id` & `work_shifts.cashier_id` tham chiếu `employees(employee_id)`, trong khi Epic 3 khai báo `user_accounts(user_id)` | Epic 1 vs Epic 3 | Hợp nhất vào **`user_accounts`** (`user_id PK`, `user_code UNIQUE`, `username UNIQUE`, `full_name`, `password_hash`, `pin_hash NULL`, `role`, `store_id FK NULL`, `warehouse_id FK NULL`, `status`, `created_at`, `updated_at`) với 6 vai trò chuẩn (`SuperAdmin`, `SystemAdmin`, `StoreManager`, `WarehouseManager`, `WarehouseStaff`, `Cashier`). Tạo thêm SQL View `employees` trỏ về `user_accounts` nếu cần đối chiếu tên biểu mẫu cũ. |
| 3 | `warehouse_suppliers` và `goods_receipts` tham chiếu `supplier_id`, nhưng Epic 3 chưa khai báo bảng NCC | Epic 2 vs Epic 3 | Bổ sung bảng `suppliers(supplier_id PK, supplier_code UNIQUE, name, phone, email, address, status, created_at, updated_at)` vào nhóm danh mục (`EPIC-03`), dùng chung `BaseCrudLayout`. |
| 4 | Bảng `products` ở Epic 3 thiếu cột phục vụ Pricing Tier 1/2/3, hàng cân (Epic 1) và thông tin hiển thị Kiosk (Epic 4) | Epic 1, 3, 4 | Giữ nguyên cột Form 5 Epic 3 (`product_id`, `product_code`, `category_id`, `product_name`, `unit`, `list_price`, `barcode`, `status`, `version`) và bổ sung: `member_price DECIMAL(18,2) NULL`, `bulk_price DECIMAL(18,2) NULL`, `min_bulk_quantity DECIMAL(10,3) DEFAULT 0`, `vat_rate DECIMAL(5,2) DEFAULT 0`, `is_weighted BIT DEFAULT 0`, `origin NVARCHAR(100) NULL`, `shelf_location NVARCHAR(50) NULL`, `description NVARCHAR(500) NULL`, `image_url NVARCHAR(500) NULL`, `created_at`, `updated_at`. |
| 5 | Epic 2 lưu `batch_no`/`expiry_date` trên từng dòng chứng từ nhưng thiếu bảng tồn theo lô để xuất **FEFO** và hiển thị HSD gần nhất trên Kiosk | Epic 2 & Epic 4 | Bổ sung bảng `product_batches(batch_id PK, warehouse_id FK, product_id FK, batch_no, expiry_date DATE, qty_remaining DECIMAL(12,4), unit_cost DECIMAL(15,4), receipt_item_id FK NULL, created_at, updated_at)` với `UNIQUE(warehouse_id, product_id, batch_no)` và index `(warehouse_id, product_id, expiry_date)`. |
| 6 | Bảng `orders` & `order_items` trong Form 5 Epic 1 thiếu các cột được mô tả trong Form 4 Epic 1 và Offline Mode | Form 4 vs Form 5 Epic 1 | Bổ sung vào `orders`: `order_no UNIQUE`, `subtotal_amount`, `discount_amount`, `points_redeemed`, `points_discount`, `points_earned`, `offline_ref VARCHAR(50) NULL` (filtered unique index phục vụ idempotent Offline Sync), `void_reason`, `void_approved_by`. Bổ sung vào `order_items`: `applied_tier`, `vat_rate`, và cột tính toán `line_total AS (quantity * unit_price - discount_amount) PERSISTED`. |
| 7 | Epic 3 lưu `status` bằng chuỗi tiếng Việt (`N'Hoạt động'`), còn các Epic khác dùng `UPPER_SNAKE_CASE`; `audit_logs.target_entity` chỉ ghi `Product`/`Category` | Epic 1, 2, 3, 4 | Lưu CSDL thống nhất bằng `UPPER_SNAKE_CASE` (`ACTIVE`, `INACTIVE`, `PENDING_APPROVAL`, `RECEIVED`, `ISSUED`, `COMPLETED`, `CANCELLED`... theo `Form No.7/TS`) và ánh xạ sang nhãn tiếng Việt ở UI/Excel adapter. Mở rộng `audit_logs.target_entity` hỗ trợ `Product`, `Category`, `Supplier`, `Order`, `WorkShift` để ghi nhận cả `Void Bill`. |

### 2.1. Tổng hợp toàn bộ bảng CSDL chuẩn hóa

Hệ thống gồm **29 bảng trong `eMarketDB`** (đầy đủ toàn bộ thực thể từ 4 bản `Form-No.5-TD-Epic*.docx` cùng 3 bảng hợp nhất `stores`, `suppliers`, `product_batches`) và **3 bảng trong `eMarketBackupDB`**:

#### A. Cơ sở dữ liệu nghiệp vụ `eMarketDB` (29 bảng)

| Nhóm | STT | Tên bảng | Khóa chính | Khóa ngoại / Vai trò chính |
| :--- | :-: | :--- | :--- | :--- |
| **Core (3)** | 1 | `warehouses` | `id` | Trung tâm kho (`CENTRAL` / `STORE`), `code UNIQUE`, `manager_id` |
| | 2 | `stores` | `store_id` | Chi nhánh bán lẻ, ánh xạ 1-1 qua `warehouse_id UNIQUE FK -> warehouses(id)` |
| | 3 | `user_accounts` | `user_id` | Tài khoản & nhân viên thống nhất (`role`, `pin_hash` cho Quản lý ca, `store_id`, `warehouse_id`) |
| **Epic 3 (4)** | 4 | `categories` | `category_id` | Ngành hàng, `category_code UNIQUE`, Optimistic Lock `version` |
| | 5 | `products` | `product_id` | Sản phẩm chuẩn hóa toàn chuỗi, giá Tier 1/2/3, `barcode` (filtered unique), `shelf_location`, `origin`, `version` |
| | 6 | `suppliers` | `supplier_id` | Nhà cung cấp dùng chung cho `warehouse_suppliers` & `goods_receipts` |
| | 7 | `audit_logs` | `log_id` | Append-only audit log cho danh mục (`CREATE`/`UPDATE`/`DELETE`/`DEACTIVATE`) và `Void Bill` |
| **Epic 4 (2)** | 8 | `customer_tiers` | `tier_id` | 3 hạng cố định: `STANDARD` (`0`), `ELITE` (`2.000.000đ`), `VIP` (`5.000.000đ`) |
| | 9 | `customers` | `customer_id` | Hồ sơ hội viên (`phone UNIQUE`, `password_hash`, `card_code` filtered unique, `quarter_spend`, `tier_id`) |
| **Epic 1 (6)** | 10 | `work_shifts` | `shift_id` | Ca bán hàng (`cashier_id -> user_accounts`, `store_id`, `opening_cash`, `closing_cash`, `difference_amount`) |
| | 11 | `vouchers` | `voucher_id` | Mã giảm giá (`code UNIQUE`, `PERCENT`/`FIXED`, `min_order_value`, `expiry_date`) |
| | 12 | `loyalty_accounts` | `account_id` | Số dư điểm thưởng (`customer_id UNIQUE FK`, `point_balance`, `points_used_total`, `points_earned_total`) |
| | 13 | `orders` | `order_id` | Hóa đơn POS (`order_no UNIQUE`, `offline_ref`, `store_id`, `shift_id`, `cashier_id`, `customer_id`, `voucher_id`, `void_*`) |
| | 14 | `order_items` | `order_item_id` | Chi tiết đơn, snapshot `unit_price`, `applied_tier`, `vat_rate`, `line_total PERSISTED` |
| | 15 | `payments` | `payment_id` | Giao dịch thanh toán (`CASH`/`BANK_TRANSFER`), `amount_received`, `change_amount` |
| **Epic 2 (14)** | 16 | `inventory_balances` | `id` | Tồn kho tổng hợp theo `UNIQUE(warehouse_id, product_id)`: `quantity_on_hand`, `quantity_reserved`, `quantity_available` |
| | 17 | `inventory_policies` | `id` | Ngưỡng `min_qty`, `max_qty`, `reorder_point`, `near_expiry_days` theo `(warehouse_id, product_id)` |
| | 18 | `warehouse_suppliers` | `id` | Liên kết kho – NCC (`is_preferred`, `lead_time_days`) |
| | 19 | `stock_alerts` | `id` | Cảnh báo tự động: `LOW_STOCK`, `OVERSTOCK`, `OUT_OF_STOCK`, `NEAR_EXPIRY` (`PENDING`/`RESOLVED`) |
| | 20 | `product_batches` | `batch_id` | Tồn theo lô & HSD (`UNIQUE(warehouse_id, product_id, batch_no)`) phục vụ **FEFO** & Kiosk |
| | 21 | `product_barcodes` | `id` | Ánh xạ nhiều barcode/QR cho 1 sản phẩm (`unit_multiplier`) |
| | 22 | `store_replenishment_requests` | `id` | Phiếu gọi hàng từ cửa hàng (`requesting_store_id`) đến kho nguồn (`supplying_warehouse_id`) |
| | 23 | `store_replenishment_items` | `id` | Dòng hàng gọi (`qty_requested`, `qty_approved`, `qty_fulfilled`) |
| | 24 | `goods_receipts` | `id` | Phiếu nhập kho 4 mắt (`DRAFT` → `PENDING_APPROVAL` → `APPROVED`/`REJECTED` → `RECEIVING` → `COMPLETED`/`CANCELLED`) |
| | 25 | `goods_receipt_items` | `id` | Dòng nhập kho (`qty_ordered`, `qty_received`, `unit_cost`, `batch_no`, `expiry_date`, `scanned_barcode`) |
| | 26 | `goods_issues` | `id` | Phiếu xuất kho (`DRAFT` → `PENDING_APPROVAL` → `ISSUED`/`CANCELLED`) |
| | 27 | `goods_issue_items` | `id` | Dòng xuất kho (`qty_issued`, `unit_cost`, `batch_no`, `expiry_date`) |
| | 28 | `stock_transfers` | `id` | Phiếu điều chuyển nội bộ (`from_wh_id`, `to_wh_id`, `DRAFT` → `IN_TRANSIT` → `COMPLETED`/`CANCELLED`) |
| | 29 | `stock_transfer_items` | `id` | Dòng điều chuyển (`qty`, `batch_no`, `expiry_date`) |

#### B. Cơ sở dữ liệu sao lưu độc lập `eMarketBackupDB` (3 bảng)

| STT | Tên bảng | Khóa chính | Ghi chú thiết kế |
| :-: | :--- | :--- | :--- |
| 1 | `backup_configs` | `config_id` | Luôn có duy nhất 1 dòng (`CHECK (config_id = 1)`): `scheduled_time`, `backup_directory`, `file_format` (`.bak`/`.zip`), `retention_days` |
| 2 | `backup_files` | `backup_id` | Lưu metadata file vật lý `Backup_YYYYMMDD_HHmmss`, `file_path`, `file_size > 0`, `checksum` (`SHA-256`), `status` (`Valid`/`Corrupted`/`Deleted`) |
| 3 | `backup_logs` | `log_id` | Append-only log (`BACKUP`/`RESTORE`, `duration_ms`, `status`, `error_code`, `executed_by` là `'Scheduler'` hoặc `user_id` dạng chuỗi vì khác DB) |

### 2.2. Sơ đồ liên thông dữ liệu giữa các phân hệ

```mermaid
flowchart LR
    CORE["Core: stores, warehouses, user_accounts"]
    E3["EPIC-03: categories, products, suppliers, audit_logs"]
    E2["EPIC-02: inventory_balances, product_batches, receipts, issues, transfers, replenishment, stock_alerts"]
    E1["EPIC-01: work_shifts, vouchers, loyalty_accounts, orders, order_items, payments"]
    E4["EPIC-04: customer_tiers, customers"]
    BK["eMarketBackupDB: backup_configs, backup_files, backup_logs"]

    CORE --> E1
    CORE --> E2
    CORE --> E3
    E3 -->|"SKU, gia Tier 1/2/3, barcode, vi tri ke"| E1
    E3 -->|"SKU, NCC"| E2
    E3 -->|"Gia niem yet, xuat xu, vi tri ke"| E4
    E2 -->|"Lo gan het han nhat (FEFO)"| E4
    E4 -->|"Ho so & hang the"| E1
    E1 -->|"COMPLETED -> tru ton theo store_id & cong quarter_spend"| E2
    E1 -->|"Lich su don hang & doanh so Quy"| E4
    E1 -->|"Su kien stock.changed"| E2
    BK -.->|"BACKUP / RESTORE online"| E1
```

### 2.3. Ràng buộc T-SQL đặc thù đưa vào custom migration

Prisma schema DSL chưa khai báo trực tiếp được một số cú pháp đặc thù của SQL Server 2022. Các câu lệnh sau sẽ được thêm vào file migration SQL khởi tạo (`backend/prisma/migrations/0001_init_custom_sqlserver/migration.sql`):

```sql
-- 1. Cột tính toán lưu cứng (PERSISTED) cho order_items
ALTER TABLE [dbo].[order_items]
  ADD [line_total] AS ([quantity] * [unit_price] - [discount_amount]) PERSISTED;

-- 2. Filtered Unique Indexes (cho phép nhiều giá trị NULL)
CREATE UNIQUE NONCLUSTERED INDEX [UX_products_barcode_not_null]
  ON [dbo].[products]([barcode]) WHERE [barcode] IS NOT NULL;

CREATE UNIQUE NONCLUSTERED INDEX [UX_customers_card_code_not_null]
  ON [dbo].[customers]([card_code]) WHERE [card_code] IS NOT NULL;

CREATE UNIQUE NONCLUSTERED INDEX [UX_orders_offline_ref_not_null]
  ON [dbo].[orders]([offline_ref]) WHERE [offline_ref] IS NOT NULL;

-- 3. Index tối ưu truy vấn FEFO theo lô & HSD
CREATE NONCLUSTERED INDEX [IX_product_batches_fefo]
  ON [dbo].[product_batches]([warehouse_id], [product_id], [expiry_date])
  WHERE [qty_remaining] > 0;

-- 4. CHECK constraints chống âm kho, âm tiền và ép giá trị hợp lệ
ALTER TABLE [dbo].[inventory_balances]
  ADD CONSTRAINT [CK_inv_non_negative]
  CHECK ([quantity_on_hand] >= 0 AND [quantity_reserved] >= 0 AND [quantity_available] >= 0);

ALTER TABLE [dbo].[order_items]
  ADD CONSTRAINT [CK_order_items_valid]
  CHECK ([quantity] > 0 AND [unit_price] >= 0 AND [discount_amount] >= 0
         AND [discount_amount] <= [quantity] * [unit_price]);

ALTER TABLE [dbo].[orders]
  ADD CONSTRAINT [CK_orders_total_non_negative] CHECK ([total_amount] >= 0);

ALTER TABLE [dbo].[payments]
  ADD CONSTRAINT [CK_payments_transfer_no_change]
  CHECK (([payment_method] = 'CASH' AND [change_amount] >= 0)
         OR ([payment_method] = 'BANK_TRANSFER' AND [change_amount] = 0));

ALTER TABLE [dbo].[customers]
  ADD CONSTRAINT [CK_customers_phone_len] CHECK (LEN([phone]) >= 10);

-- 5. View tương thích tên biểu mẫu Form 5 Epic 1
CREATE OR ALTER VIEW [dbo].[employees] AS
  SELECT [user_id] AS [employee_id], [user_code], [username], [full_name],
         [role], [store_id], [warehouse_id], [status]
  FROM [dbo].[user_accounts];
```

---

## 3. Cấu trúc Thư mục Monorepo (`e-market/`)

```text
e-market/
├── docker-compose.yml                # SQL Server 2022 + volume /var/opt/mssql/backups
├── .env.example                      # Mẫu biến môi trường (DB URLs, JWT, Backup dir, CORS)
├── docs/                             # Tài liệu đồ án & kế hoạch codebase / theme
│   ├── CODEBASE_PLAN.md
│   └── UI_THEME_RECOMMENDATIONS.md
├── database/
│   ├── init/                         # Script init tạo eMarketDB & eMarketBackupDB khi container lên
│   │   └── create-databases.sql
│   ├── ddl-export/                   # Bản xuất .sql DDL sạch để nộp kèm báo cáo Form 5
│   └── seeds/                        # Dữ liệu mẫu (chạy được cả qua Prisma seed hoặc SSMS)
├── backend/                          # NestJS 11 (TypeScript)
│   ├── prisma/
│   │   ├── schema.prisma             # Schema chính cho eMarketDB (29 bảng)
│   │   ├── backup.prisma             # Schema độc lập cho eMarketBackupDB (3 bảng)
│   │   ├── migrations/               # Chứa cả custom T-SQL constraints ở mục 2.3
│   │   └── seed.ts                   # Seed 2 chi nhánh, 1 kho tổng, 6 role, 3 tier, 30+ SP + lô/HSD
│   └── src/
│       ├── main.ts                   # Global prefix /api/v1, Swagger /api/docs, BigInt JSON serializer
│       ├── app.module.ts
│       ├── prisma/                   # PrismaService (eMarketDB) & BackupPrismaService (eMarketBackupDB)
│       ├── common/
│       │   ├── decorators/           # @Roles(), @CurrentUser(), @Public()
│       │   ├── guards/               # JwtAuthGuard, RolesGuard, MaintenanceGuard
│       │   ├── filters/              # GlobalExceptionFilter trả mã lỗi MSxx chuẩn
│       │   ├── interceptors/         # BigIntSerializerInterceptor, TransformResponseInterceptor
│       │   └── constants/            # enums.ts, message-codes.ts (MS01..)
│       └── modules/
│           ├── auth/                 # Đăng nhập nội bộ, verify PIN Quản lý ca, JWT refresh
│           ├── pos/                  # EPIC-01: shifts, orders, payments, vouchers, loyalty, offline-sync
│           │   └── strategies/       # IPricingStrategy (Tier1Retail, Tier2Member, Tier3Bulk)
│           ├── inventory/            # EPIC-02: warehouses, balances, policies, replenishment, receipts, issues, transfers, batches, alerts
│           │   ├── observers/        # StockAlertObserver (lắng nghe event stock.changed)
│           │   └── gateways/         # AlertsGateway (Socket.IO đẩy cảnh báo real-time)
│           ├── catalog/              # EPIC-03: categories, products, suppliers, excel-import, audit-logs
│           ├── backup/               # EPIC-03: configs, scheduler, engine (BACKUP/RESTORE), logs
│           ├── kiosk/                # EPIC-04: tra cứu công khai Read-only, KioskProductDTO, rate limit
│           └── portal/               # EPIC-04: đăng ký hội viên, thẻ QR, lịch sử đơn, cron xét hạng Quý
│               └── strategies/       # ILoyaltyStrategy (Standard, Elite, Vip)
└── frontend/                         # React 19 + Vite + TypeScript + Tailwind + shadcn/ui
    └── src/
        ├── app/                      # router.tsx (/pos, /kiosk, /portal, /admin), providers.tsx
        ├── index.css                 # CSS variables theme từ UI_THEME_RECOMMENDATIONS.md
        ├── shared/
        │   ├── components/
        │   │   ├── BaseCrudLayout.tsx
        │   │   ├── BarcodeScannerModal.tsx   # Wrapper html5-qrcode cho camera PC/Smartphone
        │   │   ├── StatusBadge.tsx
        │   │   └── ConfirmPinDialog.tsx      # Popup nhập PIN Quản lý ca (Void Bill / xóa món > 500k)
        │   ├── lib/                  # apiClient.ts (Axios + interceptor JWT), formatters.ts (VNĐ, ngày)
        │   ├── stores/               # authStore.ts (Zustand), socketStore.ts
        │   └── constants/            # messageCodes.ts, statusLabels.ts (map UPPER_SNAKE -> tiếng Việt)
        └── features/
            ├── pos/                  # EPIC-01: Ca làm việc, màn bán hàng, thanh toán, hóa đơn Web
            │   └── offline/          # dexieDb.ts, syncQueue.ts (hàng đợi FIFO chống trùng)
            ├── inventory/            # EPIC-02: Kho, tồn kho, gọi hàng, nhập/xuất 4 mắt, chuyển kho, cảnh báo
            ├── catalog/              # EPIC-03: Tabs Sản phẩm / Ngành hàng / NCC, Import Excel, Audit Log
            ├── backup/               # EPIC-03: Cấu hình lịch, Sao lưu ngay, Nhật ký, Restore an toàn
            ├── kiosk/                # EPIC-04: Màn Standby, tra cứu không đăng nhập, reset 45s
            └── portal/               # EPIC-04: Đăng ký/đăng nhập SĐT, thẻ QR, tiến trình Quý, lịch sử đơn
```

---

## 4. Đặc tả Kỹ thuật Các Cơ chế & Design Patterns Trọng tâm

### 4.1. Strategy Pattern 1 — Định giá đa tầng (`IPricingStrategy`, `EPIC-01`)

- **Giao diện:** `IPricingStrategy.calculateUnitPrice(product, quantity, customerContext)` trả về `{ unitPrice, appliedTier }`.
- **Thứ tự ưu tiên áp dụng (dừng ở luật đầu tiên thỏa mãn):**
  1. **`Tier3BulkPricingStrategy`:** Khi `product.bulk_price != null && product.min_bulk_quantity > 0 && quantity >= product.min_bulk_quantity` → áp `bulk_price` (`TIER_3_BULK`).
  2. **`Tier2MemberPricingStrategy`:** Khi đơn đã định danh hội viên (`customer_id != null`) và `product.member_price != null` → áp `member_price` (`TIER_2_MEMBER`).
  3. **`Tier1RetailPricingStrategy`:** Mặc định cho khách vãng lai → áp `list_price` (`TIER_1_RETAIL`).
- **Snapshot giá bất biến:** Khi thêm/cập nhật dòng hàng, backend lưu cứng `unit_price`, `applied_tier`, `vat_rate` vào `order_items` để không bị ảnh hưởng khi quản lý thay đổi giá ở `EPIC-03` sau này.

### 4.2. Strategy Pattern 2 — Xét hạng thành viên định kỳ (`ILoyaltyStrategy`, `EPIC-04`)

- **3 lớp thực thi:**
  - `StandardLoyaltyStrategy`: `quarter_spend < 2.000.000đ` → `STANDARD`.
  - `EliteLoyaltyStrategy`: `2.000.000đ <= quarter_spend < 5.000.000đ` → `ELITE`.
  - `VipLoyaltyStrategy`: `quarter_spend >= 5.000.000đ` → `VIP`.
- **Đăng ký mới:** Cấp tức thì `tier_id = 1` (`STANDARD`), sinh mã `card_code` (`EMK-<id/hash>`), gán `card_issued_date = hôm nay`, đồng thời khởi tạo `loyalty_accounts(point_balance = 0)`.
- **Cron Job cuối Quý:** Chạy bằng `@nestjs/schedule` vào lúc `23:59:59` các ngày `31/03`, `30/06`, `30/09`, `31/12` (hai biểu thức cron `59 59 23 31 3,12 *` và `59 59 23 30 6,9 *`, múi giờ `Asia/Ho_Chi_Minh`). Duyệt từng lô hội viên trong transaction, cập nhật `tier_id` mới và reset `quarter_spend = 0`.
- **Hỗ trợ demo bảo vệ:** Cung cấp thêm endpoint nội bộ `POST /api/v1/portal/tiers/evaluate-now` (chỉ `SuperAdmin`) để giảng viên kiểm chứng trực tiếp luồng xét hạng mà không phải chờ cuối Quý.

### 4.3. Observer Pattern — Cảnh báo tồn kho tự động (`StockAlertObserver`, `EPIC-02`)

- **Cơ chế:** Mọi thao tác làm thay đổi `inventory_balances` hoặc `product_batches` (hoàn tất đơn POS, hoàn tất nhập kho, duyệt xuất kho, chuyển kho) đều phát sự kiện nội bộ `stock.changed` qua `@nestjs/event-emitter` với payload `{ warehouseId, productId, triggeredBy }`.
- **Xử lý trong `StockAlertObserver`:**
  - Đối chiếu `inventory_balances.quantity_available` với `inventory_policies`:
    - `available <= 0` → tạo/giữ cảnh báo `OUT_OF_STOCK` (tự đóng `LOW_STOCK` cũ nếu có).
    - `0 < available < min_qty` → tạo/giữ `LOW_STOCK`.
    - `max_qty > 0 && available > max_qty` → tạo/giữ `OVERSTOCK`.
    - `min_qty <= available <= max_qty` → chuyển các cảnh báo `OUT_OF_STOCK` / `LOW_STOCK` / `OVERSTOCK` đang `PENDING` sang `RESOLVED`.
  - Kiểm tra `product_batches` còn `qty_remaining > 0` sắp hết hạn trong vòng `near_expiry_days` (mặc định 30 ngày) → tạo cảnh báo `NEAR_EXPIRY`.
  - Sau khi cập nhật DB, gọi `AlertsGateway` phát sự kiện Socket.IO `stock:alert` tới các client Quản lý kho / Quản lý cửa hàng đang trực tuyến.

### 4.4. ACID Transaction, Khóa bản ghi (`UPDLOCK, ROWLOCK`) & Tính bất biến

```typescript
// Mẫu chuẩn cho trừ tồn kho FEFO trong ACID Transaction (Prisma + SQL Server)
await this.prisma.$transaction(async (tx) => {
  const balances = await tx.$queryRaw<InventoryBalanceRow[]>`
    SELECT id, quantity_on_hand, quantity_reserved, quantity_available
    FROM dbo.inventory_balances WITH (UPDLOCK, ROWLOCK)
    WHERE warehouse_id = ${warehouseId} AND product_id = ${productId}
  `;

  if (!balances.length || Number(balances[0].quantity_available) < qty) {
    throw new BadRequestException({ code: 'MS12', message: 'Không đủ tồn kho khả dụng.' });
  }

  // Trừ tồn theo các lô còn hạn sớm nhất (FEFO) với UPDLOCK, ROWLOCK
  const batches = await tx.$queryRaw<BatchRow[]>`
    SELECT batch_id, qty_remaining
    FROM dbo.product_batches WITH (UPDLOCK, ROWLOCK)
    WHERE warehouse_id = ${warehouseId} AND product_id = ${productId} AND qty_remaining > 0
    ORDER BY expiry_date ASC, batch_id ASC
  `;
  // ... trừ lần lượt từng lô, cập nhật inventory_balances ...
});
```

- **Optimistic Locking (`EPIC-03`):** Khi cập nhật `products`/`categories`, câu `UPDATE` kèm điều kiện `WHERE product_id = @id AND version = @version` và tăng `version = version + 1`. Nếu `affectedRows === 0`, trả HTTP `409 Conflict` (`UPDATE_RESULT = CONFLICT`).
- **Quy tắc Append-Only & Bất biến:**
  - Hóa đơn `PAID`/`COMPLETED`, phiếu nhập `COMPLETED`, phiếu xuất `ISSUED` **không cho phép `UPDATE`/`DELETE`**.
  - `audit_logs` và `backup_logs` chỉ ghi thêm (`INSERT`).
  - **Void Bill (`EPIC-01`):** Chỉ áp dụng cho đơn `DRAFT`. Nếu hủy toàn bộ đơn đang lập hoặc xóa dòng hàng giá trị `> 500.000đ`, frontend mở `ConfirmPinDialog` để Quản lý ca (`StoreManager`/`SuperAdmin`) nhập mật khẩu/PIN xác nhận; backend kiểm tra `pin_hash`, chuyển trạng thái sang `CANCELLED` (hoặc xóa dòng), đồng thời ghi `audit_logs`.

### 4.5. POS Offline Mode (`EPIC-01`)

- Sử dụng **Dexie.js (`IndexedDB`)** gồm 3 object stores: `cachedProducts` (mã, tên, barcode, giá Tier 1/2/3, VAT, `is_weighted`), `cachedCustomers` ( tra cứu cơ bản khi rớt mạng), và `offlineOrdersQueue` (mảng đơn tạm `OFF-YYYYMMDD-HHmmss-XXXX`).
- Khi phát hiện mất kết nối (`navigator.onLine === false` hoặc request timeout), POS tự bật huy hiệu trạng thái ngoại tuyến, chuyển luồng bán hàng sang đọc cache và lưu đơn vào `offlineOrdersQueue`.
- Khi có mạng trở lại, `syncQueue.ts` tự động đẩy tuần tự **FIFO** từng đơn lên `POST /api/v1/pos/orders/sync` kèm `offline_ref`. Backend kiểm tra filtered unique index `offline_ref`: nếu đã tồn tại thì trả `200 OK` (idempotent, không tạo trùng đơn hay trừ tồn 2 lần).

### 4.6. Daily Backup & Safe Restore (`EPIC-03`)

- `docker-compose.yml` mount chung thư mục `./backups` vào container SQL Server (`/var/opt/mssql/backups`) và container/tiến trình Backend (`BACKUP_DIR`).
- **Backup online:** Dùng `BackupPrismaService` thực thi `BACKUP DATABASE [eMarketDB] TO DISK = @filePath WITH COPY_ONLY, INIT, CHECKSUM`. Sau đó Node.js tính mã băm **SHA-256** (nếu `file_format = '.zip'` thì nén bằng `archiver` trước khi tính hash), ghi `backup_files` và `backup_logs` vào `eMarketBackupDB`, rồi xóa các bản vượt `retention_days`.
- **Khóa đồng thời:** Dùng cờ khóa tiến trình (`isBackupOrRestoreRunning`) chặn chạy chồng khi đang sao lưu hoặc khôi phục.
- **Restore an toàn:**
  1. Chỉ `SuperAdmin`, bắt buộc nhập lại mật khẩu (tối đa **3 lần sai** → khóa tạm thao tác).
  2. Bật `MaintenanceGuard` (từ chối mọi request nghiệp vụ với HTTP `503`) và phát sự kiện Socket.IO `system:maintenance`.
  3. Tự động tạo **bản sao lưu an toàn tạm thời** (`Safety_YYYYMMDD_HHmmss.bak`) trước khi ghi đè.
  4. Chạy `ALTER DATABASE [eMarketDB] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; RESTORE DATABASE [eMarketDB] FROM DISK = @path WITH REPLACE; ALTER DATABASE [eMarketDB] SET MULTI_USER;`.
  5. Nếu lỗi thì rollback lại bản sao lưu an toàn; hoàn tất thì tắt chế độ bảo trì và ghi `backup_logs`.

### 4.7. Kiosk Web Không Đăng Nhập (`EPIC-04`)

- Endpoint công khai (`@Public()`) dưới prefix `/api/v1/kiosk/*`, áp dụng `@nestjs/throttler` giới hạn **`30 req/phút/IP`**.
- **Bảo vệ dữ liệu tuyệt đối:** Controller trả về **`KioskProductDTO`** chỉ gồm: `productCode`, `productName`, `unit`, `listPrice`, `memberPrice`, `bulkPrice`, `minBulkQuantity`, `nearestExpiryDate` (lấy lô có `qty_remaining > 0` sớm nhất theo FEFO), `origin`, `shelfLocation`, `description`, `imageUrl`. **Tuyệt đối không trả `unit_cost`, `qty_remaining`, `quantity_on_hand` hay thông tin nội bộ.**
- **Tự động reset 45 giây:** Hook `useInactivityTimer(45000)` đặt trên màn Kiosk, reset lại mỗi khi có tương tác chạm/gõ/quét. Khi hết 45 giây, xóa sạch từ khóa tìm kiếm, lịch sử tra cứu trong state và đưa giao diện về màn chờ `Standby`.

---

## 5. Bản đồ Hợp đồng API (`/api/v1/...`)

Tất cả endpoint theo chuẩn `Form No.7/TS`: `/api/v1/<phan-he>/<tai-nguyen>`. Danh sách các vai trò: `SuperAdmin`, `SystemAdmin`, `StoreManager`, `WarehouseManager`, `WarehouseStaff`, `Cashier`, `Customer`, `Public`.

| Phân hệ | Method | Endpoint | Quyền truy cập | Ghi chú nghiệp vụ / Transaction |
| :--- | :---: | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/login` | `Public` | Đăng nhập tài khoản nội bộ (`user_accounts`), cấp JWT |
| | `GET` | `/api/v1/auth/me` | Nội bộ | Thông tin người dùng, `role`, `store_id`, `warehouse_id` |
| | `POST` | `/api/v1/auth/verify-pin` | `Cashier`, `StoreManager`, `SuperAdmin` | Xác thực PIN/mật khẩu Quản lý ca cho Void Bill / xóa món > 500k |
| **POS (`EPIC-01`)** | `POST` | `/api/v1/pos/shifts/open` | `Cashier`, `StoreManager` | Mở ca bán hàng, ghi `opening_cash` |
| | `POST` | `/api/v1/pos/shifts/:id/close` | `Cashier`, `StoreManager` | Đóng ca, tính `difference_amount`, trả dữ liệu `Z-Report` |
| | `GET` | `/api/v1/pos/shifts/current` | `Cashier`, `StoreManager` | Lấy ca đang mở của thu ngân |
| | `GET` | `/api/v1/pos/customers/lookup` | `Cashier`, `StoreManager` | Định danh hội viên nhanh theo SĐT / `card_code` (`<= 1s`) |
| | `POST` | `/api/v1/pos/customers/fast-enroll` | `Cashier`, `StoreManager` | Đăng ký nhanh hạng `STANDARD` (chỉ cần SĐT + tên) |
| | `GET` | `/api/v1/pos/products/resolve` | `Cashier`, `StoreManager` | Tìm/quét SKU/barcode + tính sẵn giá `IPricingStrategy` |
| | `POST` | `/api/v1/pos/orders` | `Cashier`, `StoreManager` | Tạo đơn `DRAFT` |
| | `PUT` | `/api/v1/pos/orders/:id/items` | `Cashier`, `StoreManager` | Thêm/sửa/xóa dòng hàng (kiểm tra PIN nếu xóa món > 500k) |
| | `POST` | `/api/v1/pos/orders/:id/apply-benefits` | `Cashier`, `StoreManager` | Áp Voucher & quy đổi điểm (`100 điểm = 10.000đ`, tối đa 50% đơn) |
| | `POST` | `/api/v1/pos/orders/:id/checkout` | `Cashier`, `StoreManager` | ACID + `UPDLOCK`: thanh toán, trừ tồn FEFO theo `store_id`, cộng điểm & `quarter_spend`, phát `stock.changed`, chuyển `COMPLETED` |
| | `POST` | `/api/v1/pos/orders/:id/void` | `Cashier` (có PIN), `StoreManager` | Void Bill đơn `DRAFT` → `CANCELLED`, ghi `audit_logs` |
| | `POST` | `/api/v1/pos/orders/sync` | `Cashier`, `StoreManager` | Đồng bộ FIFO đơn `OFF-...` idempotent theo `offline_ref` |
| | `GET` | `/api/v1/pos/orders/:id/receipt` | `Cashier`, `StoreManager` | Dữ liệu hiển thị hóa đơn trên trình duyệt |
| | `GET`/`POST` | `/api/v1/pos/vouchers` | `StoreManager`, `SuperAdmin` (`GET` cả `Cashier`) | Quản lý và kiểm tra hiệu lực Voucher |
| **Inventory (`EPIC-02`)** | `GET`/`POST`/`PUT` | `/api/v1/inventory/warehouses` | `WarehouseManager`, `SystemAdmin`, `SuperAdmin` | Danh mục kho hàng (`CENTRAL` / `STORE`) |
| | `GET` | `/api/v1/inventory/balances` | `WarehouseStaff`, `WarehouseManager`, `StoreManager` | Tồn kho khả dụng theo kho/sản phẩm (kèm lô FEFO) |
| | `GET`/`PUT` | `/api/v1/inventory/policies` | `WarehouseManager`, `SuperAdmin` | Cấu hình `min_qty`, `max_qty`, `reorder_point`, `near_expiry_days` |
| | `GET` | `/api/v1/inventory/alerts` | `WarehouseStaff`, `WarehouseManager`, `StoreManager` | Danh sách cảnh báo `LOW_STOCK`, `OVERSTOCK`, `OUT_OF_STOCK`, `NEAR_EXPIRY` |
| | `POST` | `/api/v1/inventory/replenishments` | `StoreManager`, `WarehouseStaff` | Lập phiếu gọi hàng từ cửa hàng đến kho (`DRAFT`) |
| | `POST` | `/api/v1/inventory/replenishments/:id/submit` | `StoreManager`, `WarehouseStaff` | Gửi duyệt phiếu gọi hàng (`SUBMITTED`) |
| | `POST` | `/api/v1/inventory/replenishments/:id/approve` | `WarehouseManager` | Khóa `UPDLOCK`, giữ chỗ `quantity_reserved`, `APPROVED` |
| | `POST` | `/api/v1/inventory/replenishments/:id/fulfill` | `WarehouseManager`, `WarehouseStaff` | Sinh `stock_transfers` liên kết, chuyển `FULFILLED` |
| | `POST` | `/api/v1/inventory/receipts` | `WarehouseStaff` | Lập phiếu nhập kho (`DRAFT`) |
| | `POST` | `/api/v1/inventory/receipts/:id/submit` | `WarehouseStaff` | Gửi duyệt 4 mắt (`PENDING_APPROVAL`) |
| | `POST` | `/api/v1/inventory/receipts/:id/approve` | `WarehouseManager` | Duyệt/từ chối (cấm người lập tự duyệt) |
| | `POST` | `/api/v1/inventory/receipts/:id/start-receiving` | `WarehouseStaff` | Chuyển `RECEIVING` |
| | `PUT` | `/api/v1/inventory/receipts/:id/receiving-progress` | `WarehouseStaff` | Cập nhật thực nhận, lô, HSD, quy đổi `unit_multiplier` |
| | `POST` | `/api/v1/inventory/receipts/:id/complete` | `WarehouseStaff`, `WarehouseManager` | ACID + `UPDLOCK`: cộng `inventory_balances` & `product_batches`, phát `stock.changed`, khóa `COMPLETED` |
| | `POST` | `/api/v1/inventory/issues` | `WarehouseStaff` | Lập phiếu xuất kho (`DRAFT`) |
| | `POST` | `/api/v1/inventory/issues/:id/submit` | `WarehouseStaff` | Gửi duyệt 4 mắt (`PENDING_APPROVAL`) |
| | `POST` | `/api/v1/inventory/issues/:id/approve` | `WarehouseManager` | ACID + `UPDLOCK`: kiểm tồn chống âm, trừ tồn FEFO, phát `stock.changed`, chuyển `ISSUED` |
| | `POST` | `/api/v1/inventory/issues/:id/cancel` | `WarehouseStaff`, `WarehouseManager` | Hủy phiếu `DRAFT` → `CANCELLED` |
| | `POST` | `/api/v1/inventory/transfers` | `WarehouseStaff`, `WarehouseManager` | Tạo phiếu chuyển kho nội bộ (`DRAFT`) |
| | `POST` | `/api/v1/inventory/transfers/:id/dispatch` | `WarehouseManager`, `WarehouseStaff` | Xuất điều chuyển (trừ kho nguồn FEFO, `IN_TRANSIT`) |
| | `POST` | `/api/v1/inventory/transfers/:id/complete` | `WarehouseStaff`, `WarehouseManager` | Nhận hàng (cộng kho đích & `product_batches`, `COMPLETED`) |
| **Catalog (`EPIC-03`)** | `GET`/`POST`/`PUT`/`DELETE` | `/api/v1/catalog/categories` | `StoreManager`, `SystemAdmin`, `SuperAdmin` | CRUD + Optimistic Lock `version`, chặn xóa nếu còn SP |
| | `GET`/`POST`/`PUT`/`DELETE` | `/api/v1/catalog/products` | `StoreManager`, `SystemAdmin`, `SuperAdmin` | CRUD + Optimistic Lock `version`, chặn xóa nếu còn tồn/giao dịch (chỉ `DEACTIVATE`) |
| | `GET`/`POST`/`PUT`/`DELETE` | `/api/v1/catalog/suppliers` | `StoreManager`, `SystemAdmin`, `SuperAdmin` | CRUD nhà cung cấp dùng chung cho Epic 2 |
| | `POST` | `/api/v1/catalog/:type/import` | `StoreManager`, `SystemAdmin`, `SuperAdmin` | Import `.xlsx`, trả `{ successCount, failCount, errorReportUrl }` |
| | `GET` | `/api/v1/catalog/:type/import-template` | `StoreManager`, `SystemAdmin`, `SuperAdmin` | Tải file mẫu `.xlsx` chuẩn |
| | `GET` | `/api/v1/catalog/audit-logs` | `SystemAdmin`, `SuperAdmin`, `StoreManager` | Tra cứu nhật ký chỉ đọc, phân trang 20 dòng/trang |
| **Backup (`EPIC-03`)** | `GET`/`PUT` | `/api/v1/backup/config` | `SuperAdmin` | Cấu hình lịch `Daily Backup` và cập nhật lại `BackupScheduler` |
| | `POST` | `/api/v1/backup/run` | `SuperAdmin` | Chạy sao lưu thủ công (`BACKUP DATABASE` + SHA-256) |
| | `GET` | `/api/v1/backup/files` | `SuperAdmin` | Danh sách bản sao lưu hợp lệ (`Valid`) để chọn Restore |
| | `GET` | `/api/v1/backup/logs` | `SuperAdmin` | Nhật ký chỉ đọc (lọc thời gian/trạng thái, 20 dòng/trang) |
| | `POST` | `/api/v1/backup/restore` | `SuperAdmin` | Xác thực mật khẩu (khóa 3 lần sai), bật bảo trì, backup an toàn & `RESTORE` |
| **Kiosk (`EPIC-04`)** | `GET` | `/api/v1/kiosk/stores` | `Public` (30 req/phút) | Danh sách chi nhánh để chọn điểm tra cứu |
| | `GET` | `/api/v1/kiosk/products` | `Public` (30 req/phút) | Tìm kiếm theo tên/SKU/barcode + `storeId`, trả `KioskProductDTO` |
| | `GET` | `/api/v1/kiosk/products/:code` | `Public` (30 req/phút) | Chi tiết sản phẩm + HSD lô gần nhất (FEFO) |
| **Portal (`EPIC-04`)** | `POST` | `/api/v1/portal/auth/register` | `Public` | Đăng ký theo SĐT, cấp thẻ QR `STANDARD` tức thì |
| | `POST` | `/api/v1/portal/auth/login` | `Public` | Đăng nhập SĐT + mật khẩu |
| | `GET`/`PUT` | `/api/v1/portal/profile` | `Customer` | Xem/cập nhật hồ sơ, thẻ QR, `quarter_spend` & hạng hiện tại |
| | `GET` | `/api/v1/portal/orders` | `Customer` | Lịch sử hóa đơn đã mua (chỉ đọc, đồng bộ từ POS) |
| | `GET` | `/api/v1/portal/orders/:id` | `Customer` | Chi tiết từng mặt hàng trong hóa đơn của chính hội viên |
| | `POST` | `/api/v1/portal/tiers/evaluate-now` | `SuperAdmin` | Kích hoạt xét hạng Quý thủ công phục vụ kiểm thử/demo |

---

## 6. Lộ trình Triển khai Theo Pha & Phân công 5 Thành viên

```mermaid
flowchart TD
    P0["Pha 0: Nen tang EPIC-00 (Dinh Trong Anh)"]
    P1A["Pha 1A: EPIC-01 POS & Uu dai (Minh + Trong Anh)"]
    P1B["Pha 1B: EPIC-02 Goi hang & Kho (An)"]
    P1C["Pha 1C: EPIC-03 Danh muc & Backup (Hieu)"]
    P1D["Pha 1D: EPIC-04 Kiosk & Thanh vien (Quan)"]
    P2["Pha 2: Tich hop lien phan he & E2E"]
    P3["Pha 3: Unit Test, xuat DDL .sql & Kich ban Demo"]

    P0 --> P1A
    P0 --> P1B
    P0 --> P1C
    P0 --> P1D
    P1A --> P2
    P1B --> P2
    P1C --> P2
    P1D --> P2
    P2 --> P3
```

### Pha 0 — Khởi tạo Nền tảng (`EPIC-00` — Đinh Trọng Anh)

- [ ] Dựng `docker-compose.yml` chạy SQL Server 2022 + script tạo `eMarketDB` và `eMarketBackupDB` + volume `./backups`.
- [ ] Viết `schema.prisma` (29 bảng), `backup.prisma` (3 bảng), custom migration T-SQL (mục 2.3) và `seed.ts` (1 kho tổng, 2 chi nhánh, 6 tài khoản mẫu cho 6 role kèm PIN Quản lý ca, 3 hạng thẻ, 4 ngành hàng, 3 NCC, 30+ sản phẩm có barcode & lô/HSD đa dạng kể cả lô cận date và mặt hàng sắp chạm ngưỡng `min_qty`).
- [ ] Dựng khung NestJS Core: `main.ts` (Swagger, CORS, prefix `/api/v1`), `JwtAuthGuard`, `RolesGuard`, `MaintenanceGuard`, `BigIntSerializerInterceptor`, `GlobalExceptionFilter` chuẩn mã `MS01..`.
- [ ] Dựng khung React + Vite + Tailwind + shadcn/ui: cài đặt theme tokens từ [UI_THEME_RECOMMENDATIONS.md](./UI_THEME_RECOMMENDATIONS.md), Router chia 4 khu vực `/pos`, `/kiosk`, `/portal`, `/admin`, `BaseCrudLayout`, `BarcodeScannerModal`, `ConfirmPinDialog`, `apiClient`.
- [ ] Chốt branch `main` và `develop` trên Git; hướng dẫn 4 thành viên pull nhánh `develop` và tạo branch tính năng `feature/epic<X>-<ten>`.

### Pha 1 — Phát triển Song song 4 Phân hệ

| Phân hệ & Branch | Người phụ trách | Backend Deliverables | Frontend Deliverables | Kiểm thử tối thiểu |
| :--- | :--- | :--- | :--- | :--- |
| **`EPIC-01`** `feature/epic1-pos` | Nguyễn Dương Nhật Minh *(phối hợp Đinh Trọng Anh)* | Module `pos`: mở/đóng ca (`Z-Report`), `IPricingStrategy` (3 chiến lược), Fast Enrollment 5s, áp Voucher/đổi điểm (giới hạn 50%), checkout ACID + FEFO, Void Bill có verify PIN & Audit Log, sync đơn `OFF-...` idempotent. | `/pos`: màn mở/đóng ca, lưới sản phẩm + tìm/quét barcode camera, hiển thị giá Tier, popup hội viên/Voucher/điểm, thanh toán tiền mặt/VietQR mô phỏng, xem hóa đơn Web, **Dexie.js Offline Queue**. | Unit test 3 lớp `IPricingStrategy`, giới hạn điểm 50%, không cho Void đơn `PAID`, idempotent sync `offline_ref`. |
| **`EPIC-02`** `feature/epic2-inventory` | Nghiêm Trường An | Module `inventory`: CRUD kho & chính sách tồn, luồng gọi hàng cửa hàng → kho (reserve tồn), nhập kho & xuất kho 4 mắt (`UPDLOCK`), chuyển kho nội bộ, `StockAlertObserver` + `AlertsGateway` (Socket.IO). | `/admin/inventory/*`: danh sách tồn kho + chi tiết lô FEFO, phiếu gọi hàng, nhập/xuất/chuyển kho (ẩn nút Duyệt với người lập), trang cấu hình ngưỡng & ngăn kéo cảnh báo real-time. | Unit test chống âm kho, nguyên tắc 4 mắt (người lập ≠ người duyệt), chọn đúng lô FEFO, sinh/đóng `stock_alerts`. |
| **`EPIC-03`** `feature/epic3-catalog-backup` | Hà Nguyễn Minh Hiếu | Module `catalog` (CRUD `categories`, `products`, `suppliers`, Optimistic Lock `version`, chặn xóa khi còn tồn/SP, Import Excel + xuất file lỗi, `audit_logs`) và `backup` (`BackupScheduler`, `BACKUP DATABASE` + SHA-256, `Restore` an toàn với khóa 3 lần sai). | `/admin/catalog/*` (dùng chung `BaseCrudLayout`, popup Import Excel, xem Audit Log) và `/admin/backup/*` (cấu hình lịch, nút Sao lưu ngay, nhật ký backup, Restore đếm ngược). | Unit test Optimistic Lock `CONFLICT`, chặn xóa vật lý SP còn tồn, import file có dòng lỗi, verify SHA-256 backup/restore. |
| **`EPIC-04`** `feature/epic4-kiosk-portal` | Trần Anh Quân | Module `kiosk` (Read-only GET, rate limit `30 req/phút/IP`, `KioskProductDTO`, lấy lô HSD sớm nhất FEFO) và `portal` (đăng ký SĐT cấp thẻ QR `STANDARD`, `ILoyaltyStrategy`, Cron cuối Quý + trigger manual, lịch sử đơn chỉ đọc). | `/kiosk` (màn `Standby`, quét camera/nhập SKU, thẻ giá + HSD + vị trí kệ, reset 45s) và `/portal` (mobile-first đăng ký/đăng nhập, thẻ QR điện tử, tiến trình chi tiêu Quý, lịch sử hóa đơn). | Unit test `KioskProductDTO` không lộ `unit_cost`/tồn kho, reset 45s, 3 lớp `ILoyaltyStrategy`, chặn khách A xem đơn của khách B. |

### Pha 2 — Tích hợp Liên phân hệ & Kiểm thử E2E

Chạy kiểm chứng **5 kịch bản xuyên suốt** trên dữ liệu thật sau khi merge 4 nhánh vào `develop`:

1. **Catalog → Kho → Kiosk:** Tạo sản phẩm mới ở `/admin/catalog` (hoặc Import Excel) → lập & duyệt phiếu nhập kho 4 mắt theo 2 lô khác HSD ở `/admin/inventory` → tra cứu trên `/kiosk` thấy đúng giá niêm yết và HSD của **lô gần hết hạn nhất** (ẩn giá vốn/tồn).
2. **Portal → POS → Portal:** Khách đăng ký tại `/portal` nhận thẻ QR `STANDARD` → thu ngân quét thẻ tại `/pos`, mua vượt ngưỡng sỉ (kiểm chứng `Tier 3`), đổi điểm/Voucher, thanh toán VietQR mô phỏng → tồn kho cửa hàng giảm theo FEFO, `/portal` cập nhật lịch sử đơn và `quarter_spend`.
3. **Observer Cảnh báo thời gian thực:** Bán đơn POS khiến tồn khả dụng tụt xuống dưới `min_qty` → `/admin/inventory/alerts` lập tức nhận thông báo `LOW_STOCK` qua Socket.IO mà không cần tải lại trang.
4. **POS Offline Mode → Sync:** Ngắt mạng (DevTools Offline) → tạo 2 đơn `OFF-...` → bật mạng lại → hàng đợi FIFO tự đồng bộ thành công, gửi lặp lại cùng `offline_ref` không tạo đơn trùng.
5. **Backup & Restore:** Tạo dữ liệu mới → chạy Backup thủ công kiểm tra file `.bak` & SHA-256 trong `eMarketBackupDB` → xóa thử dữ liệu cấu hình mẫu → chạy Restore (test cả sai mật khẩu & chế độ bảo trì) → dữ liệu quay về đúng bản sao lưu.

### Pha 3 — Hoàn thiện Kiểm thử, Xuất DDL & Chuẩn bị Bảo vệ

- [ ] Chạy toàn bộ `npm test` (Jest Backend) và `npm run build` (cả Backend & Frontend) không lỗi TypeScript.
- [ ] Xuất bộ script `.sql` DDL hoàn chỉnh + seed data vào `database/ddl-export/` để đính kèm báo cáo.
- [ ] Bổ sung hướng dẫn cài đặt từng bước (`docker compose up -d` → migrate/seed → chạy dev) vào phần cuối `README.md`.
- [ ] Chuẩn bị kịch bản Demo 10–15 phút bám sát 5 luồng E2E ở Pha 2 (mở sẵn 2 tab `/pos` + `/admin/inventory/alerts` và 1 điện thoại test `/kiosk` + `/portal`).

---

## 7. Lưu ý Kỹ thuật & Phòng tránh Rủi ro (macOS + Windows)

| Rủi ro thường gặp | Giải pháp chuẩn áp dụng ngay từ Pha 0 |
| :--- | :--- |
| **SQL Server Docker trên macOS Apple Silicon (M1/M2/M3/M4)** | Image `mcr.microsoft.com/mssql/server:2022-latest` chạy kiến trúc `linux/amd64`. Khai báo `platform: linux/amd64` trong `docker-compose.yml` và bật *Use Rosetta for x86_64/amd64 emulation* trong Docker Desktop. |
| **Lỗi `TypeError: Do not know how to serialize a BigInt`** | Toàn bộ PK dùng `BIGINT` (`BigInt` trong Prisma). Đăng ký `BigIntSerializerInterceptor` (hoặc chuyển `bigint` sang chuỗi/số an toàn tại lớp serialization) để mọi response JSON hoạt động ổn định. |
| **Trình duyệt chặn Camera trên điện thoại khi test `html5-qrcode`** | Camera API (`getUserMedia`) bắt buộc chạy trên `localhost` hoặc **`HTTPS`**. Khi demo trên điện thoại qua LAN/Wi-Fi, sử dụng `mkcert` hoặc Cloudflare Tunnel (`cloudflared tunnel --url ...`) / ngrok để cấp URL HTTPS tạm thời. |
| **Lỗi font tiếng Việt / mất dấu trong SQL Server** | Mọi cột lưu text tiếng Việt bắt buộc dùng kiểu **`NVARCHAR`** (kèm tiền tố `N'...'` trong raw SQL và seed scripts). |
| **Xung đột Git khi 5 người sửa chung file** | Chỉ `EPIC-00` sửa `schema.prisma`, `app.module.ts`, `router.tsx`; mọi thay đổi schema ở Pha 1 phải gửi PR nhỏ và thông báo cả nhóm trước khi merge vào `develop`. |
