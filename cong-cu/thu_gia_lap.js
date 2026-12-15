// BỘ THỬ TỰ ĐỘNG cho api/chat.js + api/dich.js với Groq và Wikipedia GIẢ LẬP (không cần khóa, không tốn lượt, không cần mạng).
// Chạy: node cong-cu/thu_gia_lap.js      → in ĐẠT/LỖI từng tình huống, thoát mã 1 nếu có LỖI. Chạy lại sau MỌI lần sửa api/.
const path = require('path');
const fs = require('fs');
/* thư mục api/: biến WEB_GOC, <gốc>/web nếu có (như mẫu), không thì <gốc> (cong-cu/ nằm ngay trong repo web) */
const API = path.join(process.env.WEB_GOC || (fs.existsSync(path.join(__dirname, '..', 'web')) ? path.join(__dirname, '..', 'web') : path.join(__dirname, '..')), 'api');
const K = n => 'gsk_khoa_thu_' + String(n).padStart(2, '0') + '_xxxxxxxxxxxxxxxxxxxxxxxx';   // khóa giả, đủ dài
const soKhoa = k => k ? +k.slice(13, 15) : 0;
const M = { '120b': 'openai/gpt-oss-120b', '20b': 'openai/gpt-oss-20b', qwen: 'qwen/qwen3.8-27b' };
const tenM = id => Object.keys(M).find(x => M[x] === id) || id;

let luat = () => ({ status: 200 });      // luat(sốKhóa, tênMôHình, body) → { status, retry, noiDung, treo }
let wikiTra = null;                      // nội dung Wikipedia giả (null = không có bài)
const goi = [];
const hdr = h => ({ get: n => h[n.toLowerCase()] ?? null });
global.fetch = (url, opt) => {
  if (String(url).includes('wikipedia.org')) {
    goi.push('wiki');
    const pages = wikiTra ? [{ title: wikiTra.title, fullurl: 'https://vi.wikipedia.org/wiki/' + encodeURIComponent(wikiTra.title), index: 1, extract: wikiTra.text, revisions: [{ slots: { main: { content: wikiTra.info || '' } } }] }] : [];
    return Promise.resolve({ status: 200, text: async () => JSON.stringify({ query: { pages } }) });
  }
  const key = opt.headers.Authorization.slice(7), body = JSON.parse(opt.body);
  goi.push('k' + soKhoa(key) + '/' + tenM(body.model));
  const r = luat(soKhoa(key), tenM(body.model), body);
  if (r.treo) return new Promise((_, no) => opt.signal.addEventListener('abort', () => no(new Error('abort'))));
  const data = r.status === 200 ? { choices: [{ message: { content: r.noiDung != null ? r.noiDung : 'Trả lời từ k' + soKhoa(key) + '/' + tenM(body.model) } }] }
    : { error: { message: r.msg || 'loi ' + r.status } };
  return Promise.resolve({ status: r.status, headers: hdr(r.retry ? { 'retry-after': String(r.retry) } : {}), json: async () => data });
};

const nap = (ten, env) => {   // nạp lại hàm từ đầu (xóa trạng thái "khóa đang nghỉ", bộ đệm) với biến môi trường mới
  for (const k of Object.keys(process.env)) if (/^GROQ_API_KEY/.test(k)) delete process.env[k];
  Object.assign(process.env, env || {});
  for (const f of Object.keys(require.cache)) if (f.startsWith(API)) delete require.cache[f];
  return require(path.join(API, ten));
};
const chay = (h, { method = 'POST', body, origin = 'https://dvtthcm.io.vn', ip } = {}) => new Promise(resolve => {
  const res = { statusCode: 0, setHeader() { }, end(s) { resolve({ code: this.statusCode, ...JSON.parse(s) }); } };
  h({ method, headers: { origin, 'x-forwarded-for': ip || String(Math.random()) }, body }, res);
});
let dat = 0, loi = 0;
const kiem = (ten, ok, info) => { ok ? dat++ : loi++; console.log((ok ? 'ĐẠT  ' : 'LỖI  ') + ten + (info ? '  →  ' + info : '')); };
const hoi = async (h, body, o = {}) => { goi.length = 0; const r = await chay(h, { body, ...o }); return { r, c: goi.join(' ') }; };

