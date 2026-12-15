// HỎI WEB THẬT sau khi deploy (TỐN LƯỢT GROQ – dùng vừa phải). Giữ đúng UTF-8 (curl trên Windows làm hỏng tiếng Việt → dùng tệp này).
//   node cong-cu/hoi_that.js https://www.ten-mien.vn kiem                 → GET /api/chat và /api/dich: đã nhận bao nhiêu khóa
//   node cong-cu/hoi_that.js https://www.ten-mien.vn chat "câu 1" "câu 2"  → hỏi chatbox, in mô hình, khóa số mấy, nguồn, bài liên quan
//   node cong-cu/hoi_that.js https://www.ten-mien.vn dich en "đoạn 1" …    → dịch thử sang ngôn ngữ en/ja/ar…
const [goc, viec, ...con] = process.argv.slice(2);
if (!goc || !viec) { console.log('Cách dùng: xem đầu tệp hoi_that.js'); process.exit(1); }
const O = { 'Content-Type': 'application/json', Origin: new URL(goc).origin };
const post = (p, body) => fetch(goc.replace(/\/$/, '') + p, { method: 'POST', headers: O, body: JSON.stringify(body) });
(async () => {
  if (viec === 'kiem') {
    for (const p of ['/api/chat', '/api/dich']) {
      const r = await fetch(goc.replace(/\/$/, '') + p);
      console.log(p, 'HTTP', r.status, await r.text());
    }
  } else if (viec === 'chat') {
    for (const q of con) {
      const t0 = Date.now();
      const r = await post('/api/chat', { q, history: [] });
      const out = await r.json().catch(() => ({}));
      console.log(`=== ${q}  [HTTP ${r.status}, ${((Date.now() - t0) / 1000).toFixed(1)}s, ${out.model || out.error}${out.khoa ? ', khóa ' + out.khoa : ''}]`);
      console.log((out.reply || JSON.stringify(out)).replace(/\s+/g, ' '));
      console.log('  nguồn: ' + ((out.sources || []).map(s => s.title).join(' | ') || '-') + '   bài: ' + ((out.links || []).map(l => l.id).join(', ') || '-') + '\n');
      await new Promise(s => setTimeout(s, 2500));   // đừng hỏi dồn: giới hạn 12 câu/phút/IP và hạn mức token/phút của Groq
    }
  } else if (viec === 'dich') {
    const [lang, ...texts] = con;
    const t0 = Date.now();
    const r = await post('/api/dich', { lang, texts });
    console.log('HTTP', r.status, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    console.log(JSON.stringify(await r.json().catch(() => ({})), null, 1));
  }
})();
