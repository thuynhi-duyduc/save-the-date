// Dùng chung cho index.html (thiệp) và admin.html (quản trị):
// dữ liệu mẫu, mã hoá dữ liệu thiệp vào link (#...), đổi link Google Drive thành link ảnh.

const SAMPLE = {
  g: { n: 'Đức Anh', f: 'Phạm Đức Anh' },
  b: { n: 'Khánh Linh', f: 'Vũ Khánh Linh' },
  mono: 'AL',
  tiec: {
    g: { t: 'Tiệc Thành Hôn', at: '2026-12-27T11:30', welcome: '11:00', lunar: 'Tức ngày 19 tháng 11 năm Bính Ngọ', venue: 'Nhà hàng tiệc cưới Cung Điện Ngọc', addr: '88 Láng Hạ, Đống Đa, Hà Nội', map: '' },
    b: { t: 'Tiệc Vu Quy', at: '2026-12-26T17:30', welcome: '17:00', lunar: 'Tức ngày 18 tháng 11 năm Bính Ngọ', venue: 'Trung tâm tiệc cưới Hoa Sen', addr: '15 Trần Duy Hưng, Cầu Giấy, Hà Nội', map: '' }
  },
  gf: { dad: 'Ông Phạm Văn Hùng', mom: 'Bà Đặng Thị Mai', addr: 'Số 12 phố Hàng Bông, Hoàn Kiếm, Hà Nội' },
  bf: { dad: 'Ông Vũ Quang Minh', mom: 'Bà Lê Thị Lan', addr: 'Số 48 ngõ 66 Láng Hạ, Đống Đa, Hà Nội' },
  rites: [
    { n: 'Lễ Vu Quy', at: '2026-12-27T08:00', pl: 'Tư gia nhà gái', addr: 'Số 48 ngõ 66 Láng Hạ, Đống Đa, Hà Nội', map: '' },
    { n: 'Thánh lễ Hôn phối', at: '2026-12-27T09:30', pl: 'Nhà thờ Lớn Hà Nội', addr: '40 Nhà Chung, Hoàn Kiếm, Hà Nội', map: '' }
  ],
  prog: [
    { t: '11:00', d: 'Đón khách' },
    { t: '11:30', d: 'Lễ cưới & khai tiệc' },
    { t: '12:30', d: 'Giao lưu & chụp ảnh cùng cô dâu chú rể' }
  ],
  story: {
    t: 'Và những ngày sau,\nvẫn cùng nhau.',
    p: 'Chúng mình gặp nhau vào một ngày rất bình thường, rồi cùng đi qua những mùa thương nhớ. Giờ đây, chúng mình muốn cùng nhau viết tiếp những trang đẹp nhất.'
  },
  img: { env: '', oval: '', pol: '', end: '', album: [] },
  bank: {
    g: { bk: 'Vietcombank', no: '0011 0034 56789', nm: 'PHAM DUC ANH' },
    b: { bk: 'Techcombank', no: '1903 5566 7788 99', nm: 'VU KHANH LINH' }
  },
  dress: { t: 'Trang phục dự tiệc tông đỏ vang, kem hoặc đen', c: ['#5e1624', '#f1e7d8', '#1c1a1a'] }
};

const _b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const _pipe = (u, t) => new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer().then(b => new Uint8Array(b));

// 'z' = nén deflate (link ngắn ~ một nửa), 'j' = không nén (trình duyệt cũ)
async function encodeWedding(o) {
  const u = new TextEncoder().encode(JSON.stringify(o));
  return globalThis.CompressionStream ? 'z' + _b64(await _pipe(u, new CompressionStream('deflate-raw'))) : 'j' + _b64(u);
}
async function decodeWedding(t) {
  let u = Uint8Array.from(atob(t.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  if (t[0] === 'z') u = await _pipe(u, new DecompressionStream('deflate-raw'));
  return JSON.parse(new TextDecoder().decode(u));
}

// Link chia sẻ Google Drive (…/file/d/ID/view, open?id=ID, uc?id=ID) → link ảnh hiển thị được
const _driveId = u => ((u || '').match(/(?:\/d\/|[?&]id=)([\w-]{20,})/) || [])[1];
function imgUrl(u) {
  u = (u || '').trim();
  const id = _driveId(u);
  if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=w1600';
  return /^https?:\/\//i.test(u) ? u : '';
}
function imgFallback(u) { const id = _driveId(u); return id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1600' : ''; }

// link dán thiếu https:// (google.com/maps?…) vẫn dùng được; link bị cắt (có dấu …) thì tìm theo địa chỉ
function mapUrl(link, query) {
  link = (link || '').trim();
  if (link && !/^https?:\/\//i.test(link) && /^[\w-]+(\.[\w-]+)+\//.test(link)) link = 'https://' + link;
  return /^https?:\/\//i.test(link) && !link.includes('…') ? link : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query || '');
}

// '2026-12-27T11:30' → các phần số, không phụ thuộc múi giờ của khách
function parts(s) {
  const [y, m, d, h, mi] = String(s || '').split(/\D/).map(Number);
  return { y, m, d, h: h || 0, mi: mi || 0, ok: !!(y && m && d) };
}

// Tiệc nhà trai (g) và nhà gái (b). Dữ liệu cũ chỉ có một tiệc nằm ngoài cùng → chuyển thành tiệc nhà trai.
function norm(d) {
  if (!d || d.tiec || !(d.at || d.venue)) return d;
  const { at, welcome, lunar, venue, addr, map, ...r } = d;
  return { ...r, tiec: { g: { at, welcome, lunar, venue, addr, map } } };
}
// Các tiệc có ngày hoặc địa điểm, tiệc sớm hơn đứng trước.
function parties(d) {
  const t = norm(d).tiec || {};
  return ['g', 'b'].map(k => ({ ...t[k], k })).filter(x => x.at || x.venue)
    .sort((a, b) => String(a.at || '~').localeCompare(String(b.at || '~')));
}
