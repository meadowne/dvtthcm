// MÁY CHỦ THỬ TRÊN MÁY – phục vụ thư mục web/ và chạy luôn các hàm /api/* (giống Vercel) để thử chatbox + dịch mà không cần deploy.
//
//   node cong-cu/may_chu_thu.js --gia-lap          AI GIẢ LẬP (không cần khóa, không tốn lượt): chat trả câu mẫu, dịch trả "[en] …"
//   node cong-cu/may_chu_thu.js --gia-lap --het-luot   giả lập Groq hết lượt (429) → thử chế độ tra cứu + thanh báo lỗi dịch
//   node cong-cu/may_chu_thu.js                    AI THẬT: cần biến môi trường GROQ_API_KEY_1 (đặt trong cửa sổ lệnh, KHÔNG ghi vào tệp):
//        PowerShell:  $env:GROQ_API_KEY_1 = "gsk_..." ; node cong-cu/may_chu_thu.js
//        Bash:        GROQ_API_KEY_1=gsk_... node cong-cu/may_chu_thu.js
//   Tùy chọn: --cong 8780 (cổng), --web <thư mục> (mặc định web/ cạnh cong-cu/).
// Mở http://localhost:8780/ . Sửa tệp trong api/ thì tắt máy chủ (Ctrl+C) rồi chạy lại.
const http = require('http');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GIA_LAP = process.argv.includes('--gia-lap'), HET_LUOT = process.argv.includes('--het-luot');
const CONG = +arg('--cong', 8780);
/* thư mục gốc web: --web, biến WEB_GOC, <gốc>/web nếu có (như mẫu), không thì chính <gốc> (cong-cu/ nằm ngay trong repo web) */
const WEB = path.resolve(arg('--web', process.env.WEB_GOC || (fs.existsSync(path.join(__dirname, '..', 'web')) ? path.join(__dirname, '..', 'web') : path.join(__dirname, '..'))));

if (GIA_LAP) {
  process.env.GROQ_API_KEY_1 = 'gsk_gia_lap_khong_phai_khoa_that_0000000000';
  const fetchThat = global.fetch;
  global.fetch = async (url, opt) => {
    if (!String(url).includes('api.groq.com')) return fetchThat(url, opt);   // Wikipedia: gọi thật (miễn phí)
    const body = JSON.parse(opt.body);
    await new Promise(r => setTimeout(r, 400));
    const tra = (status, data) => ({ status, headers: { get: k => (k === 'retry-after' && status === 429 ? '30' : null) }, json: async () => data });
    if (HET_LUOT) return tra(429, { error: { message: 'Rate limit reached. Please try again in 30s.' } });
    const sys = body.messages[0].content, user = body.messages[body.messages.length - 1].content;
    if (/professional translator/.test(sys)) {   // hàm dịch
      const lang = (sys.match(/into ([^.]+)\./) || [])[1] || '?';
      const ma = { English: 'en', Arabic: 'ar', Japanese: 'ja' }[lang] || lang.slice(0, 2).toLowerCase();
      const t = JSON.parse(user).texts.map(s => '[' + ma + '] ' + s);
      return tra(200, { choices: [{ message: { content: JSON.stringify({ t }) } }] });
    }
    if (/search query/.test(sys)) return tra(200, { choices: [{ message: { content: '{"t":["từ khóa giả lập"]}' } }] });
    const q = (user.match(/CÂU HỎI: ([\s\S]*)$/) || [])[1] || '';
    const tl = /TƯ LIỆU TRÊN WEBSITE \(trích/.test(user) ? 'có tư liệu từ bài của web' : 'không có tư liệu từ bài của web';
    const wk = /WIKIPEDIA/.test(user) ? '\n- Theo Wikipedia tiếng Việt, có tư liệu Wikipedia gửi kèm.' : '';
    return tra(200, { choices: [{ message: { content: `(GIẢ LẬP – ${body.model}) Bạn hỏi: "${q}".\n- Lượt này ${tl}.${wk}\n- **Chữ đậm** và gạch đầu dòng hiển thị đúng.` } }] });
  };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const m = u.pathname.match(/^\/api\/([a-z0-9-]+)$/i);
  if (m) {   // hàm máy chủ: api/<tên>.js (tệp bắt đầu bằng _ không phải đường dẫn, giống Vercel)
    const f = path.join(WEB, 'api', m[1] + '.js');
    if (m[1].startsWith('_') || !fs.existsSync(f)) { res.statusCode = 404; return res.end('Not found'); }
    let raw = '';
    req.on('data', c => { raw += c; });
    req.on('end', async () => {
      let body = raw;
      if (/json/.test(req.headers['content-type'] || '')) { try { body = JSON.parse(raw); } catch (e) { body = raw; } }
      req.body = body;
      req.headers['x-forwarded-for'] = req.socket.remoteAddress;
      try { await require(f)(req, res); } catch (e) { console.error(e); res.statusCode = 500; res.end(JSON.stringify({ error: String(e) })); }
      console.log(new Date().toLocaleTimeString(), req.method, u.pathname, res.statusCode);
    });
    return;
  }
  let p = path.join(WEB, decodeURIComponent(u.pathname));
  if (!p.startsWith(WEB)) { res.statusCode = 403; return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', MIME[path.extname(p).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(p).pipe(res);
}).listen(CONG, () => console.log(`Máy chủ thử: http://localhost:${CONG}/  (thư mục ${WEB})  AI: ${GIA_LAP ? 'GIẢ LẬP' + (HET_LUOT ? ' – HẾT LƯỢT' : '') : 'THẬT (cần GROQ_API_KEY_1)'}`));
