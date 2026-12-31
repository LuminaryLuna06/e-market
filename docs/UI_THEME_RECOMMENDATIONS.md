# Khuyến Nghị Giao Diện & Hệ Thống Theme — eMarket

> **Tài liệu định hướng thiết kế UI/UX (Design Tokens, Typography, Layout & Microcopy)**  
> Phối hợp cùng [CODEBASE_PLAN.md](./CODEBASE_PLAN.md) | Áp dụng cho React 19 + Tailwind CSS + shadcn/ui

---

## 1. Bối cảnh Thiết kế & Ràng buộc từ `Form No.7/TS`

Một hệ thống siêu thị thực tế không thể dùng một kiểu giao diện giống nhau cho mọi tác vụ. eMarket phục vụ **4 bối cảnh sử dụng rất khác biệt** trên PC/Laptop và Smartphone:

| Khu vực (Route) | Người dùng & Môi trường | Nhiệm vụ cốt lõi | Áp lực thiết kế |
| :--- | :--- | :--- | :--- |
| **POS (`/pos`)** | Thu ngân thao tác liên tục 6–8 tiếng dưới ánh đèn trắng siêu thị | Quét/nhập mã nhanh, xem đúng giá `Tier 1/2/3`, áp điểm/Voucher, thanh toán không nhầm | Tối thiểu số lần chạm, nút lớn (`>= 48px`), ít mỏi mắt, trạng thái mạng Offline phải nhìn thấy ngay |
| **Kiosk (`/kiosk`)** | Khách hàng đứng tra cứu nhanh ở khoảng cách 50–70cm, **không đăng nhập** | Xem giá niêm yết, giá thành viên, hạn sử dụng lô gần nhất (FEFO), vị trí kệ | Đọc được từ xa trong 2 giây, không rối chữ, tự động về màn chờ sau 45 giây |
| **Portal (`/portal`)** | Khách hàng thành viên mở bằng điện thoại khi đứng tại quầy hoặc ở nhà | Mở nhanh mã QR thẻ thành viên, xem hạng thẻ & tiến trình chi tiêu Quý, tra cứu hóa đơn | Mobile-first, độ tương phản cao để máy quét/camera tại quầy đọc mã QR dễ dàng |
| **Quản trị (`/admin`)** | Quản lý cửa hàng, Thủ kho, Quản lý kho, Super Admin trên màn hình laptop | Duyệt phiếu 4 mắt, theo dõi tồn/lô FEFO, nhận cảnh báo kho, import Excel, sao lưu CSDL | Mật độ thông tin rõ ràng, bảng 20 dòng/trang (`BaseCrudLayout`), cột số thẳng hàng tuyệt đối |

> [!IMPORTANT]
> **Nguyên tắc bắt buộc: Chỉ sử dụng Light Theme (Không dùng Dark Theme)**  
> Toàn bộ 4 màn hình (`/pos`, `/kiosk`, `/portal`, `/admin`) khóa cứng giao diện **sáng 100%** vì 4 lý do thực tế:
> 1. **Hiển thị rõ dưới ánh đèn siêu thị:** Đèn huỳnh quang/LED trần gây phản chiếu bóng gương mạnh trên nền tối; nền sáng giúp thu ngân và khách hàng đọc chữ sắc nét, đỡ mỏi mắt.
> 2. **Tối ưu quét mã QR thẻ thành viên:** Mã QR trên nền sáng trắng đảm bảo máy quét/camera tại quầy nhận diện tức thì.
> 3. **Đồng nhất không gian sáng:** Mọi vùng lớn (Canvas, Sidebar `/admin`, Topbar `/pos`, Thẻ hội viên `/portal`, Màn chờ `/kiosk`) đều dùng nền sáng (`#FFFFFF` hoặc nền pastel rất nhẹ) — **không dùng sidebar đen hay thẻ tối màu**.
> 4. **Tiết kiệm công sức cho nhóm 5 người:** Chỉ duy trì một bộ token Light Theme duy nhất, loại bỏ hoàn toàn khối `.dark` và nút bật/tắt Dark Mode mặc định của `shadcn/ui`.

**Ràng buộc tuân thủ từ `Form No.7/TS`:**
- Responsive trên cả PC và điện thoại di động.
- Font cơ bản `>= 14px` cho Back-office (`/admin`) và `16px–20px` cho giao diện cảm ứng POS/Kiosk.
- Tiền tệ hiển thị dạng `VNĐ` (`125.000đ`), ngày giờ chuẩn `dd/MM/yyyy HH:mm`, mã thông báo chuẩn `MS01`, `MS02`...

