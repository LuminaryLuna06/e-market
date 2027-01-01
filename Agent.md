# Agent.md — Quy Tắc Dự Án eMarket

> Hướng dẫn ngắn gọn cho AI Agents và 5 thành viên khi phát triển codebase **eMarket** (CNPM – K69, Nhóm 1 – 69CS1).

## 1. Tài liệu nguồn sự thật (Source of Truth)
- Tổng quan & phạm vi: `README.md`
- Kiến trúc, CSDL hợp nhất, API & phân công: `docs/CODEBASE_PLAN.md`
- Giao diện & Design Tokens: `docs/UI_THEME_RECOMMENDATIONS.md`
- Hồ sơ phân tích v2: `docs/v2-final/` (`Form-No.4`, `Form-No.5`, `Form-No.7`)

## 2. Tech Stack đã chốt
- **Backend:** Node.js 22 LTS + **NestJS 11 (TypeScript)**, Swagger (`/api/docs`), `class-validator`, `@nestjs/schedule`, `@nestjs/event-emitter`, Socket.IO, `@nestjs/throttler`, `exceljs`, `@nestjs/jwt`, `bcryptjs`.
- **Frontend:** **React 19 + Vite + TypeScript + Tailwind CSS + shadcn/ui**, 1 SPA chia 4 route (`/pos`, `/kiosk`, `/portal`, `/admin`), React Router v7, TanStack Query, Zustand, **Dexie.js (`IndexedDB`)**, `html5-qrcode`, `qrcode.react`, `socket.io-client`.
- **Database:** **Docker SQL Server 2022** gồm 2 CSDL độc lập: `eMarketDB` (29 bảng nghiệp vụ) và `eMarketBackupDB` (3 bảng sao lưu). **Prisma ORM** (2 schema: `schema.prisma`, `backup.prisma`) + custom T-SQL migration + raw SQL cho `UPDLOCK`/`BACKUP`/`RESTORE`.

## 3. Ranh giới phạm vi (CẤM vi phạm)
- **KHÔNG** xây dựng: công nợ, kế toán kho/công nợ, báo cáo thống kê biểu đồ, xuất Excel/PDF báo cáo doanh thu.
- **KHÔNG** lặp nghiệp vụ tích/tiêu điểm, Voucher hay tác nhân **Thu ngân** ở `EPIC-04` (tập trung ở `EPIC-01`).
- **100% Web** chạy trên PC/Laptop & Smartphone — **không** tích hợp phần cứng POS chuyên dụng (máy in nhiệt, két RJ11, đầu đọc đa tia, cân điện tử).

## 4. Quy tắc CSDL & Nghiệp vụ cốt lõi
- **SQL Server:** PK chuẩn `BIGINT IDENTITY(1,1)` → bắt buộc serialize `BigInt` an toàn sang JSON (`BigIntSerializerInterceptor`). Mọi cột tiếng Việt dùng `NVARCHAR` (`N'...'` trong raw SQL). Trạng thái lưu DB chuẩn `UPPER_SNAKE_CASE` (`ACTIVE`, `INACTIVE`, `DRAFT`, `PENDING_APPROVAL`, `RECEIVED`, `ISSUED`, `COMPLETED`, `CANCELLED`...), ánh xạ nhãn tiếng Việt ở UI.
- **Hợp nhất liên phân hệ:** Dùng `stores` ánh xạ 1-1 `warehouses`; hợp nhất nhân viên vào `user_accounts` (có SQL View `employees` tương thích); quản lý lô/HSD qua `product_batches`.
- **ACID & Khóa bản ghi:** Mọi thao tác cập nhật tồn kho, duyệt phiếu xuất và thanh toán POS chạy trong `$transaction` kèm `WITH (UPDLOCK, ROWLOCK)`. **Chống âm kho tuyệt đối.**
- **Nguyên tắc 4 mắt & FEFO:** Phiếu gọi hàng/nhập/xuất phải tách người lập và người duyệt (`created_by !== approved_by`). Xuất kho, POS và tra cứu HSD Kiosk lấy lô còn tồn hết hạn sớm nhất (**FEFO**).
- **Tính bất biến (Append-only):** Cấm `UPDATE`/`DELETE` vật lý đơn `PAID`/`COMPLETED`, phiếu nhập `COMPLETED`, phiếu xuất `ISSUED`, `audit_logs`, `backup_logs`. **Void Bill** chỉ áp dụng cho đơn `DRAFT` (bắt buộc PIN Quản lý ca khi hủy đơn hoặc xóa món `> 500.000đ`).
- **Optimistic Lock (`EPIC-03`):** Kiểm tra `version` khi sửa `products`/`categories` (trả `409 Conflict` nếu lệch). `eMarketBackupDB` tuyệt đối tách biệt khỏi `eMarketDB`.
- **Kiosk (`EPIC-04`):** `/api/v1/kiosk/*` công khai Read-only GET, Rate Limit `30 req/phút/IP`, lọc qua `KioskProductDTO` (**cấm lộ `unit_cost` và tồn kho nội bộ**), tự xóa state về màn chờ sau **45 giây**.
- **3 Design Pattern bắt buộc:**
  1. `IPricingStrategy` (`EPIC-01`): ưu tiên `Tier 3 (Sỉ)` → `Tier 2 (Thành viên)` → `Tier 1 (Bán lẻ)`.
  2. `ILoyaltyStrategy` (`EPIC-04`): xét hạng cuối Quý (`STANDARD < 2tr`, `ELITE 2tr–<5tr`, `VIP >= 5tr`).
  3. `StockAlertObserver` (`EPIC-02`): phát sự kiện `stock.changed` → cập nhật `stock_alerts` + Socket.IO real-time.

