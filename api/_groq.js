/* GỌI AI (Groq – API kiểu OpenAI) với NHIỀU KHÓA + NHIỀU MÔ HÌNH, tự xoay vòng khi hết lượt. Dùng chung cho chat.js và dich.js.
 *
 * KHÓA đọc từ biến môi trường (đặt trên Vercel → Settings → Environment Variables, KHÔNG ghi vào mã nguồn):
 *   GROQ_API_KEY, GROQ_API_KEYS (nhiều khóa cách nhau dấu phẩy), GROQ_API_KEY_1 … GROQ_API_KEY_20. Trùng thì bỏ.
 *   Chuỗi ngắn hơn 20 ký tự bị bỏ qua (tránh dán nhầm). Thêm/sửa biến xong phải Redeploy mới có hiệu lực.
 *
 * THỨ TỰ THỬ: mô hình tốt nhất với khóa 1, 2, 3…; mọi khóa hết lượt mô hình này mới xuống mô hình sau (lại từ khóa 1).
 *   429 (hết lượt)          → khóa×mô hình "nghỉ" đúng thời gian Groq báo (retry-after / "try again in 4m19s"), ≥ 5 giây
 *   401 (khóa sai/đã xóa)   → khóa nghỉ 1 giờ với mọi mô hình
 *   403 (bị chặn mô hình)   → khóa×mô hình nghỉ 30 phút
 *   404 (mô hình đã bỏ)     → mô hình nghỉ 1 giờ với mọi khóa
 *   400/413/422/5xx/treo/kết quả không dùng được → bỏ qua mô hình này, sang mô hình sau (đổi khóa không giúp gì)
 * Trạng thái "nghỉ" nhớ trong bộ nhớ của phiên bản hàm đang chạy (mất khi hàm khởi động lại – không sao).
 *
 * LƯU Ý HẠN MỨC: Groq tính hạn mức theo TÀI KHOẢN (organization), không theo khóa. Nhiều khóa trong cùng một tài khoản
 * dùng chung một hạn mức (xoay vòng chỉ giúp khi một khóa bị xóa/hỏng). Gói miễn phí (12/2026): mỗi mô hình khoảng
 * 200.000 token/ngày và 8.000 token/phút – xem https://console.groq.com/settings/limits.
 *
 * ĐỔI NHÀ CUNG CẤP (OpenRouter, OpenAI…): đổi API_URL + MODELS + tên biến khóa; cấu trúc body/trả về giống nhau.
 */
const API_URL = process.env.LLM_API_URL || 'https://api.groq.com/openai/v1/chat/completions';

/* Mô hình, tốt nhất trước. Đã chạy thật 12/2026. Groq có bỏ/đổi mô hình: xem https://console.groq.com/docs/models
   (mô hình bị bỏ trả 404 → hàm tự bỏ qua, nhưng nên sửa danh sách). extra = tham số riêng của mô hình. */
const MODELS = [
  { id: 'openai/gpt-oss-120b', extra: { reasoning_effort: 'low' } },
  { id: 'openai/gpt-oss-20b', extra: { reasoning_effort: 'low' } },
  { id: 'qwen/qwen3.8-27b', extra: { reasoning_effort: 'none' } }
];

const KEY_VARS = ['GROQ_API_KEY', 'GROQ_API_KEYS', ...Array.from({ length: 20 }, (_, i) => 'GROQ_API_KEY_' + (i + 1))];
/* đọc lại mỗi lần gọi (rẻ) để thử nghiệm đổi biến môi trường được ngay */
const docKhoa = () => {
  const keys = [], vars = [];
  KEY_VARS.forEach(name => {
    const found = String(process.env[name] || '').split(/[\s,;]+/).map(s => s.trim().replace(/^["']|["']$/g, '')).filter(s => s.length >= 20);
    if (found.length) vars.push(name);
    found.forEach(k => { if (!keys.includes(k)) keys.push(k); });
  });
  return { keys, vars };
};

const REST = new Map();
const resting = (key, model) => (REST.get(key + '|' + model) || 0) > Date.now();
const rest = (key, model, ms) => REST.set(key + '|' + model, Date.now() + Math.min(Math.max(ms, 5000), 24 * 3600e3));
/* thời gian Groq bảo chờ: header retry-after (giây) hoặc câu "Please try again in 4m19.2s" trong thông báo lỗi */
const waitMs = (headers, data) => {
  const ra = parseFloat(headers && headers.get && headers.get('retry-after'));
  if (ra > 0) return ra * 1000;
  const m = String(data && data.error && data.error.message || '').match(/try again in\s+([\d.hms\s]+)/i);
  let t = 0;
  if (m) for (const x of m[1].matchAll(/([\d.]+)\s*(ms|h|m|s)/g)) t += +x[1] * { ms: 1, s: 1e3, m: 6e4, h: 36e5 }[x[2]];
  return t > 0 ? t : 60e3;
};

const goiMotLan = async (key, model, messages, opt, ms) => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(API_URL, {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model.id, messages, temperature: opt.temperature ?? 0.4, max_completion_tokens: opt.maxTokens || 700, ...model.extra })
    });
    const data = await r.json().catch(() => ({}));
    return { status: r.status, data, headers: r.headers };
  } finally { clearTimeout(timer); }
};
/* bỏ phần "suy nghĩ" và dấu trích dẫn nội bộ một số mô hình chèn vào */
const sach = s => String(s || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/【[^】]*】/g, '').trim();