---

## 2. Ba Phương Án Light Theme Đề Xuất

### Phương án 1 — **Fresh Market Light** *(tham chiếu dự phòng)*
*Bản sắc siêu thị thực phẩm sạch tươi sáng: xanh lá siêu thị (Fresh Market Green) trên nền trắng xanh rất nhẹ, điểm nhấn cam hổ phách (Citrus Amber) dành riêng cho tem giá ưu đãi và cảnh báo nhẹ.*

- **Vì sao hợp với eMarket:** Xanh lá tươi sáng gợi cảm giác sạch sẽ, minh bạch và gần gũi của siêu thị bán lẻ hiện đại — tách biệt khỏi các giao diện SaaS xanh tím/xanh dương đại trà, đồng thời giữ độ tương phản WCAG AA (`> 5.5:1`) cho nút bấm và tạo cảm giác thoáng mắt trong ca làm việc POS 8 tiếng.
- **6 token màu lõi:**

| Token | Mã Hex | Vai trò sử dụng |
| :--- | :---: | :--- |
| `--bg-canvas` | `#F7FAF8` | Nền tổng thể (trắng xanh tươi rất nhẹ, dịu mắt hơn `#FFFFFF` toàn màn) |
| `--bg-surface` | `#FFFFFF` | Mặt bảng dữ liệu, sidebar, topbar, hóa đơn POS, thẻ kết quả Kiosk |
| `--border-subtle` | `#DCE7E1` | Đường kẻ cấu trúc `1px` phân tách dòng bảng và vùng làm việc |
| `--text-primary` | `#16261F` | Mực chữ chính (tương phản cao trên nền sáng) |
| `--brand-primary` | `#157347` | Fresh Market Green — nút hành động chính, chữ mục active, viền nhấn thẻ thành viên |
| `--brand-accent` | `#D97706` | Citrus Amber — nhãn giá sỉ/thành viên (`Tier 2/3`), điểm nhấn tem khuyến mãi |

*(Token bổ trợ: `--brand-primary-hover: #115C39`, `--brand-primary-soft: #EBF7F0` cho nền mục sidebar đang chọn, thẻ `ELITE` và vùng highlight nhẹ).*

---

### Phương án 2 — **Bright Retail Blue**
*Kế thừa trực tiếp sắc `#1F4E79` từng xuất hiện trong `README.md` nhưng giữ toàn bộ giao diện sáng trắng (`#FFFFFF` cho sidebar, topbar và bề mặt thẻ); bổ sung cam nhãn giá và xanh lá xác nhận để tăng tính bán lẻ.*

- **Phù hợp khi:** Nhóm muốn đồng bộ 100% mã màu thương hiệu với bản tài liệu `README.md` đã nộp trước đó mà vẫn hoàn toàn sáng thoáng.
- **Token lõi:** Canvas `#F6F9FC`, Surface `#FFFFFF`, Border `#D8E3EE`, Ink `#172636`, Primary `#1F4E79` (chỉ dùng cho nút CTA, tiêu đề nhấn và trạng thái active), Primary Soft `#EDF4FA`, Accent `#EA580C`, Positive `#15803D`.

---

### Phương án 3 — **Clean Market Daylight (Bản Nhật)** `[ĐÃ DUYỆT CHÍNH THỨC]`
*Đơn sắc tối giản kiểu Nhật (lấy cảm hứng từ Muji / ÆON Style): nền xám trắng sạch, đường kẻ `1px` liền mạch, bo góc gọn `4–6px`, nhiều khoảng thở (*Ma*), mực chữ `#1F2933` rõ nét và chỉ nhấn xanh ngọc `#059669` tại hành động chính & chỉ báo active.*

- **Bản xem trước đã duyệt:** [japanese-daylight-pos.png](./theme-preview/japanese-daylight-pos.png) · [japanese-daylight-suite.png](./theme-preview/japanese-daylight-suite.png).
- **Token lõi:** Canvas `#F8F9FA`, Surface `#FFFFFF`, Border `#E2E6EA`, Ink `#1F2933`, Primary `#059669`, Primary Hover `#047857`, Primary Soft `#ECFDF5`, Accent `#B45309`.

---

### Bảng so sánh nhanh 3 phương án Light Theme

