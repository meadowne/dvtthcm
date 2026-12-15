/* CHATBOX AI – phía trình duyệt. Tự dựng nút nổi + khung chat (nếu trang chưa có #chatbox), không cần thư viện nào.
 *
 * Gắn vào trang (mọi trang):
 *   <link rel="stylesheet" href="chatbox.css">
 *   <script>window.CHATBOX_CAU_HINH = { ten: 'Trợ lý AI', loiChao: '…' }</script>   (tùy chọn)
 *   <script src="chatbox.js" defer></script>
 *
 * Hai chế độ:
 *   1. AI: gửi câu hỏi tới /api/chat (api/chat.js) → trả lời của AI + bài liên quan + nguồn Wikipedia.
 *   2. TRA CỨU (tự chuyển khi chưa có khóa AI, hết lượt, mất mạng, mở bằng file:// hoặc máy chủ không có /api):
 *      tra ngay trong chat-tra-cuu.json (hỏi–đáp soạn sẵn, thuật ngữ, chuyên mục, bài viết) – không cần máy chủ.
 * Nút nào có thuộc tính data-chat cũng mở/đóng chatbox. Mở từ mã: window.siteChat.mo('câu hỏi').
 * Đa ngôn ngữ: gửi kèm mã ngôn ngữ đang chọn (localStorage "site-lang", do i18n.js lưu) để AI trả lời đúng ngôn ngữ đó.
 */
