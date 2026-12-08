// Nhận lời chúc và xác nhận tham dự từ thiệp cưới, ghi vào Google Sheet này.
// Trang "Lời chúc" và "Tham dự" tự được tạo khi có khách gửi lần đầu.
const TABS = {
  w: ['Lời chúc', ['Thời gian', 'Tên', 'Lời chúc']],
  r: ['Tham dự', ['Thời gian', 'Tên', 'Tham dự', 'Số người', 'Tiệc']]
};

function tab(k) {
  const ss = SpreadsheetApp.getActive(), [name, head] = TABS[k];
  return ss.getSheetByName(name) || ss.insertSheet(name).appendRow(head);
}

// Cắt độ dài, và chặn chữ bắt đầu bằng = + - @ để Sheet không hiểu thành công thức.
function clean(s) {
  s = String(s || '').trim().slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function doPost(e) {
  const p = e.parameter, lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.type === 'w' && p.n && p.t) tab('w').appendRow([new Date(), clean(p.n), clean(p.t)]);
    if (p.type === 'r' && p.n) tab('r').appendRow([new Date(), clean(p.n), p.rv === 'yes' ? 'Sẽ đến' : 'Không đến được', clean(p.g), clean(p.p)]);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

// Thiệp gọi vào đây để hiện lời chúc cho mọi khách (mới nhất lên đầu).
// Muốn ẩn lời chúc nào thì xoá dòng đó trong trang "Lời chúc".
function doGet() {
  const rows = tab('w').getDataRange().getValues().slice(1).reverse().slice(0, 300);
  const out = rows.map(r => ({ n: String(r[1]).replace(/^'/, ''), t: String(r[2]).replace(/^'/, '') }));
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