| Tiêu chí | PA1: Fresh Market Light | PA2: Bright Retail Blue | PA3: Clean Market Daylight (Bản Nhật) `[ĐÃ DUYỆT]` |
| :--- | :---: | :---: | :---: |
| **Chất bán lẻ siêu thị** | Rất cao (tươi sáng, sạch sẽ, thân thiện) | Trung bình–Khá (nghiêng quản trị) | Cao (nhấn mạnh sản phẩm) |
| **Độ dịu mắt ca 8 tiếng (POS)** | Rất tốt (nền sáng mát, nút xanh dịu) | Tốt (sáng thoáng, tương phản rõ) | Rất tốt (tối giản ban ngày) |
| **Độ nổi bật tem giá Kiosk từ xa** | Xuất sắc (Fresh Green + Amber) | Tốt (Blue + Orange) | Khá–Tốt |
| **Khớp màu `README.md` cũ** | Đổi sang xanh lá mới (dễ cập nhật) | Khớp nguyên bản `#1F4E79` | Đổi mới |
| **Độ khác biệt khi bảo vệ đồ án** | Cao, không bị lẫn template SaaS | Trung bình | Khá–Cao |

---

### Hệ màu ngữ nghĩa dùng chung (Cảnh báo kho, Chứng từ & Hạng thẻ)

Áp dụng thống nhất trên cả 3 phương án để người dùng đọc trạng thái trong tích tắc (kèm nhãn chữ tiếng Việt — **không bao giờ chỉ dựa vào màu sắc**):

| Nhóm | Trạng thái | Màu chữ / Viền | Nền badge nhẹ |
| :--- | :--- | :---: | :---: |
| **Tồn kho & HSD** | `OUT_OF_STOCK` (Hết hàng) | `#B91C1C` | `#FEF2F2` |
| | `LOW_STOCK` (Tồn thấp) | `#B45309` | `#FFFBEB` |
| | `NEAR_EXPIRY` (Cận date) | `#C2410C` | `#FFF7ED` |
| | `OVERSTOCK` (Vượt Max) | `#1D4ED8` | `#EFF6FF` |
| | `OK` (An toàn) | `#15803D` | `#F0FDF4` |
| **Chứng từ 4 mắt** | `DRAFT` (Nháp) | `#475569` | `#F1F5F9` |
| | `PENDING_APPROVAL` / `SUBMITTED` | `#B45309` | `#FFFBEB` |
| | `APPROVED` / `IN_TRANSIT` | `#1D4ED8` | `#EFF6FF` |
| | `COMPLETED` / `ISSUED` / `RECEIVED` | `#15803D` | `#F0FDF4` |
| | `REJECTED` / `CANCELLED` | `#B91C1C` | `#FEF2F2` |
| **Hạng thành viên** | `STANDARD` (Phổ thông) | `#334155` | `#F1F5F9` |
| | `ELITE` (Thân thiết) | `#157347` | `#EBF7F0` |
| | `VIP` (Đặc quyền) | `#92400E` | `#FEF3C7` |

---

## 3. Hệ thống Typography chuẩn Tiếng Việt

Ưu tiên khả năng hiển thị dấu tiếng Việt sắc nét và cột tiền tệ thẳng hàng tuyệt đối:

- **Tiêu đề, Nút bấm & Nhãn giá:** **`Be Vietnam Pro`** (thiết kế riêng cho tiếng Việt — dấu mũ, dấu móc cân đối ở mọi cỡ chữ từ 14px đến 48px).
- **Nội dung bảng Back-office & Form:** **`Inter`** kết hợp `font-variant-numeric: tabular-nums` để các cột số tiền (`1.250.000đ`, `45.000đ`) và tồn kho luôn gióng thẳng hàng dọc.
- **Mã định danh (dùng hạn chế):** **`JetBrains Mono`** *chỉ* cho mã SKU, chuỗi Barcode, số phiếu (`GR-...`, `GI-...`), mã hóa đơn (`ORD-...` / `OFF-...`).

| Cấp độ | Back-office (`/admin`) | POS / Kiosk (`/pos`, `/kiosk`) | Weight / Line-height |
| :--- | :---: | :---: | :---: |
| **Giá niêm yết nổi bật (Kiosk)** | — | `40px – 48px` (`tabular-nums`) | `700 / 1.1` |
| **Tiêu đề trang (H1)** | `22px` | `24px – 28px` | `600 / 1.25` |
| **Tiêu đề vùng (H2)** | `16px` | `18px – 20px` | `600 / 1.35` |
| **Nội dung / Ô bảng / Input** | `14px` | `16px` | `400 / 1.5` |
| **Tổng tiền thanh toán POS** | — | `28px – 32px` (`tabular-nums`) | `700 / 1.15` |
| **Nhãn phụ / Trạng thái** | `12px – 13px` | `14px` | `500 / 1.35` |

