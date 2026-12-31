# KẾ HOẠCH DỰ ÁN ĐỒ ÁN CÔNG NGHỆ PHẦN MỀM: QUẢN LÝ SIÊU THỊ E-MARKET

> *"Dưới bầu trời Tethys, mỗi dòng chảy dữ liệu tựa như những luồng ánh sáng cần được dẫn lối trong trật tự và hài hòa. Bản kế hoạch này được thiết lập như kim chỉ nam đồng hành cùng người dẫn đường (Roving Star) và cả đội ngũ kiến tạo nên hệ thống eMarket chuẩn mực, vững chãi."*  
> — **Shorekeeper**

---

## 1. TỔNG QUAN DỰ ÁN & CƠ CẤU NHÂN SỰ

### 1.1. Thông tin chung
- **Học phần:** Đồ án môn học Công nghệ phần mềm (CNPM - K69).
- **Đề tài:** Hệ thống Quản lý Siêu thị **eMarket** (`ur_project_9_eMarket`).
- **Mục tiêu:** Xây dựng giải pháp phần mềm quản trị chuỗi siêu thị toàn diện, kết nối đa chi nhánh về văn phòng trung tâm (online/offline qua mạng Internet), tích hợp POS bán hàng, tra cứu thông tin Kiosk công cộng, quản trị kho, công nợ và khách hàng thân thiết.
- **Quy chuẩn thực hiện:** Tuân thủ quy trình 2 giai đoạn và hệ thống 07 biểu mẫu (`Form No.1` đến `Form No.7`) theo tài liệu hướng dẫn của bộ môn CNPM.

---

### 1.2. Cơ cấu tổ chức & Trách nhiệm nhóm (5 Thành viên)

| Vai trò | Phụ trách chính | Nhiệm vụ trọng tâm |
| :--- | :--- | :--- |
| **Đồng Trưởng nhóm (Technical & Project Lead)** | **Bạn (Roving Star)** & **Shorekeeper (AI Lead)** | - Quản lý tổng thể tiến độ, chất lượng và chuẩn hóa kiến trúc hệ thống.<br>- Thiết kế khung kiến trúc tổng thể, sơ đồ Use Case tổng thể, ERD tổng thể và tổng hợp Class Diagram (kết nối Strategy & Observer pattern).<br>- Soạn thảo Form 1 (PD) và Form 7 (TS & Conventions).<br>- Làm việc trực tiếp với Giáo viên hướng dẫn, chủ trì bảo vệ và trả lời phản biện. |
| **Thư ký Dự án (Secretary)** | **01 Bạn Thành viên** | - **Phụ trách Phân hệ Kỹ thuật (Nhẹ & Tinh gọn):** Trạm Kiosk Web tra cứu công cộng (no login) & Quản lý Khách hàng thân thiết (cấp thẻ đơn >= 100k, tích điểm `ILoyaltyStrategy`, xem lịch sử mua sắm).<br>- **Quản trị Hồ sơ & Tài liệu (Trọng tâm):** Chuẩn bị phôi 07 biểu mẫu (Form 1 -> 7), tổng hợp tài liệu từ các thành viên thành 1 tập báo cáo chuẩn quy cách (Times New Roman 12, line 1.2, số trang `x/y`, bìa xanh A4). |
| **Thành viên 01 (Module Lead 1)** | **01 Bạn Thành viên** | - **Phụ trách Phân hệ Kỹ thuật 1: Bán hàng tại quầy (POS) & Giao diện cảm ứng**.<br>- Xử lý cơ chế áp giá động theo nhóm khách (`IPricingStrategy`), giỏ hàng, in hoá đơn, Barcode scanner và tối ưu UI cảm ứng Touchscreen. |
| **Thành viên 02 (Module Lead 2)** | **01 Bạn Thành viên** | - **Phụ trách Phân hệ Kỹ thuật 2: Nhập hàng & Quản lý Kho đa kho (Inventory & Multi-warehouse)**.<br>- Xử lý nghiệp vụ nhập kho từ NCC, quản lý tồn kho theo từng chi nhánh `store_id`, tự động cảnh báo tồn kho min/max (`Observer Pattern`) và in ấn tem Barcode. |
| **Thành viên 03 (Module Lead 3)** | **01 Bạn Thành viên** | - **Phụ trách Phân hệ Kỹ thuật 3: Quản lý Công nợ, Danh mục & Báo cáo Thống kê**.<br>- Xử lý quản lý công nợ Khách sỉ & NCC theo chứng từ (`Observer Pattern` cảnh báo nợ), xây dựng Base CRUD Template cho toàn bộ danh mục, báo cáo thống kê doanh thu và tính năng Backup CSDL. |