(async () => {
  console.log('=== CHAT (api/chat.js)');
  let h = nap('chat.js'), x;
  x = await chay(h, { method: 'GET' });
  kiem('GET khi chưa có khóa', x.configured === false && x.keys === 0, JSON.stringify(x));
  x = await chay(h, { body: { q: 'EPUB là gì' } });
  kiem('POST khi chưa có khóa → 503 chua-cau-hinh', x.code === 503 && x.error === 'chua-cau-hinh');

  h = nap('chat.js', { GROQ_API_KEY_1: K(1), GROQ_API_KEY_2: K(2) });
  x = await chay(h, { method: 'GET' });
  kiem('GET nhận 2 khóa, không lộ khóa', x.keys === 2 && !JSON.stringify(x).includes('gsk_'), JSON.stringify(x));
  x = await chay(h, { body: { q: 'EPUB là gì' }, origin: 'https://web-la.example' });
  kiem('Nguồn lạ → 403', x.code === 403 && x.error === 'sai-nguon');
  x = await chay(h, { body: { q: ' ' } });
  kiem('Câu trống → 400', x.code === 400);
  x = await chay(h, { body: JSON.stringify({ q: 'EPUB là gì' }) });
  kiem('Body dạng chuỗi JSON vẫn đọc được', x.code === 200 && !!x.reply);

  ({ r: x } = await hoi(h, { q: 'Gia tài của Bác gồm những gì?' }));
  kiem('Trả lời bình thường + bài liên quan', x.code === 200 && x.model === M['120b'] && x.khoa === 1 && x.links.some(l => l.id === 'c2' && l.url && l.title), JSON.stringify(x.links));
  /* RIÊNG WEB NÀY: hỏi về chương đang đọc */
  let ndChuong = '';
  luat = (k, m, b) => { ndChuong = b.messages[b.messages.length - 1].content; return { status: 200 }; };
  ({ r: x } = await hoi(h, { q: 'Chương này nói về điều gì?', trang: 'c25.html' }));
  kiem('"Chương này" + trang c25.html → tư liệu lấy từ chính chương Lấy dân làm gốc, không tra Wikipedia', x.code === 200 && /NGƯỜI HỎI ĐANG ĐỌC: "Lấy dân làm gốc"/.test(ndChuong) && /TƯ LIỆU TỪ CHƯƠNG ĐANG ĐỌC/.test(ndChuong) && !goi.includes('wiki'), goi.join(' '));
  ({ r: x } = await hoi(h, { q: 'Chương này nói về điều gì?', trang: '../../etc/passwd' }));
  kiem('Tên trang lạ → bỏ qua, không lỗi', x.code === 200 && !/NGƯỜI HỎI ĐANG ĐỌC/.test(ndChuong));
  ({ r: x } = await hoi(h, { q: 'Chương 5 nói về điều gì?', trang: 'index.html' }));
  kiem('Hỏi "chương 5" → tư liệu từ chương 5, bài liên quan c5, không tra Wikipedia', x.code === 200 && /CHƯƠNG ĐƯỢC HỎI "Nỗi bận tâm/.test(ndChuong) && x.links[0] && x.links[0].id === 'c5' && !goi.includes('wiki'), goi.join(' ') + ' ' + JSON.stringify(x.links.map(l => l.id)));
  luat = () => ({ status: 200 });

  luat = (k, m) => (k === 1 && m === '120b' ? { status: 429, retry: 30 } : { status: 200 });
  ({ r: x } = await hoi(h, { q: "DRM là gì" }));
  kiem('Khóa 1 hết lượt → khóa 2 cùng mô hình', x.khoa === 2 && x.model === M['120b'], goi.join(' '));
  ({ r: x } = await hoi(h, { q: 'DRM là gì' }));
  kiem('Khóa 1 đang nghỉ → không gọi lại khóa 1', goi[0] === 'k2/120b', goi.join(' '));

  h = nap('chat.js', { GROQ_API_KEY_1: K(1), GROQ_API_KEY_2: K(2) });
  luat = (k, m) => (m === '120b' ? { status: 429, retry: 30 } : { status: 200 });
  ({ r: x } = await hoi(h, { q: 'DRM là gì' }));
  kiem('Mọi khóa hết lượt 120b → xuống 20b', x.model === M['20b'] && x.khoa === 1, goi.join(' '));

  h = nap('chat.js', { GROQ_API_KEY: K(1) + ', ' + K(2) });
  luat = () => ({ status: 401 });
  ({ r: x } = await hoi(h, { q: 'DRM là gì' }));
  kiem('Mọi khóa sai (401) → 503 khoa-sai (một biến chứa 2 khóa)', x.code === 503 && x.error === 'khoa-sai', goi.join(' '));

  h = nap('chat.js', { GROQ_API_KEY_1: K(1) });
  luat = (k, m) => (m === '120b' ? { status: 404 } : m === '20b' ? { treo: true } : { status: 200 });
  const t0 = Date.now();
  ({ r: x } = await hoi(h, { q: 'DRM là gì' }));
  kiem('Mô hình bị bỏ (404) và mô hình treo → mô hình kế, không quá 24 giây', x.model === M.qwen && Date.now() - t0 < 24500, goi.join(' ') + ' ' + (Date.now() - t0) + 'ms');

  h = nap('chat.js', { GROQ_API_KEY_1: K(1) });
  luat = () => ({ status: 429, retry: 60 });
  ({ r: x } = await hoi(h, { q: 'DRM là gì' }));
  kiem('Hết sạch lượt → 503 het-luot', x.code === 503 && x.error === 'het-luot', goi.join(' '));

  h = nap('chat.js', { GROQ_API_KEY_1: K(1) });
  let heThong = '';
  luat = (k, m, b) => { heThong = b.messages[0].content; return { status: 200 }; };
  ({ r: x } = await hoi(h, { q: 'What is EPUB?', lang: 'en' }));
  kiem('lang "en" → lời dặn bảo trả lời bằng English', /bằng English/.test(heThong));
  ({ r: x } = await hoi(h, { q: 'EPUB là gì', lang: 'xx' }));
  kiem('lang lạ → coi như tiếng Việt', /tiếng Việt có dấu/.test(heThong));

  let cuoi;
  for (let i = 0; i < 13; i++) cuoi = await chay(h, { body: { q: 'EPUB là gì' }, ip: '9.9.9.9' });
  kiem('Câu thứ 13 trong 1 phút từ 1 IP → 429', cuoi.code === 429 && cuoi.error === 'qua-nhanh');

  h = nap('chat.js', { GROQ_API_KEY_1: K(1) });
  wikiTra = { title: 'Học viện Mẫu', text: 'Học viện Mẫu là một trường đại học công lập tại Hà Nội, thành lập năm 1962.\nTrường có trụ sở tại số 1 Đường Mẫu.', info: '| thành lập = 1962\n| địa chỉ = 1 Đường Mẫu, Hà Nội' };
  let nguoiDung = '';
  luat = (k, m, b) => { nguoiDung = b.messages[b.messages.length - 1].content; return { status: 200, noiDung: 'Theo Wikipedia tiếng Việt, Học viện Mẫu thành lập năm 1962.' }; };
  ({ r: x } = await hoi(h, { q: 'Học viện Mẫu thành lập năm nào?' }));
  kiem('Câu kiến thức chung → tra Wikipedia, gửi tư liệu + hộp thông tin, trả nguồn', /WIKIPEDIA/.test(nguoiDung) && /Thành lập: 1962/.test(nguoiDung) && x.sources.length === 1, goi.join(' ') + ' | nguồn: ' + JSON.stringify(x.sources));
  ({ r: x } = await hoi(h, { q: 'Học viện Mẫu thành lập năm nào?' }));
  kiem('Hỏi lại → Wikipedia lấy từ bộ nhớ đệm (không gọi lại)', !goi.includes('wiki'), goi.join(' '));
  ({ r: x } = await hoi(h, { q: 'Liên hệ ban biên tập thế nào?' }));
  kiem('Câu về chính web → không tra Wikipedia', !goi.includes('wiki'), goi.join(' '));
  wikiTra = null;

  console.log('\n=== DỊCH (api/dich.js)');
  h = nap('dich.js');
  x = await chay(h, { method: 'GET' });
  kiem('GET khi chưa có khóa', x.configured === false && x.langs.includes('ar'), JSON.stringify(x).slice(0, 80));
  x = await chay(h, { body: { lang: 'en', texts: ['Sách nói'] } });
  kiem('POST khi chưa có khóa → 503', x.code === 503 && x.error === 'chua-cau-hinh');
  h = nap('dich.js', { GROQ_API_KEY_1: K(1) });
  x = await chay(h, { body: { lang: 'xx', texts: ['x'] } });
  kiem('Ngôn ngữ lạ → 400', x.code === 400 && x.error === 'sai-ngon-ngu');
  x = await chay(h, { body: { lang: 'vi', texts: ['x'] } });
  kiem('Dịch sang tiếng Việt mà không phải câu tìm → 400', x.code === 400);
  x = await chay(h, { body: { lang: 'en', texts: ['a'.repeat(9500)] } });
  kiem('Quá dài → 400', x.code === 400 && x.error === 'qua-dai');
  x = await chay(h, { body: { lang: 'en', texts: ['x'] }, origin: 'https://web-la.example' });
  kiem('Nguồn lạ → 403', x.code === 403);

  let heThongDich = '';
  luat = (k, m, b) => {
    heThongDich = b.messages[0].content;
    const src = JSON.parse(b.messages[1].content).texts;
    return m === '120b' ? { status: 200, noiDung: 'xin lỗi, không phải JSON' } : { status: 200, noiDung: '<think>…</think>' + JSON.stringify({ t: src.map(s => 'JA:' + s) }) };
  };
  const src = ['Tư tưởng Hồ Chí Minh là gia tài quý báu của dân tộc.', 'Đọc thêm tại ⟦1⟧chương 15⟦/1⟧ và ⟦2/⟧ thư viện số.', '   '];
  ({ r: x } = await hoi(h, { lang: 'ja', texts: src }));
  kiem('Dịch tiếng Nhật: đủ 3 đoạn, đúng thứ tự, đoạn trống giữ nguyên', x.code === 200 && x.texts.length === 3 && x.texts[0] === 'JA:' + src[0] && x.texts[2] === '   ', JSON.stringify(x.texts));
  kiem('Giữ dấu ⟦n⟧', x.texts[1].includes('⟦1⟧chương 15⟦/1⟧') && x.texts[1].includes('⟦2/⟧'));
  kiem('Mô hình 1 trả sai JSON → mô hình 2', x.model === M['20b'], goi.join(' '));
  kiem('Lời dặn có thuật ngữ đúng ngôn ngữ (Tư tưởng Hồ Chí Minh → ホー・チ・ミン思想)', /Tư tưởng Hồ Chí Minh → ホー・チ・ミン思想/.test(heThongDich));
  ({ r: x } = await hoi(h, { lang: 'ja', texts: src.slice(0, 2) }));
  kiem('Gọi lại cùng đoạn → bộ đệm, không gọi Groq', x.cached === true && goi.length === 0);
  luat = (k, m, b) => ({ status: 200, noiDung: JSON.stringify({ t: ['xuất bản số'] }) });
  ({ r: x } = await hoi(h, { lang: 'vi', loai: 'tim', texts: ['数字出版', 'thừa'] }));
  kiem('Dịch câu tìm sang tiếng Việt (chỉ lấy 1 câu)', x.code === 200 && x.texts.length === 1 && x.texts[0] === 'xuất bản số', JSON.stringify(x));
  h = nap('dich.js', { GROQ_API_KEY_1: K(1) });
  luat = () => ({ status: 429, retry: 30 });
  ({ r: x } = await hoi(h, { lang: 'en', texts: ['Sách nói'] }));
  kiem('Hết lượt → 503 het-luot', x.code === 503 && x.error === 'het-luot');

  console.log(`\nKết quả: ${dat} ĐẠT, ${loi} LỖI`);
  process.exit(loi ? 1 : 0);
})();