---

## 4. Đặc tả Bố cục & Wireframe cho 4 Màn hình Chính

### 4.1. Màn hình Bán hàng POS (`/pos`)

Bố cục **2 cột cố định theo chiều ngang** trên màn hình desktop/tablet (65% bên trái cho tìm/chọn hàng, 35% bên phải cho hóa đơn dính):

```text
+-------------------------------------------------------+---------------------------+
| [Quét/nhập SKU, tên SP...              ] [Camera] [+] | Ca #12  [Online]  [Khóa]  |
| [Tất cả] [Đồ uống] [Sữa] [Bánh kẹo] [Hàng tươi]      | Hội viên: 0912... (ELITE) |
+-------------------------------------------------------+---------------------------+
| +-----------+ +-----------+ +-----------+ +---------+ | Sữa tươi 1L     x2  64.000|
| | Ảnh/Icon  | | Ảnh/Icon  | | Ảnh/Icon  | | ...     | | [Tier 2 Thành viên]       |
| | Tên SP    | | Tên SP    | | Tên SP    | |         | | Táo Fuji (1.2kg)   118.000|
| | 32.000đ   | | 18.000đ   | | 45.000đ   | |         | | [Tier 3 Giá sỉ]           |
| +-----------+ +-----------+ +-----------+ +---------+ |---------------------------|
|                                                       | Voucher / Đổi điểm        |
| (Lưới cuộn độc lập, nút chạm tối thiểu 48x48px)       | Tạm tính:         182.000đ|
|                                                       | Giảm giá:         -10.000đ|
|                                                       | PHẢI THU:         172.000đ|
|                                                       | [Hủy đơn (PIN)] [THANH TOÁN]|
+-------------------------------------------------------+---------------------------+
```

- **Điểm nhấn thiết kế:** Giá mỗi dòng tự hiển thị huy hiệu nhỏ gọn `Tier 2` hoặc `Tier 3` ngay khi thu ngân định danh hội viên hoặc tăng số lượng đạt mức sỉ. Khi rớt mạng, dải trạng thái góc phải đổi sang nền hổ phách **`Offline — Lưu tạm (2 đơn chờ đồng bộ)`**, không bật popup chặn thao tác bán hàng.

### 4.2. Trạm Kiosk Web tra cứu (`/kiosk`)

Thiết kế kiểu **biển chỉ dẫn lối đi siêu thị**, căn giữa, thoáng, đọc nhanh từ xa:

```text
+-------------------------------------------------------------------+
|  eMarket · Chi nhánh Cầu Giấy                     [Đổi chi nhánh] |
|                                                                   |
|        [ Nhập tên, mã SKU hoặc quét mã vạch...    ]  [Quét Camera]|
|                                                                   |
|  +-------------------------------------------------------------+  |
|  | [Ảnh SP]  Sữa tươi tiệt trùng Vinamilk 1L                   |  |
|  |           SKU: SP0012 · Xuất xứ: Việt Nam                   |  |
|  |                                                             |  |
|  |           34.000đ / Hộp          Giá thành viên: 31.500đ    |  |
|  |           -----------------------------------------------   |  |
|  |           HSD lô gần nhất: 18/05/2027   |   Kệ B2 · Tầng 3  |  |
|  +-------------------------------------------------------------+  |
|                                                                   |
|  Tự động quay về màn chờ sau 38s... [================>    ]       |
+-------------------------------------------------------------------+
```

- **Màn chờ `Standby`:** Chỉ hiển thị logo eMarket, lời mời chạm nhẹ (`"Chạm hoặc quét mã để kiểm tra giá & hạn sử dụng"`) và nút `Quét mã bằng camera` cỡ lớn. Tuyệt đối **không hiển thị** giá vốn hay số tồn kho nội bộ.

### 4.3. Cổng Web Khách hàng (`/portal` — Mobile-first)