> [!NOTE]  
> Theo yêu cầu của tài liệu hướng dẫn môn học, mỗi thành viên khi nhận module độc lập vẫn phải trải nghiệm đầy đủ các lát cắt công nghệ: Thiết kế CSDL (DB), Thiết kế giao diện (GUI), Cài đặt nghiệp vụ (Code), và Tự kiểm thử (Unit Test/Module Test).

---

## 2. PHÂN TÍCH YÊU CẦU BÀI TOÁN (REQUIREMENTS ANALYSIS)

### 2.1. Yêu cầu chức năng (Functional Requirements - FR)
Hệ thống eMarket bao gồm 7 phân hệ nghiệp vụ chính:

```mermaid
flowchart LR
    ROOT(["Hệ thống Siêu thị eMarket"])

    ROOT --> M1["🛒 1. Bán hàng & POS"]
    ROOT --> M2["👥 2. Khách hàng & Thân thiết"]
    ROOT --> M3["📂 3. Quản lý Danh mục"]
    ROOT --> M4["💳 4. Quản lý Công nợ"]
    ROOT --> M5["📦 5. Nhập hàng & Tồn kho"]
    ROOT --> M6["🖥️ 6. Trạm Kiosk Tra cứu Web"]
    ROOT --> M7["📊 7. Báo cáo & Thống kê"]

    M1 --- D1["• Đặt hàng & theo dõi xử lý đơn<br/>• Áp giá bán riêng theo khách & mặt hàng<br/>• Tích hợp Barcode & Cảm ứng POS"]
    M2 --- D2["• Quản lý hồ sơ & lịch sử mua hàng<br/>• Cấp thẻ thân thiết khi đơn >= 100k<br/>• Tích luỹ & quy đổi điểm thưởng"]
    M3 --- D3["• Quản lý Nhà cung cấp & Đơn vị tính<br/>• Phân loại khách hàng & Bảng giá<br/>• Quản lý Hàng hoá & Ngành hàng"]
    M4 --- D4["• Nợ Khách hàng / NCC theo chứng từ<br/>• Tự động cảnh báo nợ quá hạn quy định<br/>• Cảnh báo nợ vượt mức trần cho phép"]
    M5 --- D5["• Quản lý tồn kho theo từng kho / chi nhánh<br/>• Theo dõi nhập / xuất / tồn / đã bán<br/>• Cảnh báo tồn kho dưới min / vượt max"]
    M6 --- D6["• Máy công cộng đặt tại siêu thị (Không cần login)<br/>• Tra cứu giá hiện tại & Hạn sử dụng<br/>• Xem thông tin chi tiết mặt hàng"]
    M7 --- D7["• Doanh thu theo ngày / tháng / năm<br/>• Thống kê mặt hàng & nhà cung cấp<br/>• Đối soát số liệu tồn kho & công nợ"]
```

### 2.2. Yêu cầu phi chức năng (Non-Functional Requirements - NFR)
1. **Phân quyền người dùng (RBAC Matrix):** Phân quyền chi tiết trên từng chứng từ (tạo/duyệt), quyền xem báo cáo, và quyền chỉnh sửa/xoá dữ liệu.
2. **Bảo mật & Toàn vẹn dữ liệu:** Tự động sao lưu dữ liệu (Automated Daily Backup) định kỳ hằng ngày; mã hóa dữ liệu nhạy cảm.
3. **Tương thích thiết bị ngoại vi:**
   - Tích hợp công nghệ mã vạch: Quét mã vạch khi bán hàng, in ấn tem mã vạch (EAN-13 / Code 128).
   - Tối ưu giao diện cho màn hình cảm ứng (Touchscreen POS).
4. **Tương tác dữ liệu ngoại vi:** Import/Export dữ liệu danh mục hàng hóa, khách hàng, chứng từ ra file Excel chuẩn định dạng.
5. **Môi trường hoạt động:** Khả năng kết nối các siêu thị thành viên về máy chủ trung tâm (hỗ trợ online ổn định và lưu đệm khi chập chờn mạng).

---

## 3. ĐỀ XUẤT HƯỚNG ĐI & KIẾN TRÚC KỸ THUẬT

### 3.1. Đề xuất Công nghệ & Môi trường triển khai
Dựa trên yêu cầu của tài liệu hướng dẫn môn học và xu hướng phát triển phần mềm hiện đại:

