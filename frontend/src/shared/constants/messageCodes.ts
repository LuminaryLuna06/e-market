export const MESSAGE_CODES = {
  MS01: 'Thao tác thành công.',
  MS02: 'Dữ liệu đầu vào không hợp lệ. Vui lòng kiểm tra lại các trường bắt buộc.',
  MS03: 'Không tìm thấy bản ghi yêu cầu.',
  MS04: 'Mã định danh đã tồn tại trong hệ thống.',
  MS05: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
  MS06: 'Bạn không có quyền thực hiện thao tác này.',
  MS07: 'Dữ liệu đã được người dùng khác cập nhật (xung đột phiên bản). Vui lòng tải lại.',
  MS08: 'Không thể xóa bản ghi đang được sử dụng trong giao dịch. Vui lòng chuyển sang Ngừng hoạt động.',
  MS09: 'Người lập phiếu không được phép tự duyệt (vi phạm nguyên tắc 4 mắt).',
  MS10: 'Mã PIN hoặc mật khẩu Quản lý ca không chính xác.',
  MS11: 'Không thể chỉnh sửa hoặc hủy chứng từ đã hoàn tất.',
  MS12: 'Không đủ tồn kho khả dụng để thực hiện thao tác.',
  MS13: 'Chế độ ngoại tuyến đang bật. Đơn hàng đã được lưu tạm và sẽ tự động đồng bộ khi có mạng.',
  MS14: 'Hệ thống đang tạm khóa để bảo trì hoặc khôi phục dữ liệu.',
  MS15: 'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại sau.',
} as const;

export type MessageCode = keyof typeof MESSAGE_CODES;

export function formatMessage(code: MessageCode, detail?: string): string {
  const base = MESSAGE_CODES[code];
  return detail ? `[${code}] ${detail}` : `[${code}] ${base}`;
}
