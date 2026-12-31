export const MESSAGE_CODES = {
  MS01: 'Thao tác thành công.',
  MS02: 'Dữ liệu đầu vào không hợp lệ. Vui lòng kiểm tra lại.',
  MS03: 'Không tìm thấy bản ghi yêu cầu.',
  MS04: 'Dữ liệu đã tồn tại trong hệ thống.',
  MS05: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
  MS06: 'Bạn không có quyền thực hiện thao tác này.',
  MS07: 'Tên đăng nhập hoặc mật khẩu không chính xác.',
  MS08: 'Mã PIN Quản lý ca không chính xác hoặc tài khoản không đủ quyền.',
  MS09: 'Xung đột dữ liệu (Optimistic Lock). Bản ghi đã được cập nhật bởi người dùng khác.',
  MS10: 'Không thể xóa bản ghi đang được tham chiếu hoặc đã phát sinh giao dịch.',
  MS11: 'Không thể tự duyệt phiếu do chính mình lập (vi phạm nguyên tắc 4 mắt).',
  MS12: 'Không đủ tồn kho khả dụng để thực hiện giao dịch.',
  MS13: 'Chứng từ đã ở trạng thái bất biến, không thể chỉnh sửa hoặc xóa.',
  MS14: 'Hệ thống đang trong chế độ bảo trì để sao lưu/khôi phục dữ liệu. Vui lòng thử lại sau.',
  MS15: 'Đã xảy ra lỗi hệ thống. Vui lòng liên hệ quản trị viên.',
} as const;

export type MessageCode = keyof typeof MESSAGE_CODES;