## 5. Quy tắc UI/UX & Conventions
- **Theme chính thức (Đã duyệt): `Clean Market Daylight (Bản Nhật)` — 100% Light Theme Only** (cấm Dark Mode, xóa khối `.dark` của `shadcn/ui`, không hiển thị nút đổi theme).
  - **Tokens cốt lõi:** nền `#F8F9FA`, bề mặt `#FFFFFF`, đường kẻ `1px solid #E2E6EA`, mực `#1F2933`, nhấn chính `#059669` (Harvest Jade — chỉ dùng cho CTA chính & chỉ báo active), điểm nhấn giá ưu đãi/cảnh báo `#B45309` (Ochre).
  - **Phong cách tối giản Nhật Bản:** bo góc gọn `4–6px`, không đổ bóng thừa, nhiều khoảng thở, tab gạch chân, trạng thái bảng dạng chấm tròn + chữ, sidebar `/admin` nền trắng viền `1px` (vạch active trái `2px solid #059669`), thẻ hội viên `/portal` nền trắng viền mảnh có thanh nhấn màu trên cùng theo hạng (`STANDARD`/`ELITE`/`VIP`).
  - **Mẫu tham chiếu trực quan:** `docs/theme-preview/japanese-daylight-pos.png` & `docs/theme-preview/japanese-daylight-suite.png`.
- **API & Hiển thị:** Endpoint `/api/v1/<phan-he>/<tai-nguyen>`, thông báo lỗi/thành công kèm mã chuẩn `MS01..`, tiền tệ `VNĐ` (`tabular-nums`), ngày giờ `dd/MM/yyyy HH:mm`.
- **Layout:** Quản trị dùng chung `BaseCrudLayout` (20 dòng/trang); POS/Kiosk dùng font `16–20px` và nút chạm tối thiểu `48×48px`.
- **Tên mã:** Bảng `snake_case` số nhiều; Class/Component `PascalCase`; biến/hàm `camelCase`; hằng/trạng thái `UPPER_SNAKE_CASE`.