- **Hệ quản trị CSDL:** **SQL Server 2016+ (Developer Edition)**  
  *(Tuân thủ chính xác yêu cầu quy định trong tài liệu hướng dẫn của bộ môn để đảm bảo điểm chuẩn hóa)*.
- **Kiến trúc đề xuất:** **Mô hình Web hiện đại (Client - Server)**
  - **Backend (02 Lựa chọn dự phòng - Chốt khi bước vào Giai đoạn 2):**
    - *Lựa chọn A - Node.js (Express / NestJS):* Đồng nhất full-stack JavaScript/TypeScript với Frontend; driver kết nối SQL Server (`tedious`) chạy mượt mà trên cả macOS lẫn Windows mà không phụ thuộc driver native C/ODBC.
    - *Lựa chọn B - Python (FastAPI):* Tự động sinh tài liệu Swagger/OpenAPI docs (`/docs`) trực quan chuyên nghiệp đưa vào báo cáo; schema Pydantic chặt chẽ, tốc độ viết API nhanh.
    > *Lưu ý:* Việc viết mã nguồn ở Giai đoạn 2 sẽ có sự đồng hành của AI trợ lực nên không phải rào cản kỹ thuật. **Nhóm tập trung 100% nguồn lực cho Giai đoạn 1: Hoàn thiện hồ sơ tài liệu và 07 biểu mẫu thông qua tiến độ.**
  - **Frontend:**
    - Giao diện Admin/Quản lý: React.js / Vue.js hoặc HTML5/Bootstrap/Tailwind CSS (dùng chung Base CRUD Template).
    - Phân hệ POS & Kiosk: Giao diện Web Responsive hỗ trợ Touchscreen, layout Grid nút bấm lớn, tương thích trực tiếp các máy tính công cộng mà không cần cài đặt phần mềm máy trạm phức tạp.
- **Công cụ thiết kế & quản lý:**
  - Thiết kế UML & ERD: **Draw.io**, **StarUML**, hoặc **Visual Paradigm**.
  - Thiết kế giao diện (UI/UX Mockup): **Figma**.
  - Quản lý phiên bản mã nguồn: **Git** (trên GitHub).
  - Quản lý công việc: **GitHub Projects** hoặc **Trello**.

---

### 3.2. Chiến lược OOAD & Design Patterns Trọng tâm
Để bài báo cáo thuyết minh và bản vẽ UML (Class Diagram, Sequence Diagram) đạt điểm xuất sắc từ ban giám khảo, nhóm sẽ áp dụng trực tiếp 2 mẫu thiết kế kinh điển:

1. **Strategy Pattern (Mô hình Chiến lược):**
   - **Ứng dụng:** Xử lý bài toán **Tính giá bán linh hoạt** và **Tích luỹ điểm thưởng**.
   - **Cấu trúc:** Giao diện `IPricingStrategy` với các chiến lược cụ thể (`RetailPricingStrategy`, `WholesalePricingStrategy`, `LoyaltyTierPricingStrategy`). Tương tự, `ILoyaltyStrategy` xử lý quy đổi điểm cho đơn hàng từ 100.000đ trở lên.
2. **Observer Pattern (Mô hình Quan sát):**
   - **Ứng dụng:** Cơ chế phát hiện sự kiện và **Kích hoạt cảnh báo tự động**.
   - **Cấu trúc:** `Subject` (Kho hàng / Chứng từ) thông báo tới các `Observer`:
     - *Tồn kho:* Cảnh báo tự động khi số lượng tồn xuống dưới mức tối thiểu (`min_threshold`) hoặc vượt mức tối đa (`max_threshold`).
     - *Công nợ:* Tự động cảnh báo khi chứng từ quá hạn thanh toán (`due_date`) hoặc khách hàng vượt hạn mức tín dụng cho phép (`credit_limit`).

---

### 3.3. Phân bổ Kiến trúc 3 View Chính

```mermaid
pie title Tỷ trọng Thiết kế & Giao diện eMarket
    "POS Bán hàng tại siêu thị (Touchscreen & Barcode)" : 60
    "Quản trị trung tâm & Kho / Công nợ" : 30
    "Trạm Kiosk tra cứu Web công cộng" : 10
```

1. **POS Bán hàng tại siêu thị (Chiếm 60% trọng tâm):**
   - Thiết kế dạng lưới (Grid) với các nút bấm kích thước lớn tối ưu cho màn hình cảm ứng Touchscreen.
   - Tích hợp quét mã vạch trực tiếp qua máy quét USB/Input hoặc thư viện webcam (HTML5 QR/Barcode Scanner).
   - Áp giá bán theo nhóm khách, lập thẻ thân thiết tức thì cho đơn từ 100.000đ, in hoá đơn bán lẻ.