/**
 * goiAI(messages, opt) → { ok: true, text, model, khoa } | { ok: false, error: 'chua-cau-hinh' | 'khoa-sai' | 'het-luot' }
 *   opt.temperature   (mặc định 0.4)
 *   opt.maxTokens     (mặc định 700)
 *   opt.hanChotMs     thời điểm (Date.now()) phải xong; mặc định 24 giây kể từ lúc gọi
 *   opt.moiLanMs      thời gian chờ tối đa một lần gọi (mặc định 15000)
 *   opt.kiem(text)    trả về giá trị dùng được hoặc null (vd. đọc JSON); null → coi như mô hình trả sai, sang mô hình sau
 */
async function goiAI(messages, opt = {}) {
  const { keys } = docKhoa();
  if (!keys.length) return { ok: false, error: 'chua-cau-hinh' };
  const han = opt.hanChotMs || Date.now() + 24000;
  let tried = 0, badKey = 0;
  models: for (const model of MODELS) {
    if (resting('*', model.id)) continue;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (resting(key, '*') || resting(key, model.id)) continue;
      const left = han - Date.now();
      if (left < 3000) break models;
      let r;
      try { r = await goiMotLan(key, model, messages, opt, Math.min(opt.moiLanMs || 15000, left)); }
      catch (e) { continue models; }   /* hết giờ / lỗi mạng: mô hình này đang chậm → mô hình sau */
      tried++;
      const { status, data, headers } = r;
      if (status === 200) {
        const text = sach(data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content);
        const val = text ? (opt.kiem ? opt.kiem(text) : text) : null;
        if (val != null) return { ok: true, text: val, model: model.id, khoa: i + 1 };
        continue models;
      }
      if (status === 429) { rest(key, model.id, waitMs(headers, data)); continue; }
      if (status === 401) { badKey++; rest(key, '*', 3600e3); continue; }
      if (status === 403) { badKey++; rest(key, model.id, 1800e3); continue; }
      if (status === 404) { rest('*', model.id, 3600e3); continue models; }
      continue models;
    }
  }
  if (tried && badKey === tried) return { ok: false, error: 'khoa-sai' };
  return { ok: false, error: 'het-luot' };
}

/* ---------------------------------------------------------------- tiện ích chung cho các hàm /api */
const CH = require('./_cau-hinh.js');
const dungNguon = req => {   /* chỉ nhận yêu cầu gửi từ trang của chính web */
  let h = '';
  try { h = new URL(req.headers.origin || req.headers.referer || '').hostname; } catch (e) { h = ''; }
  return CH.HOSTS.includes(h) || CH.HOST_RE.test(h);
};
const ipCua = req => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
/* giới hạn tốc độ theo IP (trong phạm vi một phiên bản hàm – đủ chặn bấm dồn, không phải chống tấn công) */
const taoGioiHan = (soLan, ms = 60000) => {
  const HITS = new Map();
  return ip => {
    const now = Date.now(), list = (HITS.get(ip) || []).filter(t => now - t < ms);
    list.push(now); HITS.set(ip, list);
    if (HITS.size > 5000) HITS.clear();
    return list.length > soLan;
  };
};
const docBody = req => {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  return b || {};
};
const gui = (res, code, obj) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
};

module.exports = { goiAI, docKhoa, MODELS, dungNguon, ipCua, taoGioiHan, docBody, gui };