## 6. Git & Lưu ý môi trường
- **Git Workflow:** `main` (ổn định/demo), `develop` (tích hợp), `feature/epic<X>-<ten>`. Commit chuẩn Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`). Không push thẳng `main`.
- **Tránh xung đột:** Chỉ `EPIC-00` sửa nền tảng `schema.prisma`, `app.module.ts`, `router.tsx`; thay đổi schema ở Pha 1 phải tạo PR nhỏ báo cả nhóm.
- **macOS Apple Silicon:** Khai báo `platform: linux/amd64` trong `docker-compose.yml` và bật Rosetta 2 trong Docker Desktop cho SQL Server 2022.
- **Camera điện thoại (`html5-qrcode`):** Trình duyệt yêu cầu `localhost` hoặc **HTTPS** (dùng `mkcert` / `cloudflared` / `ngrok` khi demo qua Wi-Fi).

## 7. Onboarding cho thành viên mới (Bắt đầu dev từ đâu)

### Bước 1 — Đọc tài liệu trước khi code
- Đọc nhanh theo thứ tự: `Agent.md` → `docs/CODEBASE_PLAN.md` (CSDL, hợp đồng API `/api/v1/...`, Design Patterns) → `docs/UI_THEME_RECOMMENDATIONS.md` (Light Theme tokens).

### Bước 2 — Chạy môi trường Local
1. Copy `.env.example` thành `.env` (và `backend/.env` nếu cần).
2. Khởi động **SQL Server 2022** & tạo 2 CSDL (`eMarketDB`, `eMarketBackupDB`):
   ```bash
   docker compose up -d
   ```
   *(macOS Apple Silicon: bật **Rosetta 2** trong Docker Desktop trước khi chạy.)*
3. Cài đặt & khởi chạy **Backend**:
   ```bash
   cd backend
   npm install
   npm run prisma:generate
   npx prisma db push --schema=prisma/schema.prisma && npx prisma db push --schema=prisma/backup.prisma
   # Chạy thêm ràng buộc T-SQL tùy chỉnh (cờ -I bật QUOTED_IDENTIFIER ON cho computed column & filtered index):
   docker exec -i emarket-sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "YourStrong!Passw0rd2026" -C -I -b -d eMarketDB < ../database/ddl-export/001_custom_sqlserver_constraints.sql
   # Nạp biến môi trường trước khi seed (macOS/Linux):
   set -a && source .env && set +a && npm run seed
   # (Windows PowerShell: nạp DATABASE_URL từ .env rồi chạy npm run seed)
   npm run start:dev
   ```
   Kiểm tra Swagger tại `http://localhost:3000/api/docs`. Chạy unit test bằng `npm test` (Jest).
4. Cài đặt & khởi chạy **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Mở `http://localhost:5173` với 4 khu vực chính: `/pos` (kèm `/pos/shift`), `/kiosk`, `/portal`, `/admin/*`. Toàn bộ route đã được gắn sẵn `ProtectedRoute`, `RoleRedirect`, sidebar lọc quyền trong `AdminShell` và trang placeholder cho `EPIC-01`/`EPIC-02` — thành viên chỉ cần sửa file trong `frontend/src/features/<epic>/`.

### Bước 3 — Tài khoản mẫu (Seed Data)
- **Mật khẩu chung:** `Password123!` | **PIN Quản lý ca:** `123456`

| Username | Role | Phạm vi mặc định |
| :--- | :--- | :--- |
| `superadmin` | `SuperAdmin` | Toàn hệ thống |
| `sysadmin` | `SystemAdmin` | Toàn hệ thống |
| `storemanager` | `StoreManager` | Chi nhánh Cầu Giấy |
| `whmanager` | `WarehouseManager` | Kho Tổng |
| `whstaff` | `WarehouseStaff` | Kho Tổng |
| `cashier` | `Cashier` | Chi nhánh Cầu Giấy |

### Bước 4 — Tạo nhánh & điểm bắt đầu theo Epic
- Tạo nhánh tính năng `feature/epic<X>-<ten>` từ `develop` (nếu chưa có `develop` thì tạo từ `main`).

| Phân hệ | Nhánh gợi ý | Backend Entry | Frontend Entry |
| :--- | :--- | :--- | :--- |
| **EPIC-01 (POS & Ưu đãi)** | `feature/epic1-pos` | `backend/src/modules/pos/` | `frontend/src/features/pos/` |
| **EPIC-02 (Gọi hàng & Kho)** | `feature/epic2-inventory` | `backend/src/modules/inventory/` | `frontend/src/features/inventory/` |
| **EPIC-03 (Danh mục & Backup)** | `feature/epic3-catalog-backup` | `backend/src/modules/catalog/`, `backend/src/modules/backup/` | `frontend/src/features/catalog/`, `frontend/src/features/backup/` |
| **EPIC-04 (Kiosk & Portal)** | `feature/epic4-kiosk-portal` | `backend/src/modules/kiosk/`, `backend/src/modules/portal/` | `frontend/src/features/kiosk/`, `frontend/src/features/portal/` |

- **Thứ tự làm chuẩn trong mỗi Epic:**
  1. DTO & Service (tái sử dụng sẵn Strategy/Observer/Guards đã dựng ở Pha 0).
  2. Controller & kiểm thử trực tiếp trên Swagger (`/api/docs`).
  3. Màn hình Frontend (tái sử dụng `BaseCrudLayout`, `BarcodeScannerModal`, `ConfirmPinDialog`, `apiClient`).
  4. Viết Unit Test (chạy `npm test` trong `backend/`) & mở Pull Request vào `develop`.