(() => {
  if (window.siteChat) return;
  const CF = Object.assign({
    ten: 'Trợ lý AI',
    phuDe: 'Hỏi nhanh về nội dung website',
    loiChao: 'Xin chào! Mình là trợ lý của website. Bạn cứ hỏi về các bài viết, chuyên mục, thuật ngữ… hay bất cứ điều gì bạn muốn nhé.',
    goiYThem: ['Bài mới nhất là gì?', 'Liên hệ thế nào?'],   // gợi ý thêm sau các câu hỏi–đáp soạn sẵn
    api: '/api/chat',
    duLieu: 'chat-tra-cuu.json',
    nutNoi: true,                                          // false nếu trang đã có nút riêng (gắn data-chat)
    nhanAI: 'Trả lời bởi AI – có thể chưa chính xác, bạn nên đối chiếu với bài viết.',
    khoaNgonNgu: 'site-lang'
  }, window.CHATBOX_CAU_HINH || {});
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IC = {
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    gui: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>'
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------------------------------------------------------- dựng giao diện */
  let box = $('#chatbox');
  if (!box) {
    box = document.createElement('section');
    box.className = 'chatbox'; box.id = 'chatbox'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', CF.ten);
    box.innerHTML = `<header><span class="cb-av">${IC.chat}</span><div><b>${esc(CF.ten)}</b><small>${esc(CF.phuDe)}</small></div>
      <button class="cb-x" type="button" aria-label="Đóng ${esc(CF.ten)}" data-chat-close>${IC.x}</button></header>
      <div class="cb-log" role="log" aria-live="polite"></div><div class="cb-sugg"></div>
      <form class="cb-ask" autocomplete="off"><input type="text" name="q" maxlength="300" placeholder="Nhập câu hỏi của bạn" aria-label="Câu hỏi">
      <button type="submit" aria-label="Gửi">${IC.gui}</button></form>`;
    document.body.appendChild(box);
  }
  if (CF.nutNoi && !$('.cb-fab')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cb-fab'; b.setAttribute('data-chat', ''); b.setAttribute('aria-controls', 'chatbox');
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', CF.ten); b.innerHTML = IC.chat;
    document.body.appendChild(b);
  }
  const log = $('.cb-log', box), sugg = $('.cb-sugg', box), input = $('input', box);

  /* ---------------------------------------------------------------- dữ liệu tra cứu (tải khi cần) */
  let DL = null;
  const napDuLieu = () => DL || (DL = fetch(CF.duLieu).then(r => r.json()).catch(() => ({ articles: [], qa: [], terms: [], sections: [] })));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  /* từ hỏi, từ nối bỏ qua khi tìm (không đưa vào chữ trùng khi bỏ dấu như hoi = hỏi/hội, ban = bạn/bản) */
  const STOP = new Set(('la gi cua va cac nhung the nao co khong cho voi ve mot nhu trong tren duoc toi minh hay nay do nhieu lam nhe oi vay khi nhat ' +
    'hon ra den theo boi neu muon biet can giup xin cam on chua roi gium nhi kia ay em cau hien hoac tim xem bai bi').split(' '));
  const words = s => norm(s).split(' ').filter(w => w && (w.length > 1 || /\d/.test(w)) && !STOP.has(w));
  const grams = ws => { const g = new Set(ws); for (let i = 0; i + 1 < ws.length; i++) g.add(ws[i] + ' ' + ws[i + 1]); return g; };
  const has = (q, phrase) => ` ${q} `.includes(` ${phrase} `);
  const fmt = d => (d || '').split('-').reverse().join('/');
  let DOCS = null, DF = {};
  const chiMuc = arts => {
    DOCS = arts.map(a => ({ a, t: grams(words(a.title)), g: grams(words((a.tags || []).join(' . '))), s: grams(words(a.sapo)), c: grams(words(`${a.cm} ${a.sub || ''}`)) }));
    DF = {};
    DOCS.forEach(d => new Set([...d.t, ...d.g, ...d.s, ...d.c]).forEach(w => { DF[w] = (DF[w] || 0) + 1; }));
  };
  const idf = w => Math.log(1 + DOCS.length / (DF[w] || DOCS.length));
  /* tìm bài: tiêu đề nặng nhất, rồi hashtag, sapo, chuyên mục; bài phải chứa đủ từ khóa (tránh khớp lẻ một từ) */
  const search = (q, n = 3) => {
    const qw = [...new Set(words(q))], qg = grams(qw);
    return DOCS.map(d => {
      let s = 0;
      qg.forEach(w => { const k = (w.includes(' ') ? 2 : 1) * idf(w); s += k * (3 * d.t.has(w) + 2 * d.g.has(w) + d.s.has(w) + d.c.has(w)); });
      const hit = w => d.t.has(w) || d.g.has(w) || d.s.has(w) || d.c.has(w);
      const cover = qw.filter(hit).length / (qw.length || 1), pair = [...qg].some(w => w.includes(' ') && hit(w));
      const rare = qw.some(w => w.length >= 5 && hit(w) && (DF[w] || 0) <= 3);   /* tên riêng hiếm */
      const ok = qw.length === 1 ? cover === 1 : (pair && cover >= 0.5) || (qw.length >= 3 && cover >= 0.75) || rare;
      return { a: d.a, s: ok ? s : 0 };
    }).filter(x => x.s >= 2.2).sort((x, y) => y.s - x.s || (y.a.date || '').localeCompare(x.a.date || '')).slice(0, n).map(x => x.a);
  };
  const artLinks = list => list.map(a => ({ href: a.url, title: a.title, meta: [a.sub || a.cm, fmt(a.date)].filter(Boolean).join(' · ') }));

  /* trả lời ở chế độ tra cứu: thứ tự ưu tiên chào hỏi → liên hệ → giới thiệu → bài mới → hỏi–đáp → thuật ngữ → chuyên mục → bài */
  const answer = (raw, D) => {
    const q = norm(raw), qw = words(raw), short = q.split(' ').length <= 4;
    const ARTS = D.articles || [];
    if (!q) return { text: 'Bạn gõ câu hỏi giúp mình nhé.' };
    /* RIÊNG WEB NÀY: "chương này nói gì?" → giới thiệu chương đang mở (tên + vài câu đầu) */
    const dd = /(chuong nay|bai nay|trang nay|phan nay|doan nay)/.test(q) && ARTS.find(a => a.url === trangNay());
    if (dd) return { text: ['Bạn đang đọc:', [dd.sub, dd.title].filter(Boolean).join(' · '), dd.sapo].filter(Boolean) };
    if (/^(xin chao|chao|hello|hi|hey|alo|chao ban)\b/.test(q) && short)
      return { text: 'Chào bạn! Mình có thể tìm bài viết theo chủ đề, giải thích thuật ngữ, chỉ đường tới các chuyên mục và cách liên hệ.' };
    if (/\b(cam on|thank|thanks|tks)\b/.test(q)) return { text: 'Không có gì! Bạn cần tìm thêm chủ đề nào cứ hỏi mình nhé.' };
    if (/(ban la ai|ban lam duoc gi|ban biet gi|chatbot|chat bot|ban la gi)/.test(q))
      return { text: ['Mình là trợ lý của website.', `Mình trả lời dựa trên nội dung đã đăng: ${ARTS.length} bài viết, thuật ngữ, các chuyên mục, kèm đường dẫn để bạn đọc tiếp.`] };
    if (/(lien he|email|e mail|fanpage|facebook|zalo|gop y|hop tac|so dien thoai|hotline|dia chi)/.test(q))
      return { text: 'Thông tin liên hệ: ' + D.contact, links: D.contact_link ? [{ href: D.contact_link, title: 'Trang liên hệ', meta: '' }] : [] };
    if (/(gioi thieu|web nay|trang nay|website nay|muc dich|ai lam|ai thuc hien)/.test(q)) return { text: D.about };
    const byDate = () => ARTS.slice().sort((x, y) => (y.date || '').localeCompare(x.date || ''));
    if (/(moi nhat|bai moi|tin moi|vua dang|gan day)/.test(q)) return { text: 'Đây là các bài mới nhất:', links: artLinks(byDate().slice(0, 3)) };
    if (/(noi bat|hot|doc nhieu|tieu bieu)/.test(q) && short) return { text: 'Các bài nổi bật:', links: artLinks(byDate().filter(a => a.hot).slice(0, 4)) };
    const qs = new Set(qw);
    let best = null, top = 0;
    (D.qa || []).forEach(([k, a]) => { const kw = words(k), s = kw.filter(x => qs.has(x)).length / (kw.length || 1); if (s > top) { top = s; best = [k, a]; } });
    const defQ = /(la gi|nghia la|khai niem|dinh nghia|khac nhau|giong nhau|dung de|dung lam gi|hieu the nao|la sao)/.test(q);
    const terms = (D.terms || []).filter(([name, alias]) => has(q, norm(name)) || ((defQ || short) && alias && has(q, norm(alias))));
    const termText = () => terms.slice(0, 3).map(([name, alias, def]) => `${name}${alias ? ` (${alias.toLowerCase()})` : ''}: ${def}`);
    const rel = search(raw);
    if (top >= 0.6) return { text: best[1], links: artLinks(rel.slice(0, 2)), note: rel.length ? 'Đọc thêm:' : '' };
    if (terms.length && (defQ || short || terms.length > 1)) return { text: termText(), links: artLinks(rel.slice(0, 2)) };
    const sec = (D.sections || []).filter(s => (s.k || []).some(k => has(q, norm(k))) || has(q, norm(s.name)));
    const secAns = () => ({ text: sec.slice(0, 2).map(s => `${s.name}: ${s.d}`), links: sec.slice(0, 2).map(s => ({ href: s.href, title: `Mở ${s.name}`, meta: 'Chuyên mục' })) });
    if (sec.length && (short || /(o dau|chuyen muc|muc nao|trang nao|xem o|co gi)/.test(q))) return secAns();
    if (rel.length) return { text: rel.length > 1 ? `Mình tìm thấy ${rel.length} bài liên quan:` : 'Mình tìm thấy một bài liên quan:', links: artLinks(rel) };
    if (terms.length) return { text: termText() };
    if (sec.length) return secAns();
    return { text: ['Mình chưa tìm thấy nội dung phù hợp cho câu này.', 'Bạn thử hỏi ngắn hơn theo từ khóa hoặc chọn một gợi ý bên dưới nhé.'] };
  };

  /* ---------------------------------------------------------------- dựng tin nhắn (chỉ dùng textContent: không chèn HTML) */
  const bubble = (who, khongDich) => { const m = document.createElement('div'); m.className = 'cb-msg ' + who; if (khongDich) m.setAttribute('translate', 'no'); log.appendChild(m); return m; };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const say = (text, who, khongDich) => { const m = bubble(who, khongDich); m.textContent = text; scroll(); return m; };
  const linkList = (m, links, note, ngoai) => {
    if (!links.length) return;
    if (note) { const p = document.createElement('p'); p.className = 'cb-note'; p.textContent = note; m.appendChild(p); }
    const ul = document.createElement('ul'); ul.className = 'cb-links';
    links.forEach(l => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = l.href; a.textContent = l.title;
      if (ngoai) { a.target = '_blank'; a.rel = 'noopener'; }
      li.appendChild(a);
      if (l.meta) { const s = document.createElement('small'); s.textContent = l.meta; li.appendChild(s); }
      ul.appendChild(li);
    });
    m.appendChild(ul);
  };
  const reply = ({ text = [], links = [], note = '' }) => {
    const m = bubble('bot');
    [].concat(text).forEach(t => { const p = document.createElement('p'); p.textContent = t; m.appendChild(p); });
    linkList(m, links, note);
    scroll();
  };
  /* câu trả lời của AI: chữ thuần → đoạn, gạch đầu dòng ("- ", "• ", "1. ") và **chữ đậm** */
  const rich = (m, text) => {
    let list = null;
    const inline = (el, line) => line.split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) { const b = document.createElement('strong'); b.textContent = part.slice(2, -2); el.appendChild(b); }
      else if (part) el.appendChild(document.createTextNode(part.replace(/\*\*/g, '')));
    });
    String(text).split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(l => {
      const li = l.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
      if (li) {
        if (!list) { list = document.createElement('ul'); list.className = 'cb-ul'; m.appendChild(list); }
        const x = document.createElement('li'); inline(x, li[1]); list.appendChild(x);
      } else { list = null; const p = document.createElement('p'); inline(p, l); m.appendChild(p); }
    });
  };

  /* ---------------------------------------------------------------- gọi AI */
  /* RIÊNG WEB NÀY: tên tệp trang đang mở (c5.html…) gửi kèm để AI hiểu "chương này" */
  const trangNay = () => CF.trang || decodeURIComponent(location.pathname.split('/').pop() || '') || 'index.html';
  /* RIÊNG WEB NÀY: giữ hội thoại khi chuyển sang chương khác trong cùng phiên (sessionStorage; đóng tab là xóa) */
  const KHOA_LUU = 'cb-hoi-thoai';
  const docLuu = () => { try { const v = JSON.parse(sessionStorage.getItem(KHOA_LUU)); return v && Array.isArray(v.ds) ? v : { ds: [], ls: [] }; } catch (e) { return { ds: [], ls: [] }; } };
  const LUU = docLuu();
  const luu = muc => { if (muc) LUU.ds.push(muc); LUU.ds = LUU.ds.slice(-40); LUU.ls = history.slice(-12); try { sessionStorage.setItem(KHOA_LUU, JSON.stringify(LUU)); } catch (e) { } };
  const history = (LUU.ls || []).filter(m => m && typeof m.content === 'string');
  /* AI tắt tạm trong phiên khi máy chủ báo chưa cấu hình / không có /api; hết lượt thì nghỉ 1 phút */
  let aiOffUntil = +(sessionStorage.getItem('cb-ai-off') || 0);
  const aiOff = ms => { aiOffUntil = Date.now() + ms; try { sessionStorage.setItem('cb-ai-off', String(aiOffUntil)); } catch (e) { } };
  const ngonNgu = () => { try { return (window.siteI18n && window.siteI18n.lang) || localStorage.getItem(CF.khoaNgonNgu) || 'vi'; } catch (e) { return 'vi'; } };
  const askAI = async q => {
    if (Date.now() < aiOffUntil || location.protocol === 'file:') return null;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 28000);
    try {
      const r = await fetch(CF.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, history: history.slice(-6), lang: ngonNgu(), trang: trangNay() }), signal: ctl.signal });
      const out = await r.json().catch(() => null);
      if (r.ok && out && out.reply) return out;
      if (r.status === 404 || r.status === 405 || r.status === 501 || (out && out.error === 'sai-nguon')) aiOff(6 * 3600e3);   /* không có /api */
      else if (out && (out.error === 'chua-cau-hinh' || out.error === 'khoa-sai')) aiOff(5 * 60e3);   /* vừa thêm khóa thì vài phút sau dùng được */
      else if (out && (out.error === 'het-luot' || out.error === 'qua-nhanh')) aiOff(60e3);
      return null;
    } catch (e) { return null; } finally { clearTimeout(timer); }
  };

  /* câu trả lời của AI: chữ AI đã đúng ngôn ngữ người xem chọn → translate="no" để i18n.js không dịch lại; ghi chú, tên bài vẫn được dịch */
  const veAI = ai => {
    const m = bubble('bot ai'), body = document.createElement('div');
    body.setAttribute('translate', 'no'); m.appendChild(body);
    rich(body, ai.reply);
    linkList(m, (ai.links || []).filter(l => l && l.url).map(l => ({ href: l.url, title: l.title, meta: l.meta })), 'Bài liên quan trên website:');
    const srcs = (ai.sources || []).filter(x => x && /^https:\/\/vi\.wikipedia\.org\//.test(x.url)).slice(0, 2);
    linkList(m, srcs.map(x => ({ href: x.url, title: x.title, meta: 'Wikipedia tiếng Việt' })), 'Nguồn tham khảo:', true);
    const n = document.createElement('p'); n.className = 'cb-note cb-aitag'; n.textContent = CF.nhanAI; m.appendChild(n);
    scroll();
  };

  let busy = false;
  const ask = async q => {
    q = String(q || '').trim(); if (!q || busy) return;
    busy = true; say(q, 'me', true); luu({ k: 'me', t: q });
    const typing = bubble('bot typing'); typing.setAttribute('aria-label', 'Đang trả lời'); typing.innerHTML = '<i></i><i></i><i></i>'; scroll();
    const t0 = performance.now();
    const ai = await askAI(q);
    if (ai) {
      typing.remove();
      veAI(ai);
      history.push({ role: 'user', content: q }, { role: 'assistant', content: ai.reply.slice(0, 800) });
      luu({ k: 'ai', ai: { reply: ai.reply, links: ai.links || [], sources: ai.sources || [] } });
      busy = false; return;
    }
    const D = await napDuLieu();
    if (!DOCS) chiMuc(D.articles || []);
    const wait = (calm ? 150 : 450 + Math.min(650, q.length * 12)) - (performance.now() - t0);   /* chờ chút cho tự nhiên */
    setTimeout(() => { typing.remove(); const a = answer(q, D); reply(a); luu({ k: 'bot', a }); busy = false; }, Math.max(0, wait));
  };

  /* ---------------------------------------------------------------- mở / đóng */
  say(CF.loiChao, 'bot');
  /* vẽ lại hội thoại đã có trong phiên (từ chương trước) */
  LUU.ds.forEach(x => { if (x.k === 'me') say(x.t, 'me', true); else if (x.k === 'ai' && x.ai && x.ai.reply) veAI(x.ai); else if (x.k === 'bot' && x.a) reply(x.a); });
  napDuLieu().then(D => {
    [...(D.qa || []).map(([k]) => k), ...CF.goiYThem].slice(0, 8).forEach(k => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.addEventListener('click', () => ask(k)); sugg.appendChild(b);
    });
  });
  $('form', box).addEventListener('submit', e => { e.preventDefault(); ask(input.value); input.value = ''; });
  let opener = null;
  const mo = from => { opener = from || document.activeElement; box.hidden = false; $$('[data-chat]').forEach(b => b.setAttribute('aria-expanded', 'true')); input.focus(); };
  const dong = () => { box.hidden = true; $$('[data-chat]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (opener && opener.focus) opener.focus(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-chat]');
    if (b) { e.preventDefault(); box.hidden ? mo(b) : dong(); }
  });
  $('[data-chat-close]', box).addEventListener('click', dong);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') dong(); });
  window.siteChat = { mo: (q, from) => { mo(from); if (q && String(q).trim()) ask(String(q).trim()); }, dong, ask };
})();
