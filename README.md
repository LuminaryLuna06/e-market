# Hệ thống Quản lý Chuỗi Siêu thị eMarket

> **Tài liệu tổng quan kiến trúc & đặc tả hệ thống theo từng phân hệ nghiệp vụ**  
> Học phần: Đồ án Công nghệ phần mềm (CNPM – K69) | Nhóm thực hiện: **Nhóm 1 – Lớp 69CS1** | Kỳ 1 / Năm học 2026

---

## Mục lục

1. [Tổng quan hệ thống](#1-tổng-quan-hệ-thống)
2. [Kiến trúc, công nghệ & tác nhân sử dụng](#2-kiến-trúc-công-nghệ--tác-nhân-sử-dụng)
3. [Tổng quan các phân hệ nghiệp vụ](#3-tổng-quan-các-phân-hệ-nghiệp-vụ)
   - [Phân hệ 1 (EPIC-01): Bán hàng tại quầy (POS), Tính tiền & Ưu đãi điểm thưởng](#phân-hệ-1-epic-01-bán-hàng-tại-quầy-pos-tính-tiền--ưu-đãi-điểm-thưởng)
   - [Phân hệ 2 (EPIC-02): Gọi hàng, Nhập/Xuất & Kiểm soát Tồn kho đa kho](#phân-hệ-2-epic-02-gọi-hàng-nhậpxuất--kiểm-soát-tồn-kho-đa-kho)
   - [Phân hệ 3 (EPIC-03): Danh mục dùng chung & Sao lưu dữ liệu](#phân-hệ-3-epic-03-danh-mục-dùng-chung--sao-lưu-dữ-liệu)
   - [Phân hệ 4 (EPIC-04): Trạm Kiosk tra cứu & Hồ sơ Khách hàng thành viên](#phân-hệ-4-epic-04-trạm-kiosk-tra-cứu--hồ-sơ-khách-hàng-thành-viên)
4. [Liên thông dữ liệu giữa các phân hệ](#4-liên-thông-dữ-liệu-giữa-các-phân-hệ)
5. [Cấu trúc kho lưu trữ & trạng thái dự án hiện tại](#5-cấu-trúc-kho-lưu-trữ--trạng-thái-dự-án-hiện-tại)
6. [Quy ước phát triển & quy trình làm việc](#6-quy-ước-phát-triển--quy-trình-làm-việc)

---

## 1. Tổng quan hệ thống

### 1.1. Bối cảnh & Mục tiêu

**eMarket** (_eMarket Supermarket Management System_) là giải pháp phần mềm Web quản trị chuỗi siêu thị bán lẻ đa chi nhánh, kết nối các điểm bán và kho hàng về hệ thống trung tâm qua mạng Internet. Hệ thống tập trung giải quyết 4 vấn đề cốt lõi:

1. **Tốc độ xử lý & độ chính xác giá tại quầy bán hàng (POS):** Chuẩn hóa nhận diện mã sản phẩm, tự động áp giá theo phân hạng khách hàng (`Tier 1/2/3`), tính toán ưu đãi điểm/Voucher và duy trì bán hàng liên tục qua **Offline Mode** khi mất mạng.
2. **Điều phối gọi hàng & kiểm soát tồn kho đa kho:** Kết nối luồng gọi hàng từ cửa hàng chi nhánh về kho, kiểm soát quy trình nhập – xuất kho theo nguyên tắc **4 mắt** (lập phiếu và duyệt phiếu tách biệt), quản lý lô/hạn sử dụng (**FEFO**), chống âm kho tuyệt đối và tự động cảnh báo ngưỡng tồn Min/Max/cận date.
3. **Đồng bộ danh mục & an toàn dữ liệu:** Quản lý tập trung 2 bộ danh mục dùng chung (`Sản phẩm`, `Ngành hàng`) toàn chuỗi và thực hiện sao lưu dữ liệu tự động hằng ngày (**Daily Backup**), hỗ trợ khôi phục khi gặp sự cố. _(Phạm vi đồ án **không bao gồm** nghiệp vụ quản lý công nợ, báo cáo thống kê và xuất file Excel/PDF)._
4. **Minh bạch thông tin cho khách hàng:** Cung cấp **Kiosk Web tra cứu công cộng** (không cần đăng nhập) để xem giá niêm yết theo chi nhánh và hạn sử dụng sản phẩm, kết hợp **Cổng Web Khách hàng** theo dõi hồ sơ thành viên và lịch sử mua sắm.

### 1.2. Mô hình triển khai & Phạm vi

```mermaid
flowchart TD
    HQ["🏢 Máy chủ Trung tâm (Central Server & SQL Server)<br/>• Dữ liệu tập trung phân lập theo store_id<br/>• 2 Danh mục dùng chung (Sản phẩm, Ngành hàng)<br/>• Daily Backup & Xét hạng thành viên"]

    subgraph BR["🛒 Mỗi Chi nhánh Siêu thị (store_id) — Chạy trên Web (PC / Điện thoại)"]
        POS["💳 Giao diện POS Bán hàng (EPIC-01)<br/>• Nhập/quét mã qua bàn phím/camera<br/>• Pricing Tier, Điểm thưởng & Voucher<br/>• Thanh toán & Offline Cache (SQLite/IndexedDB)"]
        WH["📦 Phân hệ Kho & Gọi hàng (EPIC-02)<br/>• Gọi hàng từ cửa hàng đến kho<br/>• Nhập kho, Lập phiếu xuất & Chuyển kho<br/>• Lô/HSD (FEFO) & Cảnh báo Min/Max"]
        KIOSK["🖥️ Trạm Kiosk Web Tra cứu (EPIC-04)<br/>• Không cần đăng nhập (Read-only GET)<br/>• Tra cứu giá chi nhánh, HSD FEFO, vị trí kệ<br/>• Tự động Reset sau 45 giây"]
    end

    PORTAL["🌐 Cổng Web Khách hàng (EPIC-04)<br/>• Hồ sơ thành viên & Hạng thẻ<br/>• Lịch sử đơn hàng đa kênh"]

    HQ <===>|"RESTful API / WebSocket / Webhook"| POS
    HQ <===>|"RESTful API / ACID Transaction"| WH
    HQ --->|"Read-only HTTP GET (Rate Limit)"| KIOSK
    HQ <===>|"JWT Auth (SĐT + Mật khẩu)"| PORTAL
```

- **Trong phạm vi (In-Scope):** Thực hiện 4 phân hệ nghiệp vụ cốt lõi (Bán hàng POS & Ưu đãi; Gọi hàng – Nhập/Xuất – Tồn kho đa kho; Danh mục dùng chung – Daily Backup; Kiosk tra cứu & Hồ sơ khách hàng thành viên) trên nền tảng Web với **CSDL tập trung** phân lập theo `store_id`.
- **Môi trường phần cứng thực tế của nhóm:** Toàn bộ hệ thống được thiết kế, cài đặt và kiểm thử dưới dạng ứng dụng Web chạy trên **máy tính cá nhân (PC/Laptop) và điện thoại di động (Smartphone)**, **không sử dụng thiết bị phần cứng chuyên dụng** (không dùng máy POS chuyên dụng, máy in nhiệt 80mm vật lý, két đựng tiền RJ11, đầu đọc đa tia chuyên dụng hay cân điện tử vật lý):
  - _Nhập/quét mã vạch:_ Nhập mã SKU/Barcode bằng bàn phím hoặc quét qua camera của laptop/điện thoại.
  - _Cân hàng & Thanh toán điện tử:_ Nhập khối lượng trực tiếp trên giao diện; thanh toán thẻ/VietQR được mô phỏng qua phần mềm/Sandbox.
  - _Hóa đơn bán hàng:_ Hiển thị trực tiếp trên màn hình trình duyệt.
- **Ngoài phạm vi (Out-of-Scope):** Nghiệp vụ **quản lý công nợ** (công nợ NCC, công nợ khách sỉ, hạn mức tín dụng, đối soát tuổi nợ), **báo cáo thống kê và xuất file Excel/PDF**, kế toán sổ cái – thuế chuyên sâu, tính lương nhân sự, điều vận đội xe logistics và kết nối phần cứng POS/máy cà thẻ ngân hàng vật lý.

---

## 2. Kiến trúc, công nghệ & tác nhân sử dụng

### 2.1. Định hướng công nghệ & thiết kế (theo `Form No.1/PD` & `Form No.7/TS`)

| Thành phần                    | Công nghệ / Mô hình dự kiến                                                                                                                                                                   |
| :---------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Kiến trúc phần mềm**        | Ứng dụng Web phân tầng (`Controller – Service – Repository`), RESTful API kết hợp WebSocket (cảnh báo thời gian thực)                                                                         |
| **Frontend**                  | React (TypeScript) / HTML5, CSS3, TailwindCSS — giao diện Web Responsive chạy trên trình duyệt máy tính và điện thoại cho POS, Kiosk, Cổng Web Khách hàng và Back-office (`Base CRUD Layout`) |
| **Backend**                   | Node.js (NestJS / Express) hoặc Python (FastAPI), xác thực phân quyền RBAC (JWT), ACID Transaction, Pessimistic Locking và Cron Scheduler                                                     |
| **Cơ sở dữ liệu**             | **Microsoft SQL Server 2016+ (Developer Edition)** (dữ liệu tập trung phân lập theo `store_id`) + **SQLite / IndexedDB** trên trình duyệt cho POS Offline Mode                                |
| **Design Patterns trọng tâm** | `Strategy Pattern` (`IPricingStrategy` cho định giá đa tầng) và `Observer Pattern` (tự động phát cảnh báo tồn kho Min/Max/cận date)                                                           |
| **Công cụ mô hình hóa & UI**  | Visual Paradigm / StarUML / Draw.io (UML, ERD), Figma (Mockup UI/UX), Git/GitHub                                                                                                              |

### 2.2. Các tác nhân hệ thống (Actors)

_(Đã loại bỏ các tác nhân không còn thuộc phạm vi đồ án: **Kế toán kho**, **Kế toán công nợ**)._

1. **Khách vãng lai (Guest Shopper):** Tra cứu giá, HSD và vị trí kệ tại giao diện Kiosk Web (không đăng nhập) hoặc mua hàng với giá bán lẻ Tier 1.
2. **Khách hàng thành viên (Member / Wholesale Buyer):** Định danh qua SĐT/mã QR để hưởng giá ưu đãi Tier 2/Tier 3, tích/tiêu điểm và dùng Voucher tại quầy POS; đăng nhập Cổng Web Khách hàng xem hồ sơ, hạng thẻ và lịch sử đơn hàng.
3. **Nhân viên thu ngân (Cashier):** Vận hành màn hình POS trên trình duyệt máy tính/điện thoại: mở/đóng ca (`Z-Report`), định danh/đăng ký nhanh hội viên, nhập/quét mã sản phẩm, áp điểm thưởng/Voucher, xử lý thanh toán và hiển thị hóa đơn trên trình duyệt. _(Chỉ tham gia ở Phân hệ 1 – POS, không làm tác nhân của Phân hệ 4)._
4. **Nhân viên cửa hàng / Thủ kho & Quản lý kho:** Nhân viên cửa hàng/Thủ kho gửi yêu cầu gọi hàng từ cửa hàng đến kho, lập phiếu nhập kho và phiếu xuất kho, ghi nhận thực tế theo lô/HSD; Quản lý kho phê duyệt phiếu theo nguyên tắc 4 mắt và xử lý cảnh báo tồn kho.
5. **Quản lý ca / Quản lý danh mục & chi nhánh:** Quản lý ca/cửa hàng trưởng xác nhận các thao tác nhạy cảm tại quầy POS (hủy đơn hàng đang lập hoặc xóa sản phẩm giá trị lớn có lý do và mã PIN xác nhận) và đối soát doanh thu tiền mặt cuối ca; `Quản lý danh mục tại Kho trung tâm` quản trị 2 bộ danh mục dùng chung (`Sản phẩm`, `Ngành hàng`), còn `Quản lý Chi nhánh` chỉ có quyền xem (read-only).
6. **Quản trị hệ thống (Super Admin):** Quản lý tài khoản, phân quyền RBAC, cấu hình chính sách hạng thẻ/Kiosk, giám sát nhật ký sao lưu và thực thi khôi phục dữ liệu (`Restore`).
7. **Tác nhân tự động (System Actors):** Bộ lập lịch (`Cron Scheduler`: Daily Backup, Batch Job xét hạng thành viên cuối Quý) và Cổng thanh toán mô phỏng (`Sandbox EFTPOS / VietQR Webhook`).

---

## 3. Tổng quan các phân hệ nghiệp vụ

Hệ thống eMarket hiện tại được tổ chức thành **4 phân hệ nghiệp vụ độc lập** (`EPIC-01` đến `EPIC-04`), điều phối kiến trúc tổng thể bởi `EPIC-00` (**Đinh Trọng Anh**):

| Mã Epic     | Tên Phân hệ                                             | Người phụ trách                                    | Tài liệu gốc trong repo                                                                                                                                                                                                                                          |
| :---------- | :------------------------------------------------------ | :------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **EPIC-01** | Bán hàng tại quầy (POS), Tính tiền & Ưu đãi điểm thưởng | Nguyễn Dương Nhật Minh _(phối hợp Đinh Trọng Anh)_ | [Form-No.2-CRS-Epic1.docx](docs/v1-final/Form-No.2-CRS-Epic1.docx), [Form-No.3-RA-Epic1.docx](docs/v1-final/Form-No.3-RA-Epic1.docx)                                                                                                                             |
| **EPIC-02** | Gọi hàng, Nhập/Xuất & Kiểm soát Tồn kho đa kho          | Nghiêm Trường An                                   | [Form-No.2-CRS-Epic2.docx](docs/v1-final/Form-No.2-CRS-Epic2.docx), [Form-No.3-RA-Epic2.docx](docs/v1-final/Form-No.3-RA-Epic2.docx)                                                                                                                             |
| **EPIC-03** | Danh mục dùng chung & Sao lưu dữ liệu                   | Hà Nguyễn Minh Hiếu                                | [Form-No.2-CRS-Epic3-v2.docx](not-final-docs/last/Form-No.2-CRS-Epic3-v2.docx), [Form-No.3-RA-Epic3-v2.docx](not-final-docs/last/Form-No.3-RA-Epic3-v2.docx), [Form-No.4-CD-Epic3-v2.docx](not-final-docs/last/Form-No.4-CD-Epic3-v2.docx), [Form-No.5-TD-Epic3.docx](not-final-docs/v2-final/Form-No.5-TD-Epic3.docx) |
| **EPIC-04** | Trạm Kiosk tra cứu & Hồ sơ Khách hàng thành viên        | Trần Anh Quân                                      | [Form-No.2-CRS-Epic4-v2.docx](not-final-docs/last/Form-No.2-CRS-Epic4-v2.docx), [Form_No.3_RA-Epic4-v2.docx](not-final-docs/last/Form_No.3_RA-Epic4-v2.docx), [Form-No.4-CD-Epic4.docx](not-final-docs/v2-final/Form-No.4-CD-Epic4.docx), [Form-No.5-TD-Epic4.docx](not-final-docs/v2-final/Form-No.5-TD-Epic4.docx) |

---

### Phân hệ 1 (EPIC-01): Bán hàng tại quầy (POS), Tính tiền & Ưu đãi điểm thưởng

Phân hệ vận hành giao diện bán hàng Web trên máy tính/điện thoại, xử lý trọn vẹn quy trình tính tiền, áp giá đa tầng, ưu đãi điểm thưởng/Voucher tại quầy và bán hàng ngoại tuyến.

#### Phạm vi & Chức năng chính (`FR-101` → `FR-110`)

- **Quản lý ca & đối soát tiền mặt (`FR-101`):** Khai báo tiền đầu ca (`Opening Float`), tự khóa phiên khi không thao tác 15 phút, kiểm đếm tiền cuối ca và xuất báo cáo kết ca (`Z-Report`).
- **Định danh & đăng ký nhanh hội viên (`FR-102`, `FR-106`):** Tra cứu hội viên theo SĐT/QR (`≤ 1 giây`) hoặc tạo nhanh tài khoản hạng `STANDARD` tại quầy trong `≤ 5 giây` (chỉ cần SĐT, không ràng buộc giá trị đơn tối thiểu).
- **Nhận diện sản phẩm & Pricing Tier (`FR-103`, `FR-104`):** Nhập SKU/Barcode bằng bàn phím hoặc quét qua camera máy tính/điện thoại, nhập khối lượng hàng cân trên giao diện Web và tự động áp giá theo thứ bậc:
  1. **Tier 3 (Giá mua nhiều/sỉ):** Khi `quantity >= min_bulk_quantity`.
  2. **Tier 2 (Giá thành viên):** Khi đã định danh khách hàng thành viên.
  3. **Tier 1 (Giá bán lẻ):** Mặc định cho khách vãng lai.
- **Tích điểm, Tiêu điểm & Áp dụng Voucher (`FR-105`, `FR-108`):** Toàn bộ nghiệp vụ sử dụng điểm và Voucher khi thanh toán tập trung tại Phân hệ 1 (không lặp lại ở Phân hệ 4): quy đổi `100 điểm = 10.000 VNĐ` (giới hạn tối đa 50% giá trị đơn hàng), kiểm tra hiệu lực Voucher và cộng điểm mới ngay khi hóa đơn hoàn tất (`COMPLETED`).
- **Thanh toán & Hiển thị hóa đơn trên Web (`FR-107`, `FR-108`):** Hỗ trợ Tiền mặt (tự tính tiền thừa), chuyển khoản `VietQR` động / thẻ (mô phỏng qua Sandbox Webhook trên Web) và hiển thị hóa đơn trực tiếp trên trình duyệt.
- **Trừ tồn kho & Offline Mode (`FR-109`, `FR-110`):** Trừ tồn kho chi nhánh theo `store_id` khi hoàn tất đơn; tự động lưu đơn tạm (`OFF-...`) vào `SQLite`/`IndexedDB` của trình duyệt khi mất mạng và đồng bộ FIFO khi có kết nối trở lại.
- **Xử lý ngoại lệ hủy đơn / xóa món giá trị lớn (Làm rõ nghiệp vụ):**
  - _Lý do thực tế:_ Trước khi bấm thanh toán, thu ngân có thể chỉnh giảm hoặc xóa món nhầm trong giỏ hàng. Tuy nhiên, nếu thu ngân **hủy toàn bộ đơn hàng đang lập** hoặc **xóa sản phẩm có giá trị lớn (`> 500.000 VNĐ`)**, hệ thống yêu cầu **Quản lý ca nhập mã PIN/mật khẩu xác nhận trực tiếp trên popup màn hình POS** kèm lý do và lưu nhật ký kiểm tra (`Audit Log`) nhằm phòng ngừa gian lận thu ngân tự ý xóa hàng sau khi đã thu tiền mặt của khách. _(Nội dung này cần viết rõ ràng theo đúng luồng thao tác trên Web; nếu không sử dụng cơ chế xác nhận của Quản lý ca thì lược bỏ thành hủy đơn thông thường trước thanh toán)._

#### Danh sách Use Case (`POS-UC01` → `POS-UC09` — bám sát môi trường Web PC/Điện thoại)

| Module con                         | Mã UC      | Tên Use Case                                                                                                      |
| :--------------------------------- | :--------- | :---------------------------------------------------------------------------------------------------------------- |
| **Quản lý Ca & Hội viên**          | `POS-UC01` | Mở ca & Đóng ca bán hàng (Đối soát doanh thu & Z-Report)                                                          |
|                                    | `POS-UC02` | Định danh hội viên nhanh qua Số điện thoại / Mã QR                                                                |
|                                    | `POS-UC03` | Đăng ký nhanh hội viên tại quầy (Fast Enrollment 5s)                                                              |
| **Tính tiền, Ưu đãi & Thanh toán** | `POS-UC04` | Nhập/Quét mã sản phẩm bằng camera/bàn phím & Tính giá theo Tier                                                   |
|                                    | `POS-UC05` | Áp dụng Voucher & Quy đổi điểm thưởng khi thanh toán                                                              |
|                                    | `POS-UC06` | Xử lý thanh toán Tiền mặt & Mô phỏng Chuyển khoản/Thẻ trên Web                                                    |
|                                    | `POS-UC07` | Hiển thị hóa đơn trên trình duyệt, Trừ tồn kho chi nhánh & Cộng điểm                                              |
| **Ngoại lệ & Ngoại tuyến**         | `POS-UC08` | Xác nhận hủy đơn đang lập / xóa món giá trị lớn (> 500.000đ) _(hoặc lược bỏ nếu không áp dụng phê duyệt quản lý)_ |
|                                    | `POS-UC09` | Bán hàng chế độ Ngoại tuyến (Local Cache trình duyệt) & Tự đồng bộ                                                |

---

### Phân hệ 2 (EPIC-02): Gọi hàng, Nhập/Xuất & Kiểm soát Tồn kho đa kho

Phân hệ tập trung vào luồng **gọi hàng từ cửa hàng chi nhánh đến kho**, **lập phiếu nhập/xuất kho**, và **kiểm soát tồn kho đa kho** theo nguyên tắc 4 mắt. _(Đã loại bỏ tác nhân **Kế toán kho** cùng các chức năng/UC **Đối chiếu tồn kho**, **Xử lý chênh lệch** và **Xem lịch sử giao dịch** theo góp ý thông qua)._

#### Phạm vi & Chức năng trọng tâm

- **Quản lý danh mục kho & Kiểm soát tồn kho đa kho:**
  - Tạo/cập nhật/ngưng hoạt động kho; theo dõi tồn thực tế (`quantity_on_hand`), giữ chỗ (`quantity_reserved`) và tồn khả dụng (`quantity_available = quantity_on_hand - quantity_reserved`) theo từng cặp `(kho, sản phẩm)`.
  - Quản lý số lô (`batch_no`) và hạn sử dụng (**FEFO** – ưu tiên xuất lô gần hết hạn trước).
  - **Chống âm kho tuyệt đối** tại mọi kho; cấu hình ngưỡng `Min / Max / Cận date` riêng cho từng `(kho, sản phẩm)` và tự động phát cảnh báo `LOW_STOCK`, `OVER_STOCK`, `OUT_OF_STOCK`, `NEAR_EXPIRY`.
- **Xử lý gọi hàng từ cửa hàng đến kho:**
  - Cửa hàng chi nhánh (hoặc hệ thống gợi ý khi tồn chạm ngưỡng `Min`) lập **Yêu cầu gọi hàng** gửi về kho nguồn (kho trung tâm hoặc kho điều phối).
  - Kho tiếp nhận yêu cầu gọi hàng, kiểm tra tồn khả dụng tại kho nguồn và phê duyệt điều phối giao hàng cho cửa hàng.
- **Quy trình Nhập kho (Kiểm soát 4 mắt):**
  - Thủ kho lập phiếu nhập kho từ NCC (ghi nhận mặt hàng, số lô, HSD) và gửi chờ duyệt.
  - Quản lý kho kiểm tra và duyệt/từ chối phiếu `PENDING`.
  - Khi xác nhận tiếp nhận hàng thực tế (`RECEIVED`), hệ thống cộng tăng tồn kho tương ứng; phiếu đã `RECEIVED` bị khóa sửa/xóa.
- **Quy trình Lập phiếu xuất & Cập nhật tồn kho:**
  - Thủ kho lập **phiếu xuất kho** (xuất theo yêu cầu gọi hàng từ cửa hàng, xuất chuyển kho nội bộ hoặc xuất trả NCC).
  - Quản lý kho kiểm tra và phê duyệt phiếu xuất (`4 mắt`).
  - Khi xác nhận xuất hàng thực tế (`ISSUED`), hệ thống trừ tồn kho nguồn (và cộng tồn kho nhận nếu là điều chuyển nội bộ cho cửa hàng), đảm bảo không bao giờ âm kho.

#### Nhóm Use Case trọng tâm sau điều chỉnh

- **Luồng Gọi hàng cửa hàng → kho:** Lập yêu cầu gọi hàng từ cửa hàng; Kiểm tra khả dụng & Duyệt yêu cầu gọi hàng tại kho.
- **Luồng Nhập kho:** Lập phiếu nhập kho (`UC-1`); Kiểm tra và duyệt phiếu nhập (`UC-2`); Gửi phiếu nhập kho chờ duyệt (`UC-3`); Tiếp nhận thực tế & Hoàn tất nhập kho (`UC-4`).
- **Luồng Xuất kho & Kiểm soát tồn kho:** Lập phiếu xuất kho (`XK-UC-1`); Kiểm tra và duyệt phiếu xuất (`XK-UC-2`); Xác nhận xuất hàng thực tế & Cập nhật tồn kho (`XK-UC-3`); Cấu hình ngưỡng & Cảnh báo tồn kho (`LOW_STOCK` / `OVER_STOCK` / `NEAR_EXPIRY`).

---

### Phân hệ 3 (EPIC-03): Danh mục dùng chung & Sao lưu dữ liệu

Phân hệ đảm nhiệm quản trị dữ liệu danh mục nền tảng toàn chuỗi và bảo vệ an toàn cơ sở dữ liệu thông qua sao lưu/khôi phục. _(Đã loại bỏ toàn bộ nghiệp vụ **Quản lý Công nợ**, tác nhân **Kế toán công nợ**, **Báo cáo thống kê** và **Xuất Excel/PDF**)._

#### Phạm vi & Chức năng chính

- **Quản lý & đồng bộ danh mục dùng chung (`FR-301` → `FR-304`):**
  - Quản lý **2 bộ danh mục** (**Sản phẩm (`Product`)**, **Ngành hàng (`Category`)**) trên cùng chuẩn `Base CRUD Template` (tìm kiếm, lọc, phân trang). `Quản lý danh mục tại Kho trung tâm` có quyền CRUD + Import Excel + đồng bộ; `Quản lý Chi nhánh` chỉ có quyền xem (read-only).
  - Hỗ trợ Import hàng loạt từ Excel (kèm báo cáo dòng lỗi) và nhập/tìm mã sản phẩm qua bàn phím hoặc camera trên máy tính/điện thoại.
  - Mã danh mục duy nhất và không cho sửa sau khi tạo; hỗ trợ **Optimistic Locking** (`version` → trả `409 Conflict` nếu xung đột); **chặn xóa vật lý** nếu bản ghi đã phát sinh giao dịch hoặc còn tồn kho (chỉ cho phép chuyển trạng thái _Ngừng hoạt động_); ghi `Audit Log` khi thay đổi dữ liệu nhạy cảm như giá bán.
- **Sao lưu & Khôi phục dữ liệu (`FR-305` → `FR-308`):**
  - **Cấu hình & Daily Backup (`FR-305`, `FR-306`):** Thiết lập lịch và số ngày lưu trữ; bộ lập lịch tự động sao lưu CSDL hằng ngày ở chế độ online không làm gián đoạn bán hàng, đặt tên chuẩn `Backup_YYYYMMDD_HHmmss`, lưu tách biệt (`eMarketBackupDB`) và kiểm tra tính toàn vẹn tệp (`SHA-256`).
  - **Giám sát & Restore (`FR-307`, `FR-308`):** Xem nhật ký sao lưu ở chế độ read-only; chỉ `Super Admin` được thực hiện khôi phục khi có sự cố (yêu cầu mật khẩu xác nhận tối đa 3 lần sai, bật chế độ bảo trì, tạo bản sao lưu an toàn trước khi ghi đè và rollback nếu thất bại).

#### Danh sách Use Case (`8 Use Cases` sau khi bỏ Công nợ, Báo cáo & Xuất Excel/PDF — đồng bộ mã v2)

| Module con              | Mã UC     | Mã FR    | Tên Use Case                                            |
| :---------------------- | :-------- | :------- | :------------------------------------------------------ |
| **Danh mục chung**      | `DM-UC01` | `FR-301` | Thêm mới dữ liệu danh mục (thủ công & Import Excel)     |
|                         | `DM-UC02` | `FR-302` | Xem danh sách và chi tiết dữ liệu danh mục              |
|                         | `DM-UC03` | `FR-303` | Cập nhật thông tin danh mục                             |
|                         | `DM-UC04` | `FR-304` | Xóa hoặc ngừng hoạt động dữ liệu danh mục               |
| **Sao lưu & Khôi phục** | `BK-UC01` | `FR-305` | Thiết lập cấu hình sao lưu tự động                      |
|                         | `BK-UC02` | `FR-306` | Thực thi sao lưu dữ liệu (Daily Backup)                 |
|                         | `BK-UC03` | `FR-307` | Giám sát nhật ký sao lưu                                |
|                         | `BK-UC04` | `FR-308` | Khôi phục dữ liệu (Restore — `Super Admin`)             |

---

### Phân hệ 4 (EPIC-04): Trạm Kiosk tra cứu & Hồ sơ Khách hàng thành viên

Phân hệ cung cấp giao diện Web tra cứu sản phẩm công cộng (không cần đăng nhập) và quản lý hồ sơ – thứ hạng – lịch sử mua sắm của khách hàng trên Cổng Web Khách hàng.

> [!IMPORTANT]
> **Điều chỉnh phạm vi theo góp ý:**
>
> - **Môi trường triển khai:** Chạy dưới dạng ứng dụng Web trên **máy tính và điện thoại**, không sử dụng thiết bị Kiosk/máy quét chuyên dụng (hỗ trợ tìm kiếm theo tên/SKU hoặc quét mã qua camera thiết bị).
> - **Loại bỏ phần trùng lặp với Phân hệ 1 (Minh):** Bỏ toàn bộ nghiệp vụ **tích điểm, tiêu điểm, áp dụng/phát hành Voucher** khỏi Phân hệ 4.
> - **Loại bỏ tác nhân:** Bỏ actor **Thu ngân** khỏi Phân hệ 4 (chỉ còn _Khách vãng lai_, _Khách hàng thành viên_, _Quản trị hệ thống_ và _Bộ lập lịch_).

#### Phạm vi & Chức năng chính (`FR-01` → `FR-07`)

- **Trạm Kiosk Web tra cứu công cộng – No Login (`FR-01`, `FR-02`):**
  - Chạy chế độ _Stateless Guest_ (không đăng nhập, không lưu cookie/thông tin cá nhân), gọi Read-only `HTTP GET` API tách biệt (Rate Limit `30 req/phút/thiết bị`), phản hồi `< 2 giây`.
  - Khách hàng nhập tên/mã SKU hoặc quét mã qua camera trên máy tính/điện thoại để xem giá bán hiện tại theo chi nhánh (`store_id`), giá thành viên, hạn sử dụng lô gần nhất (**FEFO**), xuất xứ và vị trí kệ; **tuyệt đối ẩn giá vốn và số tồn nội bộ**.
  - Tự động đếm ngược **45 giây** không tương tác (_Inactivity Timeout_) để xóa lịch sử tìm kiếm và đưa màn hình về trạng thái chờ `Standby`.
- **Quản lý hồ sơ khách hàng & Tự động cấp thẻ thành viên (`FR-03`, `FR-04`):**
  - Khách hàng tự đăng ký và cập nhật hồ sơ cá nhân trên Website theo **Số điện thoại duy nhất (`phone UNIQUE`)** xác thực bằng **SĐT + Mật khẩu**; tự động kích hoạt thẻ thành viên điện tử (mã Barcode/QR) hạng mặc định `STANDARD` (không ràng buộc đơn tối thiểu 100k).
- **Theo dõi hạng thành viên định kỳ theo Quý (`FR-05`):**
  - Bộ lập lịch (`Scheduled Batch Job`) chạy độc lập vào `23:59:59` ngày cuối mỗi Quý dương lịch (`31/03`, `30/06`, `30/09`, `31/12`) để đối chiếu tổng chi tiêu Quý (`quarter_spend`) và cập nhật hạng thành viên (`STANDARD` `< 2.000.000đ`, `ELITE` `2.000.000đ – < 5.000.000đ`, `VIP` `>= 5.000.000đ`).
- **Cổng Web Khách hàng (`FR-06`):**
  - Hội viên đăng nhập bằng **SĐT + Mật khẩu** (khóa tạm 15 phút khi nhập sai quá 5 lần) để xem mã thẻ điện tử, hạng thẻ hiện tại, tiến trình chi tiêu Quý và tra cứu lịch sử chi tiết các hóa đơn đã hoàn tất (`COMPLETED`, đồng bộ từ quầy POS).
- **Cấu hình ngưỡng hạng, Kiosk & giám sát Batch Job (`FR-07`):**
  - `Quản trị hệ thống` cấu hình ngưỡng xét hạng thành viên, tham số Kiosk (ví dụ timeout) và giám sát nhật ký thực thi của Batch Job xét hạng định kỳ.

#### Danh sách Use Case sau điều chỉnh

| Mã UC   | Tên Use Case                                                     | Tác nhân chính                         |
| :------ | :--------------------------------------------------------------- | :------------------------------------- |
| `UC-01` | Tra cứu thông tin hàng hóa tại giao diện Kiosk Web (No Login)    | Khách vãng lai                         |
| `UC-02` | Đăng ký, quản lý hồ sơ & Tự động cấp thẻ thành viên điện tử      | Khách hàng thành viên                  |
| `UC-03` | Tự động xét hạng thành viên định kỳ theo Quý                     | Hệ thống eMarket (Scheduled Batch Job) |
| `UC-04` | Tra cứu thông tin thẻ & lịch sử mua sắm trên Cổng Web Khách hàng | Khách hàng thành viên                  |

---

## 4. Liên thông dữ liệu giữa các phân hệ

```mermaid
flowchart LR
    E3_CAT["EPIC-03: Danh mục<br/>(Sản phẩm, Ngành hàng, Giá Tier)"] -->|"Đồng bộ mã hàng & giá bán"| E1_POS["EPIC-01: POS & Điểm/Voucher"]
    E3_CAT -->|"Cung cấp SKU & thông tin NCC"| E2_INV["EPIC-02: Gọi hàng & Kho"]
    E3_CAT -->|"Giá bán niêm yết & vị trí kệ"| E4_KIOSK["EPIC-04: Kiosk & Hồ sơ KH"]

    E2_INV -->|"HSD lô gần nhất (FEFO)"| E4_KIOSK
    E1_POS -->|"Hoàn tất đơn (COMPLETED) → Trừ tồn theo store_id"| E2_INV
    E4_KIOSK -->|"Hồ sơ & Hạng thành viên"| E1_POS
    E1_POS -->|"Hóa đơn hoàn tất & Doanh số Quý"| E4_KIOSK
    E3_BK["EPIC-03: Daily Backup"] -->|"Sao lưu định kỳ & Restore CSDL"| E1_POS
```

> [!NOTE]
> **Nguyên tắc phân tách ranh giới và toàn vẹn liên phân hệ:**
>
> - **Ranh giới Phân hệ 1 vs Phân hệ 4:** Mọi thao tác **tính điểm, tiêu điểm và áp dụng Voucher khi thanh toán** do Phân hệ 1 (`EPIC-01`) xử lý; Phân hệ 4 (`EPIC-04`) chỉ quản lý **Kiosk tra cứu**, **hồ sơ khách hàng**, **xét hạng theo Quý** và **Cổng Web xem lịch sử mua sắm** (không có tác nhân Thu ngân).
> - **Thời điểm cập nhật tồn kho:** Phiếu nhập kho chỉ cộng tồn khi đạt trạng thái `RECEIVED`, phiếu xuất kho chỉ trừ tồn khi đạt trạng thái `ISSUED` (tách bước lập phiếu và duyệt phiếu 4 mắt); hoàn tất đơn POS trừ tồn đúng `store_id` trong **ACID Transaction**.

---

## 5. Cấu trúc kho lưu trữ & trạng thái dự án hiện tại

Hiện tại kho lưu trữ chứa các tài liệu phân tích thiết kế Giai đoạn 1; mã nguồn ứng dụng (`Giai đoạn 2`) chưa được khởi tạo.

> [!NOTE]
> **Lưu ý đồng bộ tài liệu:** Bản `README.md` này đã cập nhật đầy đủ các điều chỉnh mới nhất (bỏ Công nợ, bỏ Kế toán kho/Kế toán công nợ, bỏ Báo cáo thống kê & Xuất Excel/PDF; phần cứng thực tế là PC/Laptop & Điện thoại; làm rõ/tinh gọn kịch bản ngoại lệ POS; bỏ phần điểm/Voucher trùng lặp và actor Thu ngân ở EPIC-04; điều chỉnh phạm vi gọi hàng – lập phiếu xuất – kiểm soát tồn ở EPIC-02). Các tệp `.docx` trong `docs/v1-final/` và `docs/9-12/` cần được rà soát đồng bộ theo các đầu mục trên (đặc biệt tránh trùng lặp `LoyaltyCustomer` giữa EPIC-03 và EPIC-04).

```text
e-market/
├── README.md                                  # Tài liệu tổng quan hệ thống theo phân hệ (đã cập nhật theo góp ý)
├── FORM_01_PROBLEM_DEFINITION.md              # Bản nháp Form No.1/PD (Markdown)
├── PROJECT_PLAN.md                            # Kế hoạch tổng thể 2 giai đoạn & phân bổ 4 phân hệ
├── JIRA_TASKS.md                              # Danh sách User Stories / Tasks theo Epic (EM-001 → EM-406)
└── docs/
    ├── ur_project_9_eMarket.pdf               # Đề bài User Requirement gốc (eMarket)
    ├── 1.1 Tai lieu huong dan lam do an CNPM _UML_hanhnh_2026_K69.doc
    ├── chuan-bi-thong-do-an-buoi-1.md         # Tổng hợp rà soát 4 Epic cho buổi thông 1
    ├── 9-12/                                  # Hồ sơ Form 4 (CD) & Form 5 (TD) cập nhật ngày 9/12
    │   ├── Form-No.4-CD-Epic1.docx
    │   ├── Form-No.4-CD-Epic3.docx
    │   ├── Form-No.5-TD-Epic3.docx
    │   ├── Form_No.4_CD-Epic4-v2.docx
    │   └── Form_No.5_TD-Epic4.docx
    ├── v1-final/                              # Bộ tài liệu biểu mẫu Form 1, 2, 3, 7 trước điều chỉnh
    │   ├── Form-No.1-PD-eMarket.docx
    │   ├── Form-No.2-CRS-Epic1.docx
    │   ├── Form-No.2-CRS-Epic2.docx
    │   ├── Form-No.2-CRS-Epic3.docx
    │   ├── Form-No.2-CRS-Epic4.docx
    │   ├── Form-No.3-RA-Epic1.docx
    │   ├── Form-No.3-RA-Epic2.docx
    │   ├── Form-No.3-RA-Epic3.docx
    │   ├── Form_No.3_RA-Epic4.docx
    │   ├── Form-No.7-TS-eMarket.docx
    │   └── Mẫu_Xác_Nhận#2.pdf
    ├── 13-11-2026/                            # Các bản nháp & sơ đồ làm việc theo từng Epic (1–4)
    ├── 14-11-2026/                            # Bản nháp RA Kiosk & Khách hàng
    └── extracted_epic1_media/                 # Ảnh hóa đơn & minh họa trích xuất từ Epic 1
```

---

## 6. Quy ước phát triển & quy trình làm việc

Trích từ **Phần III – `Form No.7/TS/Ver 1.0`**:

- **Cơ sở dữ liệu:** Tên bảng số nhiều `snake_case` (`stores`, `products`, `orders`, `inventory_balances`, `customers`), khóa chính `id`, khóa ngoại `<bang_so_it>_id` (`store_id`, `customer_id`), chuẩn timestamp `created_at`, `updated_at`.
- **API & Mã nguồn:** Endpoint RESTful dạng `/api/v1/<phan-he>/<tai-nguyen>` (ví dụ `/api/v1/pos/orders`, `/api/v1/inventory/receipts`, `/api/v1/kiosk/products`); Class dùng `PascalCase`, biến/hàm dùng `camelCase`, trạng thái dùng `UPPER_SNAKE_CASE` (`PENDING_APPROVAL`, `RECEIVED`, `ISSUED`, `COMPLETED`, `STANDARD`, `ELITE`, `VIP`).
- **UI/UX:** Bảng màu chủ đạo `#1F4E79`, font `Inter` / `Roboto` (tối thiểu `14px` cho Back-office, `16–20px` cho màn hình cảm ứng POS/Kiosk trên Web); màn hình danh mục Back-office dùng chung `Base CRUD Layout` (mặc định 20 dòng/trang); hiển thị thông điệp chuẩn hóa (`MS01`, `MS02`...).
- **Git Workflow:** Nhánh `main` (ổn định/demo), `develop` (tích hợp), nhánh tính năng `feature/epic<X>-<ten-chuc-nang>`; commit theo chuẩn Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`); bắt buộc Pull Request & review trước khi merge vào `develop`.