```text
+-----------------------------------+
|  Xin chào, Nguyễn Minh Anh        |
|  +-----------------------------+  |
|  | eMarket      [ELITE]        |  |  <- Thẻ nền pastel sáng theo hạng
|  |        [  MÃ QR THẺ  ]      |  |     (STANDARD / ELITE / VIP)
|  |  EMK-000128 · 0912 345 678  |  |
|  +-----------------------------+  |
|                                   |
|  Chi tiêu Quý 4: 3.450.000đ       |
|  [==============>       ] 69%     |
|  Còn 1.550.000đ để lên hạng VIP   |
|                                   |
|  Lịch sử mua sắm                  |
|  - 28/12/2026  #ORD-0042  172.000đ|
|  - 21/12/2026  #ORD-0031  420.000đ|
+-----------------------------------+
```

- **Quy chuẩn thẻ thành viên nền trắng tối giản (không dùng thẻ tối màu):**
  - `STANDARD`: nền trắng `#FFFFFF`, viền `1px solid #CBD2D9`, thanh nhấn trên cùng `3px solid #CBD2D9`.
  - `ELITE`: nền trắng `#FFFFFF`, viền `1px solid #CBD2D9`, thanh nhấn trên cùng `3px solid #059669` (Harvest Jade).
  - `VIP`: nền trắng `#FFFFFF`, viền `1px solid #CBD2D9`, thanh nhấn trên cùng `3px solid #D97706` (Ochre/Amber).

### 4.4. Quản trị & Kho (`/admin` — `BaseCrudLayout`)

Dùng **Sidebar trắng `#FFFFFF` ngăn cách bằng viền `1px solid #E2E6EA`** (tuyệt đối không dùng sidebar tối), mục đang chọn có vạch nhấn trái `2px solid #059669` trên nền `#F8F9FA`; bảng tối ưu cho **20 dòng/trang** với đường kẻ cấu trúc `1px` sắc nét, trạng thái dạng chấm tròn + chữ (không lạm dụng pill nền màu) và không đổ bóng thừa:

```text
+------------+--------------------------------------------------------------+
| eMarket    | Phiếu nhập kho                           [+ Lập phiếu nhập]  |
|            +--------------------------------------------------------------+
| > Tổng quan| [Tìm số phiếu, NCC...     ] [Trạng thái v] [Kho v]  (Lọc)    |
| > Danh mục +--------------------------------------------------------------+
| > Kho hàng | Số phiếu  | Kho        | NCC       | Ngày       | Trạng thái |
|   • Tồn kho| GR-0012   | Kho Tổng   | Vinamilk  | 29/12/2026 | Chờ duyệt  |
|   • Nhập   | GR-0011   | CH Cầu Giấy| TH True   | 28/12/2026 | Hoàn tất   |
|   • Xuất   +--------------------------------------------------------------+
|   • Cảnh báo (3)                                          < 1  2  3 >     |
| > Backup   |                                                              |
+------------+--------------------------------------------------------------+
```

- Nút **`Duyệt phiếu`** tự động ẩn hoặc vô hiệu hóa kèm tooltip giải thích nếu người đang xem chính là người lập phiếu (trực quan hóa nguyên tắc **4 mắt**).
- Chuông / mục **Cảnh báo** ở thanh điều hướng hiển thị số lượng cảnh báo `PENDING` cập nhật thời gian thực qua Socket.IO.

---

## 5. Nguyên tắc Thiết kế, Chuyển động & Ngôn từ Tiếng Việt

### 5.1. Tránh cảm giác "giao diện mẫu AI đại trà"
- **Không** lạm dụng nền gradient loang màu hay đổ bóng mờ giống nhau trên tất cả các khung. Dùng nền phẳng `#F8F9FA` + bề mặt trắng `#FFFFFF` + đường viền `1px solid #E2E6EA` để phân cấp rõ ràng.
- **Không** đặt nhãn eyebrow `IN HOA` giãn chữ rộng phía trên mọi tiêu đề.
- **Không** tô màu nhấn cho riêng một từ giữa tiêu đề.
- **Dùng dấu đánh số bước** (`1 → 2 → 3`) chỉ cho quy trình thật sự có thứ tự (như trạng thái 4 mắt `Nháp → Chờ duyệt → Đang nhận → Hoàn tất` hoặc quy trình khôi phục dữ liệu).

