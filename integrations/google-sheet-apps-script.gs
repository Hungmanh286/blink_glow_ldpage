/**
 * Blink Glow – nhận đơn mới từ landing page và thêm vào Google Sheet.
 *
 * Cài đặt (một lần):
 * 1. Mở Google Sheet nhận đơn > Tiện ích mở rộng > Apps Script, xoá code mẫu, dán toàn bộ file này vào, Lưu.
 * 2. Biểu tượng bánh răng (Cài đặt dự án) > Thuộc tính tập lệnh > Thêm thuộc tính:
 *      SECRET = <chuỗi ngẫu nhiên dài, giống hệt biến GOOGLE_SHEET_SECRET trên Vercel>
 *    (tuỳ chọn) SHEET_NAME = tên trang tính nhận đơn, mặc định "Đơn hàng"
 * 3. Triển khai > Tùy chọn triển khai mới > Loại: Ứng dụng web
 *      Thực thi với tư cách: Tôi   ·   Người có quyền truy cập: Bất kỳ ai
 *    Bấm Triển khai, cấp quyền, sao chép "URL ứng dụng web" (kết thúc bằng /exec)
 *    rồi dán vào biến GOOGLE_SHEET_WEBHOOK_URL trên Vercel.
 * Sửa code sau này: Triển khai > Quản lý việc triển khai > sửa (bút chì) > Phiên bản: Phiên bản mới.
 *
 * Mỗi đơn là 1 dòng, cùng các cột với file CSV ở trang quản trị:
 * received_at, name, phone, address, items_text, quantity, total_price, note, page, msp
 * (msp = mã sản phẩm của shop, ví dụ "POLO-05, POLO-09"; để cuối để các dòng cũ không lệch cột)
 */
function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('SECRET');
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'bad json' });
  }
  if (!secret || !data || data.secret !== secret) return json_({ ok: false, error: 'forbidden' });
  if (!Array.isArray(data.row) || !Array.isArray(data.headers)) return json_({ ok: false, error: 'bad row' });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000); // 2 đơn đến cùng lúc không ghi đè lên nhau
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var name = props.getProperty('SHEET_NAME') || 'Đơn hàng';
    var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(data.headers);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastColumn() < data.headers.length || sheet.getRange(1, data.headers.length).getValue() === '') {
      // Thêm cột mới (ví dụ msp) ở cuối: ghi lại dòng tiêu đề cho đủ
      sheet.getRange(1, 1, 1, data.headers.length).setValues([data.headers]);
    }
    sheet.getRange(1, 1, 1, data.headers.length).setFontWeight('bold');
    // Ô bắt đầu bằng = + - @ bị Sheets hiểu là công thức: thêm dấu ' phía trước
    var row = data.row.map(function (v) {
      var s = v === null || v === undefined ? '' : String(v);
      return /^[=+\-@]/.test(s) ? "'" + s : s;
    });
    var r = sheet.getLastRow() + 1;
    var range = sheet.getRange(r, 1, 1, row.length);
    range.setNumberFormat('@'); // giữ số 0 đầu của số điện thoại
    range.setValues([row]);
    return json_({ ok: true, row: r });
  } finally {
    lock.releaseLock();
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