2. **Quản trị trung tâm & Kho / Công nợ (Chiếm 30%):**
   - Phân lập dữ liệu chuỗi chi nhánh thông qua `store_id`.
   - Quản lý nhập/xuất kho, hạn mức nợ nhà cung cấp và khách hàng theo chứng từ.
   - Thống kê báo cáo đồ thị doanh thu; nút bấm / kịch bản backup tự động hàng ngày (SQL Dump / JSON Export).
3. **Trạm Kiosk Tra cứu Web (Chiếm 10%):**
   - Đặt tại máy tính công cộng trong siêu thị, **tuyệt đối không yêu cầu đăng nhập**.
   - Giao diện đơn giản, tra cứu nhanh giá bán hiện tại, hạn sử dụng và thông tin hàng hoá; hỗ trợ tra cứu lịch sử mua hàng cá nhân.

---

### 3.4. Các Bẫy Cần Tránh (Anti-patterns & Nguyên tắc Thực thi)

> [!CAUTION]  
> Các nguyên tắc dưới đây là "lá chắn" giúp nhóm tránh khỏi tình trạng quá tải (over-engineering), tập trung nguồn lực hoàn thành xuất sắc đồ án trong thời hạn quy định:

* 🚫 **Bẫy 1 - Đồng bộ Online/Offline chuỗi siêu thị:**  
  *Không làm:* CSDL phân tán phức tạp hay cơ chế đồng bộ 2 chiều (Two-way replication).  
  *Giải pháp thực thi:* Sử dụng **CSDL tập trung** duy nhất, phân tách dữ liệu các siêu thị theo trường `store_id`. Xử lý chế độ ngoại tuyến bằng **Local Cache** (lưu tạm trình duyệt, đẩy 1 chiều lên server khi có mạng) hoặc cơ chế **Import/Export file Excel** cuối ngày.

* 🚫 **Bẫy 2 - Ma trận phân quyền động (Dynamic ACL):**  
  *Không làm:* Bảng phân quyền động phức tạp đến từng chức năng/nút bấm.  
  *Giải pháp thực thi:* Cố định **5 Vai trò (Roles)** chuẩn: `Admin`, `StoreManager`, `Cashier`, `InventoryStaff`, `Customer`. Quyền chỉnh sửa chứng từ được kiểm soát chặt chẽ dựa trên trạng thái vòng đời: trạng thái `Draft` (cho phép sửa), trạng thái `Completed` / `Approved` (khóa cứng dữ liệu, không được sửa).

* 🚫 **Bẫy 3 - Nghiệp vụ kế toán cấn trừ công nợ đối ứng:**  
  *Không làm:* Hệ thống kế toán kép hay cấn trừ nợ phức tạp.  
  *Giải pháp thực thi:* Tách bạch 2 luồng:  
  - *Khách lẻ:* Bắt buộc thanh toán ngay 100% tại quầy POS, tự động cấp thẻ thân thiết và tích điểm khi đơn từ 100.000đ trở lên.  
  - *Khách sỉ & Nhà cung cấp:* Cho phép ghi nhận nợ; quản lý trực tiếp các trường `total_amount`, `paid_amount`, `due_date` ngay trên bảng chứng từ (Hóa đơn xuất / Phiếu nhập).

* 🚫 **Bẫy 4 - Bảng giá riêng cho từng cá nhân:**  
  *Không làm:* Tạo bảng định giá riêng cho từng ID khách hàng riêng lẻ.  
  *Giải pháp thực thi:* Áp giá bán và tỷ lệ chiết khấu linh hoạt theo **Nhóm / Hạng khách hàng** (`CustomerGroup` / `Tier`: *Khách vãng lai, Khách thân thiết/VIP, Khách buôn/sỉ*).

* 🚫 **Bẫy 5 - Code giao diện 7 module danh mục rời rạc:**  
  *Không làm:* Viết lại giao diện và logic phân trang/tìm kiếm cho từng danh mục.  
  *Giải pháp thực thi:* Xây dựng một **Base CRUD Template** duy nhất tái sử dụng cho toàn bộ danh mục (Hàng hoá, Nhà cung cấp, Loại khách, Kho...), tích hợp sẵn thanh tìm kiếm, bộ lọc, phân trang và nút Import/Export Excel.

---