### 5.2. Chuyển động có chủ đích
- Chỉ dùng chuyển động **phản hồi thao tác người dùng**: nháy nhẹ khi quét thêm sản phẩm vào giỏ POS, trượt ngăn kéo cảnh báo kho, thanh đếm ngược 45 giây mượt trên Kiosk.
- Không gắn hiệu ứng fade-slide lặp lại trên từng dòng/card khi tải trang.
- Luôn tôn trọng `@media (prefers-reduced-motion: reduce)`.

### 5.3. Quy chuẩn ngôn từ giao diện (Vietnamese Microcopy)
- **Dùng động từ chủ động, nhất quán toàn luồng:** Nút `"Gửi duyệt phiếu"` → toast `"Đã gửi duyệt phiếu"`; nút `"Xác nhận thanh toán"` → màn `"Đã hoàn tất đơn"`; nút `"Ngừng hoạt động"` (thay cho từ kỹ thuật mơ hồ `"Soft delete"`).
- **Thông báo lỗi mang tính chỉ dẫn, gắn mã `MSxx`:**
  - *Tốt:* `[MS12] Không đủ tồn kho khả dụng (còn 3 hộp tại Kho Tổng). Giảm số lượng hoặc chuyển kho bổ sung.`
  - *Tránh:* `Xin lỗi, đã có lỗi xảy ra!`
- **Màn hình rỗng là lời mời hành động:** `"Chưa có phiếu gọi hàng nào. Tạo phiếu gọi hàng mới để gửi yêu cầu về Kho Tổng."`

---

## 6. Token CSS Sẵn sàng Tích hợp (`frontend/src/index.css`)

Dán trực tiếp khối CSS sau ở **Pha 0 (`EPIC-00`)** cho theme chính thức **`Clean Market Daylight (Bản Nhật)` [ĐÃ DUYỆT]**:

```css
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

:root {
  color-scheme: light;

  /* Core Palette — Clean Market Daylight (Bản Nhật · Light Theme Only) */
  --bg-canvas: #F8F9FA;
  --bg-surface: #FFFFFF;
  --bg-muted: #F3F5F6;
  --border-subtle: #E2E6EA;
  --border-strong: #CBD2D9;

  --text-primary: #1F2933;
  --text-secondary: #52606D;
  --text-muted: #7B8794;

  --brand-primary: #059669;
  --brand-primary-hover: #047857;
  --brand-primary-soft: #ECFDF5;
  --brand-accent: #B45309;
  --brand-accent-soft: #FFFDF8;

  /* Semantic Status Colors */
  --status-danger: #B91C1C;
  --status-danger-bg: #FEF2F2;
  --status-warning: #B45309;
  --status-warning-bg: #FFFBEB;
  --status-info: #1D4ED8;
  --status-info-bg: #EFF6FF;
  --status-success: #047857;
  --status-success-bg: #ECFDF5;
  --status-neutral: #52606D;
  --status-neutral-bg: #F3F5F6;

  /* Typography */
  --font-display: 'Be Vietnam Pro', system-ui, sans-serif;
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;

  /* Radius & Elevation (tối giản Nhật Bản: gọn, sắc nét, không đổ bóng thừa) */
  --radius-control: 4px;
  --radius-panel: 6px;
  --radius-badge: 3px;
  --shadow-popover: 0 6px 20px rgba(31, 41, 51, 0.06);
}

body {
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

.tabular-price {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
}
```

> [!NOTE]
> **Lưu ý cấu hình Light Only với Tailwind CSS & `shadcn/ui`:**  
> - Không khai báo `darkMode: 'class'` (và không dùng `@custom-variant dark` trên Tailwind v4).  
> - Xóa hoàn toàn khối `.dark { ... }` sinh ra mặc định khi khởi tạo `shadcn/ui`.  
> - Không hiển thị nút chuyển đổi Sáng/Tối trên thanh điều hướng ở bất kỳ route nào.

### Bảng tham chiếu đổi nhanh (Phương án dự phòng PA1 / PA2)

| CSS Variable | PA1: Fresh Market Light | PA2: Bright Retail Blue |
| :--- | :---: | :---: |
| `--bg-canvas` | `#F7FAF8` | `#F6F9FC` |
| `--border-subtle` | `#DCE7E1` | `#D8E3EE` |
| `--text-primary` | `#16261F` | `#172636` |
| `--brand-primary` | `#157347` | `#1F4E79` |
| `--brand-primary-hover` | `#115C39` | `#163A5B` |
| `--brand-primary-soft` | `#EBF7F0` | `#EDF4FA` |
| `--brand-accent` | `#D97706` | `#EA580C` |
