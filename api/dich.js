/* DỊCH TỰ ĐỘNG BẰNG AI – hàm máy chủ chạy trên Vercel: POST /api/dich
 *
 * Trình duyệt (i18n.js) gửi { lang: "en", texts: ["đoạn 1", "đoạn 2", …] } – các đoạn tiếng Việt đang ở gần màn hình mà
 * bộ dịch sẵn (locales/<mã>.json) chưa có. Hàm hỏi AI rồi trả { texts: [bản dịch…] } ĐÚNG THỨ TỰ, ĐÚNG SỐ LƯỢNG.
 *   – Kèm bảng thuật ngữ (api/_thuat-ngu.js, sinh bởi cong-cu/tao_locales.py) để dịch đúng thuật ngữ chuyên ngành.
 *   – Giữ nguyên tên riêng, thương hiệu, mã, đường dẫn, số; giữ các dấu ⟦1⟧…⟦/1⟧, ⟦2/⟧ (liên kết, chữ đậm, biểu tượng).
 *   – Văn bản pháp luật: dịch sát, không thêm bớt (trình duyệt hiện thêm cảnh báo "chỉ để tham khảo").
 *   – loai: "tim" + lang "vi" → dịch CÂU TÌM KIẾM tiếng nước ngoài sang từ khóa tiếng Việt (nếu web có ô tìm kiếm).
 * Dùng CHUNG khóa Groq với chatbox (api/_groq.js) → chung hạn mức miễn phí. Đã dịch thì nhớ trong phiên bản hàm (bộ đệm);
 * trình duyệt còn lưu riêng trên máy người xem nên mỗi đoạn thường chỉ dịch một lần.
 * Lỗi → 503 { error }; trình duyệt giữ bản tiếng Việt và báo rõ. GET /api/dich → { configured, keys, langs }.
 */
const CH = require('./_cau-hinh.js');
const TN = require('./_thuat-ngu.js');
const { goiAI, docKhoa, dungNguon, ipCua, taoGioiHan, docBody, gui } = require('./_groq.js');

const D = CH.DICH;
const quaNhanh = taoGioiHan(D.MOI_PHUT_MOI_IP);
const CACHE = new Map();
const nho = (k, v) => { if (CACHE.size > 5000) CACHE.delete(CACHE.keys().next().value); CACHE.set(k, v); };

/* chỉ gửi kèm những thuật ngữ thực sự có trong các đoạn cần dịch (lời dặn ngắn → rẻ, nhanh) */
const thuatNgu = (texts, lang) => {
  const all = texts.join('\n').toLowerCase();
  const ds = TN.filter(t => t.vi.split(' / ').some(v => { v = v.replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase(); return v && all.includes(v); }))
    .map(t => `- ${t.vi} → ${t[lang] || t.en}`);
  return ds.length ? '\nGlossary (use these equivalents):\n' + ds.slice(0, 40).join('\n') : '';
};
const loiDan = (lang, n, texts) => [
  `You are a professional translator for "${CH.TEN_WEB}", ${CH.MO_TA_TIENG_ANH}.`,
  `Translate each of the ${n} Vietnamese texts into ${CH.LANGS[lang]}.`,
  'Rules:',
  '- Write natural, accurate, fluent language for general readers; do not translate word-for-word.',
  `- Keep unchanged: personal names, names of brands, platforms, companies and products (${CH.GIU_NGUYEN.join(', ')}…), the site name "${CH.TEN_WEB}", ISBN, URLs, e-mail addresses, phone numbers, numbers and digits in dates. Vietnamese organization names may be translated with their usual name in the target language.`,
  '- Markers such as ⟦1⟧ … ⟦/1⟧ and ⟦2/⟧ mark links or formatting: keep every marker exactly once, placed around the corresponding translated words.',
  '- Legal and regulatory texts: translate faithfully, without adding, omitting or interpreting anything.',
  '- If a text is already not Vietnamese (e.g. a name or code), return it unchanged.',
  `- Reply with ONLY a JSON object {"t": [...]} containing exactly ${n} strings in the same order.` + thuatNgu(texts, lang)
].join('\n');
const loiDanTim = () => 'Translate the following website search query into short natural Vietnamese search keywords (no explanation). Keep brand names. Reply with ONLY JSON {"t": ["..."]}.';
/* đọc JSON AI trả: chấp nhận {"t": [...]}, {"texts": [...]}, [...]; phải đủ n chuỗi */
const docJson = (s, n) => {
  s = String(s || '');
  const a = s.search(/[[{]/), b = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (a < 0 || b < a) return null;
  try {
    const j = JSON.parse(s.slice(a, b + 1));
    const t = Array.isArray(j) ? j : j.t || j.texts || j.translations;
    return Array.isArray(t) && t.length === n && t.every(x => typeof x === 'string') ? t : null;
  } catch (e) { return null; }
};

module.exports = async (req, res) => {
  const { keys } = docKhoa();
  if (req.method === 'GET') return gui(res, 200, { ok: true, configured: keys.length > 0, keys: keys.length, langs: Object.keys(CH.LANGS) });
  if (req.method !== 'POST') return gui(res, 405, { error: 'chi-nhan-post' });
  if (!dungNguon(req)) return gui(res, 403, { error: 'sai-nguon' });
  if (quaNhanh(ipCua(req))) return gui(res, 429, { error: 'qua-nhanh' });

  const body = docBody(req);
  const lang = String(body.lang || ''), tim = body.loai === 'tim';
  const texts = (Array.isArray(body.texts) ? body.texts.map(x => String(x == null ? '' : x)) : []).slice(0, tim ? 1 : undefined);
  if (!CH.LANGS[lang] || (lang === 'vi' && !tim)) return gui(res, 400, { error: 'sai-ngon-ngu' });
  if (!texts.length || texts.length > D.DOAN_TOI_DA || texts.some(t => t.length > 2500) || texts.join('').length > D.KY_TU_TOI_DA) return gui(res, 400, { error: 'qua-dai' });
  if (!keys.length) return gui(res, 503, { error: 'chua-cau-hinh' });

  const ma = t => lang + '|' + (tim ? 't|' : '') + t;
  const out = texts.map(t => (t.trim() ? CACHE.get(ma(t)) : t) ?? null);
  const thieu = out.map((v, i) => (v == null ? i : -1)).filter(i => i >= 0);
  if (!thieu.length) return gui(res, 200, { texts: out, cached: true });
  const src = thieu.map(i => texts[i]);
  const messages = [
    { role: 'system', content: tim ? loiDanTim() : loiDan(lang, src.length, src) },
    { role: 'user', content: JSON.stringify(tim ? { q: src[0] } : { texts: src }) }
  ];
  const r = await goiAI(messages, {
    temperature: 0.2,
    maxTokens: Math.min(8000, 600 + Math.ceil(src.join('').length * 1.6)),   /* chữ Thái/Hindi/Ả Rập tốn nhiều token hơn */
    moiLanMs: 22000, hanChotMs: Date.now() + 27000,
    kiem: text => docJson(text, src.length)
  });
  if (!r.ok) return gui(res, 503, { error: r.error });
  thieu.forEach((i, k) => { out[i] = r.text[k]; nho(ma(texts[i]), r.text[k]); });
  return gui(res, 200, { texts: out, model: r.model });
};