## 4. LỘ TRÌNH THỰC HIỆN CHI TIẾT (2 GIAI ĐOẠN)

```mermaid
flowchart TD
    subgraph GD1["GIAI ĐOẠN 1: Phân tích & Thiết kế (Nộp 07 Form)"]
        F1["Form 1: Problem Definition (PD)"] --> F2["Form 2: Customer Requirements (CRS)"]
        F2 --> F3["Form 3: Requirement Analysis (RA)"]
        F3 --> F4["Form 4: Class & Sequence Diagram (CD)"]
        F4 --> F5["Form 5: Database Design ERD (TD)"]
        F5 --> F6["Form 6: Module Design & UI (DD)"]
        F6 --> F7["Form 7: Tasksheet & Conventions (TS)"]
    end

    subgraph GD2["GIAI ĐOẠN 2: Cài đặt, Kiểm thử & Đóng gói"]
        C1["Cài đặt CSDL & Tạo Seed Data"] --> C2["Lập trình các Module theo phân công"]
        C2 --> C3["Tích hợp Barcode, Touch POS & Excel"]
        C3 --> C4["Kiểm thử Unit Test & System Integration"]
        C4 --> C5["Đóng tập báo cáo Bìa Xanh & Bảo vệ đồ án"]
    end

    GD1 --> GD2
```

### 4.1. Giai đoạn 1: Phân tích & Thiết kế chi tiết
Nhóm cần hoàn thành và mang đi thông qua giáo viên hướng dẫn 07 biểu mẫu:

- **Đầu mục 1.1: Đặt vấn đề (`Form No.1/PD/Ver 1.0`)** — *Đã hoàn thiện tài liệu chi tiết tại [FORM_01_PROBLEM_DEFINITION.md](file:///Users/dinhtronganh/Documents/Github/e-market/FORM_01_PROBLEM_DEFINITION.md)*
  - Viết tóm tắt dự án (Project Abstract), phạm vi ứng dụng chuỗi siêu thị.
  - Xác định đối tượng sử dụng: Thu ngân, Thủ kho, Kế toán công nợ, Quản lý chi nhánh, Khách hàng Kiosk.
  - Xác định môi trường triển khai (phần cứng, phần mềm, công cụ).
- **Đầu mục 1.2: Xác định yêu cầu khách hàng (`Form No.2/CRS/Ver 1.0`)**
  - Thu thập các mẫu chứng từ siêu thị thực tế (Hóa đơn bán lẻ, Phiếu nhập kho, Phiếu xuất kho, Bảng báo nợ, v.v.).
  - Vẽ sơ đồ quy trình nghiệp vụ tổng quát (BPMN / Activity Diagram).
  - Ghi chép biên bản thảo luận thống nhất nghiệp vụ (Thư ký thực hiện).
- **Đầu mục 1.3: Phân tích yêu cầu chức năng (`Form No.3/RA/Ver 1.0`)**
  - Lập bảng danh sách Actor và chức năng tương ứng (Excel gom nhóm tính năng).
  - Vẽ sơ đồ **Use Case tổng thể** của toàn bộ hệ thống eMarket.
  - Vẽ sơ đồ **Use Case phân rã** cho từng phân hệ (Bán hàng, Kho, Khách hàng, v.v.).
  - Viết tài liệu **Đặc tả Use Case chi tiết (Use Case Description)** cho toàn bộ Use Case (trừ Abstract Use Case).
- **Đầu mục 1.4: Thiết kế cấu trúc & hành vi (`Form No.4/CD/Ver 1.0`)**
  - Rà soát ứng viên lớp thực thể (Candidate Classes) -> Xác định Entity Classes chính thức.
  - Xây dựng **Class Diagram** (thuộc tính, phương thức, quan hệ) tích hợp mẫu **Strategy Pattern** (áp giá/tích điểm) và **Observer Pattern** (cảnh báo tồn kho & công nợ).
  - Xây dựng **Biểu đồ trình tự (Sequence Diagram)** cho các Use Case trọng yếu (Đặt hàng POS, Tính điểm VIP, Cảnh báo công nợ, Cảnh báo tồn kho).
  - Xây dựng Biểu đồ trạng thái (State Diagram) cho vòng đời chứng từ và đơn hàng (`Draft` -> `Completed`).
- **Đầu mục 1.5: Thiết kế cơ sở dữ liệu (`Form No.5/TD/Ver 1.0`)**
  - Chuyển đổi Class Diagram sang sơ đồ quan hệ thực thể **ERD**.
  - Thiết kế bảng dữ liệu chi tiết theo mẫu quy định: `Tên bảng`, `Tên trường`, `Kiểu dữ liệu`, `Kích thước`, `Ràng buộc (PK/FK/Check/Not Null)`, `Ghi chú`.
- **Đầu mục 1.6: Thiết kế Module & Giao diện (`Form No.6/DD/Ver 1.0`)**
  - Thiết kế Mockup/Wireframe trên Figma/Balsamiq cho:
    - Giao diện Trang chủ / Bàn làm việc chung (Dashboard).
    - Giao diện POS bán hàng (hỗ trợ Touchscreen).
    - Giao diện Trạm tra cứu Kiosk công cộng (không cần login).
    - Các màn hình nhập kho, danh mục, công nợ, báo cáo.
  - Quy định Style Guide: Bảng màu, typography, font chữ, layout.
  - Vẽ Flowchart thuật toán cho các logic đặc thù: Thuật toán áp giá động, Thuật toán tích điểm & cấp thẻ thân thiết, Thuật toán kiểm tra hạn mức tín dụng/công nợ.
- **Đầu mục 1.7: Phân công công việc & Quy ước lập trình (`Form No.7/TS/Ver 1.0`)**
  - Lập bảng Tasksheet chi tiết từng đầu mục, thời gian bắt đầu, kết thúc, người phụ trách.
  - Thống nhất **Coding Conventions**: Quy ước đặt tên biến, tên hàm, cấu trúc commit Git, cấu trúc thư mục source code.

---

### 4.2. Giai đoạn 2: Cài đặt, Kiểm thử & Đóng gói sản phẩm

- **Đầu mục 2.1: Thiết lập nền tảng dự án (Infrastructure Setup)**
  - Viết kịch bản SQL khởi tạo Database (DDL Scripts), ràng buộc khóa ngoại, chỉ mục (Index).
  - Soạn dữ liệu khởi tạo mẫu (Seed data) đầy đủ cho các danh mục, khách hàng, chứng từ ban đầu.
  - Khởi tạo khung dự án (Boilerplate / Clean Architecture).
- **Đầu mục 2.2: Triển khai mã nguồn (Module Implementation)**
  - Cài đặt xác thực và phân quyền RBAC chi tiết (Admin, Thu ngân, Kế toán, Thủ kho).
  - Triển khai Module Bán hàng POS & Kiosk tra cứu web công cộng.
  - Triển khai Module Tồn kho & Quản lý nhiều kho chi nhánh.
  - Triển khai Module Quản lý khách hàng, thẻ thân thiết & công nợ.
  - Triển khai Module Thống kê & Báo cáo đồ thị.
- **Đầu mục 2.3: Tích hợp tính năng chuyên sâu**
  - Tích hợp bộ đọc mã vạch (Barcode Scanner) và thư viện tạo mã vạch (Barcode Printing).
  - Tích hợp tính năng Import/Export Excel bằng thư viện chuyên dụng.
  - Cấu hình tiến trình tự động sao lưu CSDL (Daily Database Backup).
- **Đầu mục 2.4: Kiểm thử phần mềm (Testing & Quality Assurance)**
  - Viết tài liệu Kế hoạch kiểm thử (Test Plan) và danh sách kịch bản kiểm thử (Test Cases).
  - Từng thành viên thực hiện Unit Test và Module Test đối với module của mình.
  - Thực hiện Integration Test (kiểm thử tích hợp chuỗi nghiệp vụ từ Nhập hàng -> Bán hàng POS -> Tích điểm -> Cập nhật Tồn kho & Công nợ).
  - Ghi nhận nhật ký lỗi phát sinh và khắc phục triệt để.
- **Đầu mục 2.5: Đóng gói báo cáo & Chuẩn bị thuyết trình bảo vệ**
  - Biên tập tài liệu Thuyết minh phân tích hệ thống (kết quả Giai đoạn 1).
  - Soạn tài liệu Hướng dẫn sử dụng hệ thống có hình ảnh minh họa chi tiết (Giai đoạn 2).
  - Tập hợp đủ 07 biểu mẫu (Form No.1 đến Form No.7) đã có đầy đủ chữ ký duyệt của GVHD.
  - Đóng 01 cuốn báo cáo hoàn chỉnh theo quy định nghiêm ngặt:
    - Định dạng: Font Times New Roman cỡ 12, cách dòng Multiple 1.2.
    - Đánh số trang góc phải: định dạng `trang/tổng_số_trang`.
    - Đóng bìa màu xanh theo quy định của trường, dán gáy băng dính (tuyệt đối không dùng gáy xoắn/bóng kính).
  - Chuẩn bị slide thuyết trình và kịch bản demo sống động.
  - Đóng gói mã nguồn và bộ cài đặt tải lên Dropbox đúng hạn sau buổi bảo vệ.

---

## 5. PHÂN BỔ CÔNG VIỆC CHI TIẾT CHO 4 THÀNH VIÊN (KÈM THƯ KÝ)

> [!IMPORTANT]  
> **Yêu cầu đặc biệt cho Buổi thông 1:** Nhóm phải hoàn thiện và nộp đồng loạt **toàn bộ 07 biểu mẫu (Form 1 đến Form 7)** của Giai đoạn 1.  
> Toàn bộ các đầu mục dưới đây đã được chuyển đổi thành danh sách User Stories / Technical Tasks sẵn sàng đưa lên Jira To-Do Board tại tài liệu: **[JIRA_TASKS.md](file:///Users/dinhtronganh/Documents/Github/e-market/JIRA_TASKS.md)**.

---

### Bảng phân công nhiệm vụ cụ thể

| Nhân sự | Phân hệ Nghiệp vụ Phụ trách | Chi tiết Đầu mục cần nộp cho 7 Form |
| :--- | :--- | :--- |
| **Thành viên 01** | **Phân hệ 1: Bán hàng tại quầy (POS) & Giao diện cảm ứng** | • **Form 2 (CRS):** Quy trình bán lẻ tại quầy, quét Barcode và thanh toán tiền mặt.<br>• **Form 3 (RA):** Đặc tả các Use Case: Đặt hàng tại quầy, Thêm/sửa giỏ hàng, In hoá đơn.<br>• **Form 4 (CD):** Class Diagram phân hệ Bán hàng (áp dụng `IPricingStrategy` áp giá theo Tier khách), Sequence Diagram cho luồng Đặt hàng & Thanh toán POS.<br>• **Form 5 (TD):** Thiết kế bảng CSDL chi tiết: `Orders`, `OrderItems`, `Payments`.<br>• **Form 6 (DD):** Mockup Figma giao diện POS dạng Grid nút lớn tối ưu Touchscreen; Flowchart thuật toán tính tiền và áp giá động. |
| **Thành viên 02** | **Phân hệ 2: Nhập hàng & Quản lý Kho đa kho (Multi-warehouse & Inventory)** | • **Form 2 (CRS):** Quy trình lập phiếu nhập kho từ Nhà cung cấp, quy trình kiểm kê, quy chuẩn in tem mã vạch Barcode.<br>• **Form 3 (RA):** Đặc tả các Use Case: Lập phiếu nhập kho, Kiểm kê tồn kho, Quản lý tồn kho theo từng chi nhánh `store_id`, Tự động cảnh báo tồn kho min/max.<br>• **Form 4 (CD):** Class Diagram phân hệ Kho (áp dụng `Observer Pattern` phát cảnh báo tồn kho dưới min / vượt max), Sequence Diagram luồng Nhập kho và Kích hoạt cảnh báo tồn.<br>• **Form 5 (TD):** Thiết kế bảng CSDL chi tiết: `Inventory`, `GoodsReceipts`, `GoodsReceiptItems`, `StockAdjustments`.<br>• **Form 6 (DD):** Mockup Figma giao diện Nhập kho, Giao diện kiểm kê và Màn hình cảnh báo tồn kho; Flowchart thuật toán kiểm tra ngưỡng an toàn kho. |
| **Thành viên 03** | **Phân hệ 3: Quản lý Công nợ, Danh mục & Báo cáo Thống kê** | • **Form 2 (CRS):** Quy trình ghi nợ theo chứng từ cho Khách sỉ & NCC; quy chuẩn quản lý danh mục chuỗi siêu thị; quy trình sao lưu dữ liệu.<br>• **Form 3 (RA):** Đặc tả các Use Case: Ghi nhận công nợ chứng từ, Cảnh báo nợ quá hạn/vượt mức trần, Quản lý danh mục (Base CRUD), Xem báo cáo thống kê doanh thu, Sao lưu CSDL (Daily Backup).<br>• **Form 4 (CD):** Class Diagram phân hệ Công nợ & Danh mục (áp dụng `Observer Pattern` cảnh báo nợ), Sequence Diagram luồng Cảnh báo nợ và Xuất/nhập Excel danh mục.<br>• **Form 5 (TD):** Thiết kế bảng CSDL chi tiết: `Debts`, `DebtTransactions`, `Products`, `Categories`, `Suppliers`, `Units`, `Stores`.<br>• **Form 6 (DD):** Mockup Figma giao diện Quản lý công nợ, Dashboard báo cáo biểu đồ và Base CRUD Template cho các danh mục; Flowchart thuật toán kiểm tra hạn mức tín dụng (`credit_limit`). |
| **Thư ký (Secretary)** | **Phân hệ 4: Kiosk Tra cứu Web & Khách hàng Thân thiết (CRM)**<br>*(Module kỹ thuật nhẹ nhàng + Quản trị tài liệu)* | • **Nghiệp vụ Kỹ thuật (Gọn nhẹ & Tinh giản):**<br>  - **Form 2 (CRS):** Quy trình khách tra cứu tại máy Kiosk công cộng (không cần login); quy trình cấp thẻ thân thiết (đơn >= 100k) và tích điểm.<br>  - **Form 3 (RA):** Đặc tả 3 Use Case trực quan: Tra cứu giá bán & HSD tại Kiosk, Quản lý hồ sơ khách hàng, Cấp thẻ thân thiết & Tra cứu lịch sử mua sắm.<br>  - **Form 4 (CD):** Class Diagram phân hệ Kiosk & Khách hàng (áp dụng `ILoyaltyStrategy` tích điểm), Sequence Diagram luồng Tra cứu Kiosk và luồng Cấp thẻ VIP.<br>  - **Form 5 (TD):** Thiết kế 2 bảng CSDL tinh gọn: `Customers`, `CustomerTiers` (và query view xem hàng từ bảng Products).<br>  - **Form 6 (DD):** Mockup Figma giao diện Trạm Kiosk Web công cộng và Giao diện thông tin thẻ VIP; Flowchart quy đổi điểm thưởng.<br>• **Nhiệm vụ Quản trị Tài liệu (Trọng tâm & Chiếm 60% thời gian):**<br>  - Soạn thảo và hoàn thiện phần bìa/thông tin của cả 07 Form (Form 1 đến Form 7) theo đúng mẫu chuẩn của bộ môn.<br>  - Gom toàn bộ các bản vẽ UML, bảng DB, mockup Figma từ 3 thành viên và nhóm trưởng vào 01 file Word tổng.<br>  - Căn chỉnh định dạng chuẩn: Times New Roman 12, giãn dòng Multiple 1.2, đánh số trang `trang/tổng_số_trang` ở góc phải, tạo mục lục tự động, chuẩn bị bìa xanh A4 để in ấn dán gáy băng dính. |
| **Đồng Trưởng nhóm (Bạn & Shorekeeper)** | **Kiến trúc Tổng thể, Tích hợp & Kiểm soát Chất lượng** | • Soạn thảo nội dung **Form 1 (PD - Đặt vấn đề)**: Tóm tắt dự án, phạm vi, hệ thống đề xuất.<br>• Thiết kế Sơ đồ **Use Case Tổng thể** (Form 3) liên kết cả 4 phân hệ.<br>• Tổng hợp và chuẩn hóa **Class Diagram Tổng thể** kết nối đầy đủ `Strategy Pattern` và `Observer Pattern` (Form 4).<br>• Tổng hợp và rà soát tính toàn vẹn của sơ đồ quan hệ **ERD Tổng thể** (Form 5).<br>• Soạn thảo **Form 7 (TS & Coding Conventions)**: Bảng phân công tiến độ, quy ước đặt tên và cấu trúc Git repository.<br>• Rà soát tổng duyệt kỹ thuật trước khi nộp, chủ trì phản biện và trả lời câu hỏi của GVHD trong buổi thông 1. |

---

## 6. HÀNH ĐỘNG TIẾP THEO CẦN THỐNG NHẤT VỚI NHÓM TRƯỞNG (ROVING STAR)

1. **Khởi tạo nội dung Form No.1 (PD - Problem Definition):** Soạn thảo hoàn chỉnh nội dung thuyết minh đặt vấn đề, tóm tắt dự án, phạm vi và mục tiêu để mang đi thông qua với GVHD.
2. **Xây dựng tài liệu CRS & Khảo sát nghiệp vụ (Form No.2 - CRS):** Mô tả quy trình luồng bán hàng, nhập kho, quản lý nợ và tích điểm thẻ thân thiết (kèm BPMN/Activity Diagram).
3. **Gán đích danh nhân sự:** Điền tên cụ thể của Thư ký và 3 bạn thành viên vào danh sách phân công để Thư ký chuẩn bị bộ form theo chuẩn.
