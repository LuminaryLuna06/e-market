# Sơ đồ Tổng quan Hệ thống eMarket (Chuẩn in A3 Landscape)

Tài liệu này tổng hợp **Sơ đồ Use Case Tổng quan** và **Sơ đồ Lớp (Class Diagram) Tổng quan** của toàn bộ hệ thống **eMarket**, đồng bộ theo `README.md`, `Agent.md`, `backend/prisma/schema.prisma` (29 bảng `eMarketDB`) và `backend/prisma/backup.prisma` (3 bảng `eMarketBackupDB`).

## Các tệp nguồn & Bản in A3

- **Use Case Diagram (PlantUML, A3 Landscape 1 trang):** [system_usecase_diagram.puml](file:///Users/dinhtronganh/Documents/Github/e-market/docs/diagrams/overview/system_usecase_diagram.puml)
- **Class Diagram (PlantUML, A3 Landscape 1 trang):** [system_class_diagram.puml](file:///Users/dinhtronganh/Documents/Github/e-market/docs/diagrams/overview/system_class_diagram.puml)
- **Bản HTML sẵn sàng xuất PDF / in trực tiếp ra 2 tờ A3 ngang:** [system_diagrams_a3.html](file:///Users/dinhtronganh/Documents/Github/e-market/docs/diagrams/overview/system_diagrams_a3.html)

> **Hướng dẫn in gọn trong tờ A3:**
>
> - **Cách 1 (khuyến nghị, không cần cài Java/Graphviz):** Mở `system_diagrams_a3.html` bằng trình duyệt Chrome/Edge → `Cmd/Ctrl + P` → chọn khổ giấy **A3**, hướng **Ngang (Landscape)**, lề **Tối thiểu (Minimum)**, bật _Background graphics_ → Mỗi sơ đồ nằm trọn gọn trong **1 tờ A3**.
> - **Cách 2 (PlantUML):** Render `system_usecase_diagram.puml` và `system_class_diagram.puml` qua PlantUML Server hoặc VS Code PlantUML extension (đã cấu hình sẵn `page 1x1`, `skinparam dpi 150`, `scale max 2480 width`).

---

## 1. Sơ đồ Use Case Tổng quan — Bố cục 2 tầng (Phương án 2)

> Chia làm **Tầng 0** (Bối cảnh toàn hệ thống + liên thông giữa 4 phân hệ) và **Tầng 1** (4 sơ đồ con chi tiết từng Epic, giữ đủ **100% 34 UC** mà không bị kéo dài dọc).

### 1.1. Tầng 0 — Sơ đồ Bối cảnh Tổng quan (System Context)

```mermaid
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false}, "themeVariables": {"fontFamily": "Arial"}}}%%
flowchart LR
    subgraph ACT_LEFT["Tác nhân hệ thống & người dùng"]
        direction TB
        guest["Khách vãng lai"]
        member["Khách hàng thành viên"]
        cashier["Nhân viên thu ngân"]
        shiftMgr["Quản lý ca / Chi nhánh"]
        staff["NV cửa hàng / Thủ kho"]
        whMgr["Quản lý kho"]
        catMgr["Quản lý danh mục\n(Kho TT)"]
        admin["Quản trị / Super Admin"]
        pay["Sandbox VietQR / EFTPOS"]
        cron["Cron Scheduler"]
    end

    subgraph SYS["Hệ thống Quản lý Chuỗi Siêu thị eMarket (100% Web)"]
        direction TB
        E1["EPIC-01: POS, Tính tiền\n& Ưu đãi điểm/Voucher (9 UC)"]
        E2["EPIC-02: Gọi hàng, Nhập/Xuất\n& Tồn kho đa kho (12 UC)"]
        E3["EPIC-03: Danh mục dùng chung\n& Daily Backup (9 UC)"]
        E4["EPIC-04: Kiosk Web & Hồ sơ\nKhách hàng thành viên (4 UC)"]
    end

    guest --> E4 & E1
    member --> E1 & E4
    cashier --> E1
    shiftMgr --> E1 & E3
    staff --> E2
    whMgr --> E2
    catMgr --> E3
    admin --> E3 & E2
    pay --> E1
    cron --> E3 & E4

    E3 -.->|"Sản phẩm, Giá Tier"| E1
    E3 -.->|"SKU, Ngành hàng"| E2
    E3 -.->|"Giá niêm yết, Vị trí kệ"| E4
    E2 -.->|"HSD lô gần nhất (FEFO)"| E4
    E1 -.->|"Trừ tồn COMPLETED"| E2
    E4 -.->|"Hồ sơ & Hạng thẻ"| E1
    E1 -.->|"Hóa đơn & Doanh số Quý"| E4
```

### 1.2. Tầng 1 — 4 Sơ đồ Use Case chi tiết theo từng Epic (34 UC)

#### EPIC-01: Bán hàng POS, Tính tiền & Ưu đãi điểm thưởng (`9 UC`)

```mermaid
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false}, "themeVariables": {"fontFamily": "Arial"}}}%%
flowchart LR
    guest1["Khách vãng lai"]
    member1["Khách hàng thành viên"]
    cashier1["Nhân viên thu ngân"]
    shiftMgr1["Quản lý ca / CH trưởng"]
    pay1["Sandbox VietQR / EFTPOS"]

    subgraph E1["EPIC-01: POS Web (PC / Laptop / Smartphone)"]
        pos01(["POS-UC01: Mở/Đóng ca & Z-Report"])
        pos02(["POS-UC02: Định danh hội viên (SĐT/QR)"])
        pos03(["POS-UC03: Đăng ký nhanh hội viên (5s)"])
        pos04(["POS-UC04: Nhập/Quét SKU & Giá Tier 3→2→1"])
        pos05(["POS-UC05: Áp Voucher & Điểm (≤50%)"])
        pos06(["POS-UC06: Thanh toán Tiền mặt / Sandbox"])
        pos07(["POS-UC07: Hóa đơn Web, Trừ FEFO, Cộng điểm"])
        pos08(["POS-UC08: Hủy DRAFT / Xóa >500k (PIN)"])
        pos09(["POS-UC09: Offline IndexedDB & Sync FIFO"])
    end

    guest1 --> pos04
    member1 --> pos02
    cashier1 --> pos01 & pos02 & pos03 & pos04 & pos05 & pos06 & pos07 & pos08 & pos09
    shiftMgr1 --> pos01 & pos08
    pay1 --> pos06
    pos06 -.->|"include"| pos07
    pos05 -.->|"extend"| pos04
    pos08 -.->|"extend"| pos04
    pos09 -.->|"include"| pos07
```

#### EPIC-02: Gọi hàng, Nhập/Xuất & Kiểm soát Tồn kho đa kho (`12 UC`)

```mermaid
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false}, "themeVariables": {"fontFamily": "Arial"}}}%%
flowchart LR
    staff2["NV cửa hàng / Thủ kho"]
    whMgr2["Quản lý kho"]
    admin2["Quản trị / Super Admin"]

    subgraph E2["EPIC-02: Kho đa chi nhánh (4 mắt, FEFO, chống âm kho)"]
        gh01(["GH-UC01: Lập yêu cầu gọi hàng"])
        gh02(["GH-UC02: Duyệt gọi hàng (4 mắt)"])
        nk01(["NK-UC01: Lập phiếu nhập (DRAFT)"])
        nk02(["NK-UC02: Gửi duyệt phiếu nhập"])
        nk03(["NK-UC03: Duyệt/Từ chối nhập (4 mắt)"])
        nk04(["NK-UC04: Tiếp nhận thực tế (RECEIVED)"])
        xk01(["XK-UC01: Lập phiếu xuất (FEFO)"])
        xk02(["XK-UC02: Duyệt phiếu xuất (4 mắt)"])
        xk03(["XK-UC03: Xác nhận xuất (ISSUED)"])
        tk01(["TK-UC01: Ngưỡng & Cảnh báo tồn"])
        tk02(["TK-UC02: Điều chuyển kho nội bộ"])
        tk03(["TK-UC03: Quản lý danh mục kho"])
    end

    staff2 --> gh01 & nk01 & nk02 & nk04 & xk01 & xk03 & tk02
    whMgr2 --> gh02 & nk03 & xk02 & tk01 & tk02 & tk03
    admin2 --> tk03
    nk02 -.->|"include"| nk01
    nk04 -.->|"include"| nk03
    xk03 -.->|"include"| xk02
    nk04 -.->|"include"| tk01
    xk03 -.->|"include"| tk01
```

#### EPIC-03: Danh mục dùng chung & Sao lưu dữ liệu (`9 UC`, chuẩn v2)

```mermaid
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false}, "themeVariables": {"fontFamily": "Arial"}}}%%
flowchart LR
    catMgr3["Quản lý danh mục (Kho TT)"]
    branchMgr3["Quản lý Chi nhánh (Read-only)"]
    admin3["Quản trị / Super Admin"]
    cron3["Cron Scheduler"]

    subgraph E3["EPIC-03: Danh mục (Sản phẩm, Ngành hàng) & eMarketBackupDB"]
        dm01a(["DM-UC01a: Thêm mới thủ công"])
        dm01b(["DM-UC01b: Import Excel (.xlsx)"])
        dm02(["DM-UC02: Xem danh sách & chi tiết"])
        dm03(["DM-UC03: Cập nhật (OptLock version)"])
        dm04(["DM-UC04: Xóa / Ngừng hoạt động"])
        bk01(["BK-UC01: Cấu hình sao lưu tự động"])
        bk02(["BK-UC02: Daily Backup (SHA-256)"])
        bk03(["BK-UC03: Giám sát nhật ký (Read-only)"])
        bk04(["BK-UC04: Khôi phục Restore (Super Admin)"])
    end

    catMgr3 --> dm01a & dm01b & dm02 & dm03 & dm04
    branchMgr3 --> dm02
    admin3 --> bk01 & bk02 & bk03 & bk04
    cron3 --> bk02
    dm01b -.->|"extend"| dm01a
```

#### EPIC-04: Trạm Kiosk Web tra cứu & Hồ sơ Khách hàng thành viên (`4 UC`)

```mermaid
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false}, "themeVariables": {"fontFamily": "Arial"}}}%%
flowchart LR
    guest4["Khách vãng lai"]
    member4["Khách hàng thành viên"]
    cron4["Cron Scheduler"]

    subgraph E4["EPIC-04: Kiosk Web & Portal (Không có Thu ngân / Điểm / Voucher)"]
        k01(["UC-01: Tra cứu Kiosk Web (No Login, 45s)"])
        k02(["UC-02: Đăng ký, Hồ sơ & Cấp thẻ STANDARD"])
        k03(["UC-03: Xét hạng cuối Quý (Batch Job)"])
        k04(["UC-04: Thẻ điện tử & Lịch sử đơn (Portal)"])
    end

    guest4 --> k01
    member4 --> k02 & k04
    cron4 --> k03
```

---

## 2. Sơ đồ Lớp Tổng quan (Mermaid Preview — 32 Thực thể + 3 Design Patterns)

```mermaid
classDiagram
    direction LR

    namespace Core_Auth {
        class Warehouse {
            +id: BigInt
            +code: String
            +type: WarehouseType
        }
        class Store {
            +id: BigInt
            +warehouseId: BigInt
            +code: String
        }
        class UserAccount {
            +id: BigInt
            +role: UserRole
            +managerPinHash: String
            +verifyPin(pin)
        }
        class AuditLog {
            +id: BigInt
            +action: String
            +entityName: String
            +reason: String
        }
    }

    namespace EPIC03_Catalog_Backup {
        class Category {
            +id: BigInt
            +code: String
            +version: Int
        }
        class Product {
            +id: BigInt
            +sku: String
            +unitCost: Decimal
            +retailPrice: Decimal
            +version: Int
        }
        class ProductBarcode {
            +barcode: String
            +isPrimary: Boolean
        }
        class Supplier {
            +id: BigInt
            +code: String
        }
        class BackupConfig {
            +scheduleCron: String
            +retentionDays: Int
        }
        class BackupFile {
            +fileName: String
            +sha256Hash: String
            +status: BackupStatus
        }
        class BackupLog {
            +action: BackupAction
            +durationMs: Int
        }
    }

    namespace EPIC01_POS {
        class WorkShift {
            +openingFloat: Decimal
            +closingCash: Decimal
            +status: ShiftStatus
        }
        class Order {
            +orderCode: String
            +offlineRef: String
            +totalAmount: Decimal
            +status: OrderStatus
        }
        class OrderItem {
            +qty: Decimal
            +unitPrice: Decimal
            +pricingTier: String
        }
        class Payment {
            +method: PaymentMethod
            +amount: Decimal
        }
        class LoyaltyAccount {
            +pointsBalance: Int
        }
        class Voucher {
            +code: String
            +discountValue: Decimal
        }
        class IPricingStrategy {
            <<interface>>
            +canApply()
            +calculatePrice()
        }
        class PricingContextService
    }

    namespace EPIC02_Inventory {
        class InventoryBalance {
            +qtyOnHand: Decimal
            +qtyReserved: Decimal
            +qtyAvailable: Decimal
        }
        class InventoryPolicy {
            +minThreshold: Decimal
            +maxThreshold: Decimal
            +nearExpiryDays: Int
        }
        class WarehouseSupplier
        class ProductBatch {
            +batchNo: String
            +expiryDate: Date
            +qtyRemaining: Decimal
        }
        class StockAlert {
            +alertType: AlertType
            +status: AlertStatus
        }
        class StoreReplenishmentRequest {
            +status: DocStatus
        }
        class StoreReplenishmentItem
        class GoodsReceipt {
            +status: DocStatus
        }
        class GoodsReceiptItem
        class GoodsIssue {
            +status: DocStatus
        }
        class GoodsIssueItem
        class StockTransfer {
            +status: TransferStatus
        }
        class StockTransferItem
        class StockAlertObserver {
            <<observer>>
            +handleStockChanged()
        }
    }

    namespace EPIC04_Kiosk_Portal {
        class CustomerTier {
            +code: TierCode
            +minSpend: Decimal
        }
        class Customer {
            +phone: String
            +cardCode: String
            +quarterSpend: Decimal
        }
        class KioskProductDTO {
            <<DTO>>
            +sku: String
            +retailPrice: Decimal
            +nearestExpiryDate: Date
        }
        class KioskStoreDTO {
            <<DTO>>
            +code: String
        }
        class ILoyaltyStrategy {
            <<interface>>
            +matches()
            +evaluate()
        }
        class LoyaltyContextService
    }

    Store "1" -- "1" Warehouse
    Store "1" -- "0..*" UserAccount
    UserAccount "1" -- "0..*" AuditLog
    Category "1" -- "0..*" Product
    Product "1" -- "0..*" ProductBarcode
    BackupFile "0..1" -- "0..*" BackupLog

    WorkShift "1" -- "0..*" Order
    Order "1" *-- "1..*" OrderItem
    Order "1" *-- "0..*" Payment
    Voucher "0..1" -- "0..*" Order
    Customer "0..1" -- "0..*" Order
    Customer "1" -- "0..1" LoyaltyAccount
    PricingContextService o--> IPricingStrategy
    Order ..> PricingContextService

    Warehouse "1" -- "0..*" InventoryBalance
    Product "1" -- "0..*" InventoryBalance
    Warehouse "1" -- "0..*" InventoryPolicy
    Warehouse "1" -- "0..*" WarehouseSupplier
    Supplier "1" -- "0..*" WarehouseSupplier
    Warehouse "1" -- "0..*" ProductBatch
    Product "1" -- "0..*" ProductBatch
    StoreReplenishmentRequest "1" *-- "1..*" StoreReplenishmentItem
    GoodsReceipt "1" *-- "1..*" GoodsReceiptItem
    GoodsIssue "1" *-- "1..*" GoodsIssueItem
    StockTransfer "1" *-- "1..*" StockTransferItem
    StockAlertObserver ..> StockAlert
    StockAlertObserver ..> InventoryPolicy
    InventoryBalance ..> StockAlertObserver

    CustomerTier "1" -- "0..*" Customer
    LoyaltyContextService o--> ILoyaltyStrategy
    LoyaltyContextService ..> Customer
    Product ..> KioskProductDTO
    ProductBatch ..> KioskProductDTO
    Store ..> KioskStoreDTO
```
