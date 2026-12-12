/* Xuất bản số Việt Nam – tương tác chung. Mỗi đoạn chỉ chạy khi trang có phần tử tương ứng. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Thông báo ngắn cuối màn hình */
let toastTimer;
function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('on'), 3200);
}
/* Nút chờ bổ sung: tìm kiếm, ngôn ngữ, mạng xã hội, Chatbox AI */
$$('[data-soon]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); toast(b.dataset.soon); }));

/* Logo nền tảng: có tệp thì thay biểu tượng, chưa có thì giữ biểu tượng */
$$('.plat .art img').forEach(img => {
  const ok = () => { img.hidden = false; img.parentElement.classList.add('has-logo'); };
  img.addEventListener('load', ok);
  img.addEventListener('error', () => { img.hidden = true; });
  if (img.complete && img.naturalWidth) ok();
});

/* Nút nổi: chỉ hiện sau khi cuộn qua khối video / đầu trang; có nút về đầu trang */
const fab = $('#fab');
if (fab) {
  const gate = $('.hero .reel') || $('.band') || $('.hero');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tick = false;
  const sync = () => {
    tick = false;
    const on = gate ? gate.getBoundingClientRect().bottom < 0 : scrollY > 400;
    fab.classList.toggle('on', on);
    fab.inert = !on;
  };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(sync); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  sync();
  $('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));
}

/* Sao chép đường dẫn trang đang xem */
function copyByHand(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  area.remove();
  return ok;
}
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const link = location.href;
  let ok = false;
  try { await navigator.clipboard.writeText(link); ok = true; } catch (e) { ok = copyByHand(link); }
  toast(ok ? 'Đã sao chép đường dẫn' : 'Chưa sao chép được. Đường dẫn: ' + link);
}));

/* Thanh điều hướng: nhớ chiều cao để cuộn tới mục không bị che, đưa mục đang mở vào tầm nhìn */
const navbar = $('.navbar');
const sizeHead = () => document.documentElement.style.setProperty('--head', navbar.offsetHeight + 'px');
sizeHead();
addEventListener('resize', sizeHead);
const current = $('.navrow nav [aria-current=page]');
if (current) {
  const nav = current.parentElement;
  nav.scrollLeft = current.offsetLeft - nav.offsetLeft - 40;
}

/* Hoạt cảnh mở đầu (chỉ ở trang chủ) */
const intro = $('#intro');
if (intro) {
  let timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const finish = () => {
    clear();
    intro.classList.add('out');
    timers.push(setTimeout(() => intro.classList.add('gone'), 650));
    document.documentElement.style.overflow = '';
    document.dispatchEvent(new Event('intro-done'));
  };
  const play = () => {
    clear();
    intro.classList.add('gone');
    intro.classList.remove('out', 'grow');
    void intro.offsetWidth;
    intro.classList.remove('gone');
    document.documentElement.style.overflow = 'hidden';
    timers.push(setTimeout(() => intro.classList.add('grow'), 3150));   /* trang lật cuối chạm gáy ở 3,04 giây */
    timers.push(setTimeout(finish, 4000));
  };
  $('#skip').addEventListener('click', finish);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !intro.classList.contains('gone')) finish(); });
  $('#replay').addEventListener('click', () => { scrollTo({ top: 0, behavior: 'instant' }); play(); });
  if (!intro.classList.contains('gone')) {
    play();
    try { sessionStorage.setItem('xbs-intro', '1'); } catch (e) {}
  }
}

/* Vòng icon quanh điện thoại */
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
function orbit(el, names, radius) {
  if (!el) return;
  el.innerHTML = names.map((n, i) =>
    `<div class="sat" style="--a:${i * 360 / names.length}deg;--r:${radius}px"><span>${n === 'EPUB' ? n : icon(n)}</span></div>`).join('');
}
orbit($('#ringA'), ['EPUB', 'head', 'shield', 'code', 'cloud', 'chip'], 265);
orbit($('#ringB'), ['book', 'users', 'pen'], 195);
$$('.eq').forEach(e => e.innerHTML = Array.from({ length: +e.dataset.n }, (_, i) =>
  `<i style="animation-delay:-${(i * 173 % 800) / 1000}s"></i>`).join(''));

/* Video: điền đường dẫn tệp vào data-video="assets/ten-video.mp4" để phát tại chỗ */
$$('.reel').forEach(reel => {
  const button = $('.playline', reel);
  button.addEventListener('click', () => {
    const file = reel.dataset.video;
    if (!file) { toast('Video sẽ được cập nhật'); return; }
    const video = document.createElement('video');
    video.src = file;
    video.controls = true;
    video.playsInline = true;
    const kids = [...reel.childNodes];
    video.addEventListener('error', () => { reel.replaceChildren(...kids); toast('Chưa tải được video. Kiểm tra lại tệp ' + file); });
    reel.replaceChildren(video);
    video.play().catch(() => {});
  });
});

/* Chatbox AI (yêu cầu 9/12): hỏi gì cũng trả lời như AI thật. Câu hỏi gửi tới hàm máy chủ /api/chat (SITE/api/chat.js,
   chạy trên Vercel): hàm tìm đoạn liên quan trong các bài của web rồi hỏi mô hình AI của Groq, trả lời kèm bài liên quan.
   Khi hàm chưa có khóa GROQ_API_KEY, hết lượt miễn phí, mất mạng hoặc đang xem bản chạy trên máy (không có /api) thì
   chatbox tự quay về CHẾ ĐỘ TRA CỨU của đợt 8/12: tra ngay trong nội dung đã đăng – bộ hỏi–đáp soạn sẵn, thuật ngữ
   (window.XBS_TERMS), các bài (window.XBS_ARTICLES), các chuyên mục và trang Chúng tôi – kèm đường dẫn để đọc tiếp. */
const chat = $('#chatbox');
if (chat) {
  const qa = JSON.parse(chat.dataset.qa), log = $('.log', chat), sugg = $('.sugg', chat), input = $('input', chat);
  const ARTS = window.XBS_ARTICLES || [], TERMS = window.XBS_TERMS || [];
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  /* từ hỏi, từ nối bỏ qua khi tìm (không đưa vào những chữ trùng nghĩa khi bỏ dấu như hoi = hỏi/hội, ban = bạn/bản, nha = nhé/nhà) */
  const STOP = new Set(('la gi cua va cac nhung the nao co khong cho voi ve mot nhu trong tren duoc toi minh hay nay do nhieu lam nhe oi vay khi nhat ' +
    'hon ra den theo boi neu muon biet can giup xin cam on chua roi gium nhi kia ay em cau hien hoac tim xem bai bi').split(' '));
  const words = s => norm(s).split(' ').filter(w => w && (w.length > 1 || /\d/.test(w)) && !STOP.has(w));
  const grams = ws => { const g = new Set(ws); for (let i = 0; i + 1 < ws.length; i++) g.add(ws[i] + ' ' + ws[i + 1]); return g; };
  const has = (q, phrase) => ` ${q} `.includes(` ${phrase} `);
  const fmt = a => a.date.split('-').reverse().join('/');

  /* chỉ mục 65 bài: từ và cặp từ của tiêu đề, hashtag, tiểu mục, sapo; trọng số theo độ hiếm của từ */
  const DOCS = ARTS.filter(a => a.file).map(a => ({
    a, t: grams(words(a.title)), g: grams(words(a.tags.join(' . '))), s: grams(words(a.sapo)), c: grams(words(`${a.cm} ${a.sub || ''}`))
  }));
  const DF = {};
  DOCS.forEach(d => new Set([...d.t, ...d.g, ...d.s, ...d.c]).forEach(w => { DF[w] = (DF[w] || 0) + 1; }));
  const idf = w => Math.log(1 + DOCS.length / (DF[w] || DOCS.length));
  const search = (q, n = 3) => {
    const qw = [...new Set(words(q))], qg = grams(qw);
    return DOCS.map(d => {
      let s = 0;
      qg.forEach(w => { const k = (w.includes(' ') ? 2 : 1) * idf(w); s += k * (3 * d.t.has(w) + 2 * d.g.has(w) + d.s.has(w) + d.c.has(w)); });
      /* bài phải chứa ít nhất một nửa số từ khóa của câu hỏi (tránh khớp lẻ một từ như "gia" trong "độc giả") */
      const hit = w => d.t.has(w) || d.g.has(w) || d.s.has(w) || d.c.has(w);
      const cover = qw.filter(hit).length / (qw.length || 1), pair = [...qg].some(w => w.includes(' ') && hit(w));
      /* 1 từ: phải có từ đó; nhiều từ: phải khớp nguyên một cụm 2 từ ("thời tiết" không khớp "thời đại" + "chi tiết") */
      const rare = qw.some(w => w.length >= 5 && hit(w) && (DF[w] || 0) <= 3);   /* tên riêng hiếm: BookTok, Kindle, ViLIB… */
      const ok = qw.length === 1 ? cover === 1 : (pair && cover >= 0.5) || (qw.length >= 3 && cover >= 0.75) || rare;
      return { a: d.a, s: ok ? s : 0 };
    }).filter(x => x.s >= 2.2).sort((x, y) => y.s - x.s || (y.a.date + y.a.time).localeCompare(x.a.date + x.a.time)).slice(0, n).map(x => x.a);
  };
  const newest = n => ARTS.filter(a => a.file).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).slice(0, n);

  /* chuyên mục và trang của web (mô tả lấy từ chính các trang đó) */
  const SECTIONS = [
    { k: ['tin tuc', 'thoi su'], name: 'Tin tức', href: 'tin-tuc.html', d: 'Thời sự và hoạt động của ngành xuất bản trong không gian số.' },
    { k: ['mang luoi', 'lien ket', 'he sinh thai'], name: 'Mạng lưới liên kết', href: 'mang-luoi-lien-ket.html', d: 'Năm tiểu mục nối với nhau như các mắt xích của hệ sinh thái xuất bản số: Tổng quan và chuỗi giá trị; Nhà xuất bản – Nền tảng; Công nghệ & Bản quyền; Truyền thông & Cộng đồng; Giáo dục, Thư viện & Thị trường mở rộng.' },
    { k: ['tieu diem', 'goc nhin'], name: 'Tiêu điểm & Góc nhìn', href: 'tieu-diem-goc-nhin.html', d: 'Những vấn đề nóng của xuất bản số và góc nhìn của người trong nghề, chia thành Thách thức và Xu hướng và Giải pháp.' },
    { k: ['phap ly', 'luat', 'chinh sach', 'van ban', 'nghi dinh', 'thong tu'], name: 'Pháp lý', href: 'phap-ly.html', d: 'Chính sách, văn bản pháp luật và công tác quản lý nhà nước đối với hoạt động xuất bản trong môi trường số.' },
    { k: ['multimedia', 'video', 'phong su', 'da phuong tien'], name: 'Multimedia', href: 'multimedia.html', d: 'Nhìn, nghe và khám phá những chuyển động của ngành xuất bản trong không gian số: video, phóng sự, hành trình một cuốn sách số và mục Giải mã xuất bản số.' },
    { k: ['hashtag', 'chu de', 'tu khoa'], name: 'Hashtag', href: 'hashtag.html', d: 'Mọi bài trên chuyên trang được gắn hashtag; bấm một hashtag để xem các bài cùng chủ đề.' },
    { k: ['cms', 'quan tri', 'admin'], name: 'CMS (bản mô phỏng)', href: 'admin/index.html', d: 'Hệ thống quản trị nội dung mô phỏng của chuyên trang: kho bài, hàng chờ biên tập, phê duyệt, SEO.' }
  ];
  const ABOUT = 'Xuất bản số Việt Nam ghi lại nhịp chuyển mình của ngành xuất bản trong kỷ nguyên số qua lăng kính kết nối hệ sinh thái. Chuyên trang là sản phẩm học thuật mô phỏng, dành cho sinh viên, cộng đồng người làm sách và độc giả quan tâm tới diện mạo mới của xuất bản Việt Nam.';

  /* dựng tin nhắn: đoạn chữ + danh sách liên kết (không chèn HTML từ chữ người dùng gõ) */
  const bubble = who => { const m = document.createElement('div'); m.className = 'msg ' + who; log.appendChild(m); return m; };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const say = (text, who) => { const m = bubble(who); m.textContent = text; scroll(); return m; };
  const reply = ({ text = [], links = [], note = '' }) => {
    const m = bubble('bot');
    [].concat(text).forEach(t => { const p = document.createElement('p'); p.textContent = t; m.appendChild(p); });
    if (links.length) {
      const ul = document.createElement('ul'); ul.className = 'clinks';
      links.forEach(l => {
        const li = document.createElement('li'), a = document.createElement('a');
        a.href = l.href; a.textContent = l.title;
        li.appendChild(a);
        if (l.meta) { const s = document.createElement('small'); s.textContent = l.meta; li.appendChild(s); }
        ul.appendChild(li);
      });
      m.appendChild(ul);
    }
    if (note) { const p = document.createElement('p'); p.className = 'cnote'; p.textContent = note; m.appendChild(p); }
    scroll();
  };
  const artLinks = list => list.map(a => ({ href: a.file, title: a.title, meta: `${a.sub || a.cm} · ${fmt(a)}` }));

  const answer = raw => {
    const q = norm(raw), qw = words(raw);
    const short = q.split(' ').length <= 4;
    if (!q) return { text: 'Bạn gõ câu hỏi giúp mình nhé.' };
    /* chào hỏi, cảm ơn, giới thiệu chatbox */
    if (/^(xin chao|chao|hello|hi|hey|alo|chao ban)\b/.test(q) && short)
      return { text: 'Chào bạn! Mình có thể giải thích thuật ngữ xuất bản số, tìm bài viết theo chủ đề, chỉ đường tới các chuyên mục và cách liên hệ ban biên tập.' };
    if (/\b(cam on|thank|thanks|tks)\b/.test(q))
      return { text: 'Không có gì! Bạn cần tìm thêm chủ đề nào cứ hỏi mình nhé.' };
    if (/(ban la ai|ban lam duoc gi|ban biet gi|chatbot|chat bot|ban la gi)/.test(q))
      return { text: ['Mình là trợ lý của chuyên trang Xuất bản số Việt Nam.', `Mình trả lời dựa trên nội dung đã đăng trên web: thuật ngữ, ${ARTS.length} bài viết, các chuyên mục và thông tin của ban biên tập, kèm đường dẫn để bạn đọc tiếp.`] };
    /* liên hệ, góp ý */
    if (/(lien he|email|e mail|fanpage|facebook|zalo|gop y|dinh chinh|hop tac|so dien thoai|hotline|gui tu lieu)/.test(q))
      return { text: ['Ban biên tập Xuất bản số Việt Nam: email xuatbansovietnam@gmail.com · điện thoại (024) 3754 0000 · địa chỉ 36 Xuân Thuỷ, Cầu Giấy, Hà Nội.', 'Bạn cũng có thể gửi góp ý, đề nghị đính chính, chia sẻ tư liệu hoặc đề xuất hợp tác qua mẫu liên hệ ở trang Chúng tôi.'], links: [{ href: 'about-us.html#lien-he', title: 'Liên hệ ban biên tập', meta: 'Trang Chúng tôi' }] };
    /* giới thiệu chuyên trang, ban biên tập */
    if (/(chung toi|ban bien tap|ai thuc hien|nhom thuc hien|web nay|trang nay|website nay|xbsvn|gioi thieu|muc dich|ton chi)/.test(q))
      return { text: ABOUT, links: [{ href: 'about-us.html', title: 'Về chúng tôi', meta: 'Giới thiệu, ban biên tập, nguồn tư liệu' }] };
    /* bài mới, bài nổi bật, video */
    if (/(moi nhat|bai moi|tin moi|vua dang|gan day)/.test(q))
      return { text: 'Đây là các bài mới nhất trên chuyên trang:', links: artLinks(newest(3)) };
    if (/(noi bat|hot|doc nhieu|dang chu y|tieu bieu)/.test(q) && short)
      return { text: 'Các bài nổi bật của từng chuyên mục:', links: artLinks(ARTS.filter(a => a.hot && a.file).sort((x, y) => (y.date).localeCompare(x.date)).slice(0, 4)) };
    /* thuật ngữ: bộ hỏi–đáp soạn sẵn, rồi bảng thuật ngữ */
    const qs = new Set(qw);
    let best = null, top = 0;
    qa.forEach(([k, a]) => { const kw = words(k), s = kw.filter(x => qs.has(x)).length / (kw.length || 1); if (s > top) { top = s; best = [k, a]; } });
    const defQ = /(la gi|nghia la|khai niem|dinh nghia|khac nhau|giong nhau|dung de|dung lam gi|hieu the nao|la sao)/.test(q);
    const terms = TERMS.filter(([name, alias]) => has(q, norm(name)) || ((defQ || short) && alias && has(q, norm(alias))));
    const rel = search(raw);
    if (top >= 0.6) return { text: best[1], links: artLinks(rel.slice(0, 2)), note: rel.length ? 'Đọc thêm trên chuyên trang:' : '' };
    if (terms.length && (defQ || short || terms.length > 1))
      return { text: terms.slice(0, 3).map(([name, alias, def]) => `${name}${alias ? ` (${alias.toLowerCase()})` : ''}: ${def}`), links: artLinks(rel.slice(0, 2)) };
    /* chuyên mục */
    const sec = SECTIONS.filter(s => s.k.some(k => has(q, k)));
    if (sec.length && (short || /(o dau|chuyen muc|muc nao|trang nao|xem o|co gi)/.test(q)))
      return { text: sec.slice(0, 2).map(s => `${s.name}: ${s.d}`), links: sec.slice(0, 2).map(s => ({ href: s.href, title: `Mở ${s.name}`, meta: 'Chuyên mục' })) };
    /* tìm trong 65 bài */
    if (rel.length)
      return { text: rel.length > 1 ? `Mình tìm thấy ${rel.length} bài liên quan trên chuyên trang:` : 'Mình tìm thấy một bài liên quan trên chuyên trang:', links: artLinks(rel) };
    if (terms.length)
      return { text: terms.slice(0, 3).map(([name, alias, def]) => `${name}${alias ? ` (${alias.toLowerCase()})` : ''}: ${def}`) };
    if (sec.length)
      return { text: sec.slice(0, 2).map(s => `${s.name}: ${s.d}`), links: sec.slice(0, 2).map(s => ({ href: s.href, title: `Mở ${s.name}`, meta: 'Chuyên mục' })) };
    return {
      text: ['Mình chưa tìm thấy nội dung phù hợp trên chuyên trang cho câu này.', 'Bạn thử hỏi ngắn hơn theo từ khóa (ví dụ: sách nói, bản quyền, EPUB, thư viện số) hoặc chọn một gợi ý bên dưới nhé.'],
      links: [{ href: 'hashtag.html', title: 'Xem bài theo hashtag', meta: 'Mọi chủ đề trên chuyên trang' }]
    };
  };

  /* câu trả lời của AI: chữ thuần, dựng bằng DOM (không chèn HTML). Hỗ trợ gạch đầu dòng "- ", "• ", "1. " và **chữ đậm** */
  const rich = (m, text) => {
    let list = null;
    const inline = (el, line) => line.split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) { const b = document.createElement('strong'); b.textContent = part.slice(2, -2); el.appendChild(b); }
      else if (part) el.appendChild(document.createTextNode(part.replace(/\*\*/g, '')));
    });
    String(text).split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(l => {
      const li = l.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
      if (li) {
        if (!list) { list = document.createElement('ul'); list.className = 'cbul'; m.appendChild(list); }
        const x = document.createElement('li'); inline(x, li[1]); list.appendChild(x);
      } else { list = null; const p = document.createElement('p'); inline(p, l); m.appendChild(p); }
    });
  };
  const byId = id => ARTS.find(a => a.id === id);
  const history = [];
  /* AI tắt trong phiên này khi máy chủ báo chưa cấu hình / không có /api (bản xem trên máy); hết lượt thì nghỉ 1 phút */
  let aiOffUntil = +(sessionStorage.getItem('xbs-ai-off') || 0);
  const aiOff = ms => { aiOffUntil = Date.now() + ms; try { sessionStorage.setItem('xbs-ai-off', String(aiOffUntil)); } catch (e) {} };
  const askAI = async q => {
    if (Date.now() < aiOffUntil || location.protocol === 'file:') return null;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, history: history.slice(-6) }), signal: ctl.signal });
      const out = await r.json().catch(() => null);
      if (r.ok && out && out.reply) return out;
      if (r.status === 404 || r.status === 405 || (out && (out.error === 'chua-cau-hinh' || out.error === 'khoa-sai' || out.error === 'sai-nguon'))) aiOff(6 * 3600e3);
      else if (out && (out.error === 'het-luot' || out.error === 'qua-nhanh')) aiOff(60e3);
      return null;
    } catch (e) { return null; } finally { clearTimeout(timer); }
  };

  let busy = false;
  const ask = async q => {
    q = q.trim(); if (!q || busy) return;
    busy = true; say(q, 'me');
    const typing = bubble('bot typing'); typing.setAttribute('aria-label', 'Đang trả lời'); typing.innerHTML = '<i></i><i></i><i></i>'; scroll();
    const t0 = performance.now();
    const ai = await askAI(q);
    if (ai) {
      typing.remove();
      const m = bubble('bot ai');
      rich(m, ai.reply);
      const links = (ai.links || []).map(byId).filter(Boolean);
      if (links.length) {
        const p = document.createElement('p'); p.className = 'cnote'; p.textContent = 'Bài liên quan trên chuyên trang:'; m.appendChild(p);
        const ul = document.createElement('ul'); ul.className = 'clinks';
        artLinks(links).forEach(l => {
          const li = document.createElement('li'), a = document.createElement('a'); a.href = l.href; a.textContent = l.title; li.appendChild(a);
          const s2 = document.createElement('small'); s2.textContent = l.meta; li.appendChild(s2); ul.appendChild(li);
        });
        m.appendChild(ul);
      }
      const n = document.createElement('p'); n.className = 'cnote aitag'; n.textContent = 'Trả lời bởi AI – có thể chưa chính xác, bạn nên đối chiếu với bài viết.'; m.appendChild(n);
      history.push({ role: 'user', content: q }, { role: 'assistant', content: ai.reply.slice(0, 800) });
      scroll(); busy = false; return;
    }
    /* chế độ tra cứu */
    const wait = (calm ? 150 : 450 + Math.min(650, q.length * 12)) - (performance.now() - t0);
    setTimeout(() => { typing.remove(); reply(answer(q)); busy = false; }, Math.max(0, wait));
  };
  say('Xin chào! Mình là trợ lý của chuyên trang Xuất bản số Việt Nam. Bạn cứ hỏi về xuất bản số, sách điện tử, sách nói, bản quyền, các bài viết trên web… hay bất cứ điều gì bạn muốn nhé.', 'bot');
  [...qa.map(([k]) => k), 'Bài mới nhất là gì?', 'Liên hệ ban biên tập thế nào?'].forEach(k => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.addEventListener('click', () => ask(k)); sugg.appendChild(b);
  });
  $('form', chat).addEventListener('submit', e => { e.preventDefault(); ask(input.value); input.value = ''; });
  let opener = null;
  const open = (from) => { opener = from || null; chat.hidden = false; $$('[data-chat]').forEach(b => b.setAttribute('aria-expanded', 'true')); input.focus(); };
  const close = () => { chat.hidden = true; $$('[data-chat]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (opener) opener.focus(); };
  $$('[data-chat]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); chat.hidden ? open(b) : close(); }));
  $('[data-chat-close]', chat).addEventListener('click', close);
  chat.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* Video giới thiệu ở trang chủ (yêu cầu 8/12): tự phát MỘT lần khi vào web (tắt tiếng theo quy định trình duyệt) rồi dừng
   cho đỡ rối mắt. Không dùng thanh điều khiển dài của trình duyệt: khi đang phát chỉ có 2 nút nhỏ (tạm dừng/phát, bật/tắt
   tiếng); phát xong (hoặc trình duyệt chặn tự phát) thì hiện nút lớn "Xem lại" / "Xem video" ở giữa. */
$$('.reel[data-autoplay]').forEach(reel => {
  let started = false;
  const svgIc = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = {
    play: 'M7 4.5v15l13-7.5z',
    pause: 'M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z',
    mute: 'M4 9h4l5-4.5v15L8 15H4zM16 9.5l5 5M21 9.5l-5 5',
    sound: 'M4 9h4l5-4.5v15L8 15H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12'
  };
  const btn = (cls, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.title = label; return b; };
  const start = () => {
    if (started || !$('.playline', reel)) return; started = true;
    const video = document.createElement('video');
    video.src = reel.dataset.video;
    video.muted = true; video.autoplay = true; video.playsInline = true; video.preload = 'auto';
    const bar = document.createElement('div'); bar.className = 'vctl';
    const pp = btn('vbtn', 'Tạm dừng video'), snd = btn('vbtn', 'Bật tiếng');
    bar.append(pp, snd);
    const again = btn('vagain', 'Xem lại video'); again.hidden = true;
    const kids = [...reel.childNodes];
    const draw = () => {
      pp.innerHTML = svgIc(video.paused ? IC.play : IC.pause);
      pp.setAttribute('aria-label', video.paused ? 'Phát video' : 'Tạm dừng video'); pp.title = pp.getAttribute('aria-label');
      snd.innerHTML = svgIc(video.muted ? IC.mute : IC.sound);
      snd.setAttribute('aria-label', video.muted ? 'Bật tiếng' : 'Tắt tiếng'); snd.title = snd.getAttribute('aria-label');
    };
    const showAgain = text => {
      again.innerHTML = `<span class="pill">${svgIc(IC.play)}</span><span>${text}</span>`;
      again.setAttribute('aria-label', text); again.hidden = false; reel.classList.add('ended');
    };
    pp.addEventListener('click', () => { video.paused ? video.play().catch(() => {}) : video.pause(); });
    snd.addEventListener('click', () => { video.muted = !video.muted; draw(); });
    again.addEventListener('click', () => {
      if (video.ended) video.currentTime = 0;
      again.hidden = true; reel.classList.remove('ended');
      video.play().catch(() => {});
    });
    video.addEventListener('play', () => { again.hidden = true; reel.classList.remove('ended'); draw(); });
    video.addEventListener('pause', draw);
    video.addEventListener('ended', () => { draw(); showAgain('Xem lại'); });
    video.addEventListener('error', () => reel.replaceChildren(...kids));
    reel.replaceChildren(video, bar, again);
    draw();
    video.play().catch(() => { draw(); showAgain('Xem video'); });
  };
  if (!intro || intro.classList.contains('gone')) start();
  else document.addEventListener('intro-done', start, { once: true });
});

/* Mạng lưới kết nối: chọn một cặp liên kết để mở thẻ tóm tắt */
const pairs = $$('.pair');
if (pairs.length) {
  const nodes = $$('.vnode'), spokes = $$('.spoke');
  const choose = (i, reveal) => {
    const wasOpen = pairs[i].classList.contains('open');
    pairs.forEach((p, j) => {
      const on = i === j && !wasOpen;
      p.classList.toggle('open', on);
      $('button', p).setAttribute('aria-expanded', on);
      $('.more', p).hidden = !on;
      nodes[j].classList.toggle('on', on);
      nodes[j].setAttribute('aria-pressed', on);
      spokes[j].classList.toggle('on', on);
    });
    if (reveal && !wasOpen) pairs[i].scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
  };
  pairs.forEach((p, i) => $('button', p).addEventListener('click', () => choose(i)));
  nodes.forEach((n, i) => {
    n.addEventListener('click', () => choose(i, true));
    n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i, true); } });
  });
}

/* Vòng thẻ nền tảng */
const box = $('.flowbox');
if (box) {
  const cards = $$('.plat', box), dots = $$('.dots button');
  const count = cards.length;
  let now = 0;
  const show = i => {
    now = (i + count) % count;
    cards.forEach((card, j) => {
      let pos = (j - now + count) % count;
      if (pos > count / 2) pos -= count;
      card.style.setProperty('--pos', pos);
      card.style.setProperty('--abs', Math.abs(pos));
      card.classList.toggle('now', pos === 0);
      $('a', card).tabIndex = pos === 0 ? 0 : -1;
      card.setAttribute('aria-hidden', pos !== 0);
    });
    dots.forEach((d, j) => d.setAttribute('aria-current', j === now));
  };
  cards.forEach((card, j) => card.addEventListener('click', e => { if (j !== now) { e.preventDefault(); show(j); } }));
  dots.forEach((d, j) => d.addEventListener('click', () => show(j)));
  $('#prev').addEventListener('click', () => show(now - 1));
  $('#next').addEventListener('click', () => show(now + 1));
  $('.platforms').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(now - 1);
    if (e.key === 'ArrowRight') show(now + 1);
  });
  let startX = null;
  box.addEventListener('pointerdown', e => startX = e.clientX);
  box.addEventListener('pointerup', e => {
    if (startX !== null && Math.abs(e.clientX - startX) > 50) show(now + (e.clientX < startX ? 1 : -1));
    startX = null;
  });
  show(0);
}

/* Số liệu: đếm tăng dần khi cuộn tới */
const figs = $('.figs');
if (figs) {
  const run = () => {
    figs.classList.add('seen');
    if (calm) return;
    const items = $$('[data-count]', figs).map(el => ({ el, end: +el.dataset.count, final: el.textContent }));
    const start = performance.now();
    const step = time => {
      const p = Math.min(1, (time - start) / 1500), k = 1 - Math.pow(1 - p, 3);
      items.forEach(({ el, end, final }) => {
        const value = Math.round(end * k).toLocaleString('vi-VN');
        el.textContent = p < 1 ? (el.dataset.before || '') + value + (el.dataset.after || '') : final;
      });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const watch = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { watch.disconnect(); run(); }
  }, { threshold: .3 });
  watch.observe(figs);
}

/* Lọc thuật ngữ */
const filter = $('.filter');
if (filter) {
  const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  filter.addEventListener('input', () => {
    const q = plain(filter.value.trim());
    let found = 0;
    $$('#termRows>div').forEach(row => {
      const ok = plain(row.textContent).includes(q);
      row.hidden = !ok;
      found += ok;
    });
    $('#noTerm').hidden = found > 0;
  });
}

/* ===== Trang tin bài: tiến độ đọc, mục lục, tin liên quan, bình luận… ===== */
if (document.body.classList.contains('article')) {
  const data = window.XBS_ARTICLES || [];
  const id = document.body.dataset.id;
  const cur = data.find(a => a.id === id);
  const art = $('.abody');
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const fmt = a => a.date.split('-').reverse().join('/');
  const icon = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<use href="#i-${name}"/>`; return s; };
  const byDateDesc = (a, b) => (b.date + b.time).localeCompare(a.date + a.time);

  /* Ảnh chưa có tệp: giữ khung giữ chỗ */
  $$('img[data-fb]').forEach(img => {
    const bad = () => { img.hidden = true; };
    img.addEventListener('error', bad);
    if (img.complete && !img.naturalWidth) bad();
  });

  /* Thời gian đọc ước tính (200 từ/phút) */
  const words = (art.innerText.match(/\S+/g) || []).length;
  const rt = $('[data-readtime] span');
  if (rt) rt.textContent = `Khoảng ${Math.max(1, Math.round(words / 200))} phút đọc`;

  /* Chia sẻ */
  const url = encodeURIComponent(location.href), ttl = encodeURIComponent(document.title);
  $$('[data-share="facebook"]').forEach(a => { a.href = `https://www.facebook.com/sharer/sharer.php?u=${url}`; });
  $$('[data-share="mail"]').forEach(a => { a.href = `mailto:?subject=${ttl}&body=${url}`; });
  $$('[data-print]').forEach(b => b.addEventListener('click', () => print()));

  /* Thanh tiến độ đọc: chạy từ đầu trang (không đợi cuộn qua tiêu đề, ảnh bìa) tới khi cuối thân bài
     lên tới 60% màn hình; luôn bật vì đây là chỉ báo vị trí, không phải hiệu ứng (yêu cầu 8/12) */
  const bar = $('.readbar i');
  let tick = false;
  const progress = () => {
    tick = false;
    const end = art.getBoundingClientRect().bottom + scrollY - innerHeight * .6;
    bar.style.transform = `scaleX(${Math.min(1, Math.max(0, end > 0 ? scrollY / end : 1))})`;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(progress); } }, { passive: true });
  addEventListener('resize', progress); addEventListener('load', progress); progress();

  /* Cỡ chữ thân bài: 4 mức, nhớ lựa chọn cho lần đọc sau */
  const SIZES = [.9, 1, 1.12, 1.25];
  let fs = 1;
  try { const v = localStorage.getItem('xbs-font'); if (v !== null && SIZES[+v]) fs = +v; } catch (e) {}
  const setFont = (i, say) => {
    fs = Math.max(0, Math.min(SIZES.length - 1, i));
    art.style.setProperty('--afs', SIZES[fs]);
    $$('[data-font]').forEach(b => { b.disabled = (+b.dataset.font < 0 && fs === 0) || (+b.dataset.font > 0 && fs === SIZES.length - 1); });
    try { localStorage.setItem('xbs-font', fs); } catch (e) {}
    if (say) toast(`Cỡ chữ: ${Math.round(SIZES[fs] * 100)}%`);
    progress();
  };
  $$('[data-font]').forEach(b => b.addEventListener('click', () => setFont(fs + +b.dataset.font, true)));
  setFont(fs);

  /* Mục lục tự lập từ đề mục h2, h3 (ẩn nếu bài có ít hơn 2 đề mục) */
  const heads = $$('h2, h3', art).filter(h => !h.closest('.afn, .aref'));
  const toc = $('.toc');
  if (toc && heads.length >= 2) {
    const list = $('ol', toc), links = [];
    heads.forEach((h, i) => {
      if (!h.id) h.id = `muc-${i + 1}`;
      const li = el('li'), a = el('a', h.tagName === 'H3' ? 'h3' : '', h.textContent);
      a.href = `#${h.id}`; li.appendChild(a); list.appendChild(li); links.push(a);
    });
    toc.hidden = false;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach(l => l.removeAttribute('aria-current'));
        links[heads.indexOf(en.target)].setAttribute('aria-current', 'true');
      }), { rootMargin: '-15% 0px -75% 0px' });
      heads.forEach(h => io.observe(h));
    }
  }

  /* Thẻ bài (dùng cho Tin liên quan) */
  const card = a => {
    const live = !!a.file, box = el(live ? 'a' : 'div', 'card' + (live ? '' : ' soon'));
    if (live) box.href = a.file;
    const pic = el('div', 'pic'), phi = el('span', 'phi'); phi.appendChild(icon('book')); pic.appendChild(phi);
    if (a.img) { const im = el('img'); im.src = a.img; im.alt = ''; im.loading = 'lazy'; im.addEventListener('error', () => im.remove()); pic.appendChild(im); }
    const body = el('div', 'body');
    body.append(el('span', 'tag', a.sub || a.cm), el('h3', '', a.title), el('p', 'meta', `${a.author}, ${fmt(a)}`));
    box.append(pic, body);
    return box;
  };
  const link = (a, cls = '') => { const x = a.file ? el('a', cls) : el('span', 't ' + cls); if (a.file) x.href = a.file; x.textContent = a.title; return x; };

  if (cur) {
    /* Từ khóa */
    /* (hashtag đã in sẵn trong trang, mỗi hashtag dẫn tới hashtag.html) */

    /* Bài nổi bật */
    const hot = data.filter(a => a.hot && a.id !== id).sort(byDateDesc).slice(0, 4);
    const hotBox = $('.ahot');
    if (hotBox && hot.length) {
      hot.forEach(a => {   /* yêu cầu 8/12: thêm ảnh nhỏ của bài */
        const li = el('li'), th = el('a', 'th'), im = el('img'), box = el('div');
        th.href = a.file; th.tabIndex = -1; th.setAttribute('aria-hidden', 'true');
        im.src = a.img; im.alt = ''; im.loading = 'lazy'; im.width = 96; im.height = 72; th.appendChild(im);
        box.append(link(a), el('small', '', fmt(a)));
        li.append(th, box); $('ol', hotBox).appendChild(li);
      });
      hotBox.hidden = false;
    }

    /* Tin liên quan: 3 điểm cho mỗi từ khóa chung, 1 điểm nếu cùng chuyên mục, bằng điểm thì ưu tiên bài mới */
    const rel = data.filter(a => a.id !== id).map(a => ({ a, s: 3 * a.tags.filter(t => cur.tags.includes(t)).length + (a.cm === cur.cm ? 1 : 0) + (cur.subKey && a.subKey === cur.subKey ? 2 : 0) }))
      .filter(x => x.s >= 3).sort((x, y) => y.s - x.s || byDateDesc(x.a, y.a)).slice(0, 3).map(x => x.a);
    const relBox = $('.arel');
    if (relBox && rel.length) { rel.forEach(a => $('.grid3', relBox).appendChild(card(a))); relBox.hidden = false; }

    /* Bài trước, bài sau trong cùng chuyên mục (theo ngày đăng) */
    const same = data.filter(a => a.cm === cur.cm).sort((a, b) => byDateDesc(b, a));
    const at = same.findIndex(a => a.id === id), pn = $('.apn');
    /* yêu cầu 8/12: mỗi ô có ảnh nhỏ của bài đó; không có bài trước (hoặc sau) thì không để ô trống */
    const cell = (a, label, cls) => {
      const n = el(a.file ? 'a' : 'span', (a.file ? '' : 'off ') + cls); if (a.file) n.href = a.file;
      const th = el('span', 'th');
      if (a.img) { const im = el('img'); im.src = a.img; im.alt = ''; im.loading = 'lazy'; im.width = 120; im.height = 90; th.appendChild(im); }
      const tx = el('span', 'tx'); tx.append(el('small', '', a.file ? label : `${label} (sắp đăng)`), el('b', '', a.title));
      n.append(th, tx);
      return n;
    };
    if (pn && same.length > 1) {
      if (same[at - 1]) pn.appendChild(cell(same[at - 1], 'Bài trước', 'prev'));
      if (same[at + 1]) pn.appendChild(cell(same[at + 1], 'Bài sau', 'next'));
      pn.hidden = !pn.children.length;
    }

    /* Bài mới đăng */
    const latest = data.filter(a => a.id !== id).sort(byDateDesc).slice(0, 4), lb = $('.alatest');
    if (lb && latest.length) {
      latest.forEach(a => {
        const li = el('li'), th = el('a', 'th'), im = el('img'), box = el('div');
        th.href = a.file; th.tabIndex = -1; th.setAttribute('aria-hidden', 'true');
        im.src = a.img; im.alt = ''; im.loading = 'lazy'; im.width = 112; im.height = 84; th.appendChild(im);
        box.append(link(a), el('small', '', `${a.sub || a.cm}, ${fmt(a)}`));
        li.append(th, box); $('ol', lb).appendChild(li);
      });
      lb.hidden = false;
    }
  }

  /* Khối "Đọc thêm" chèn giữa bài */
  $$('[data-readmore]').forEach(box => {
    const a = data.find(x => x.id === box.dataset.readmore);
    if (!a) return;
    box.append(el('small', '', 'Đọc thêm'), link(a));
  });

  /* Bình luận: lưu trên trình duyệt của người xem (bản mô phỏng, chưa có máy chủ) */
  const form = $('.acf'), listEl = $('.aclist'), count = $('[data-comment-count]'), hint = $('.hint', form);
  const KEY = `xbs-cmt-${id}`;
  let items = [];
  try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { items = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); return true; } catch (e) { return false; } };
  const draw = () => {
    listEl.replaceChildren();
    count.textContent = items.length;
    if (!items.length) { listEl.appendChild(el('li', 'empty', 'Chưa có bình luận. Hãy là người đầu tiên chia sẻ ý kiến.')); return; }
    items.forEach((c, i) => {
      const li = el('li'), who = el('div', 'who'), del = el('button', '', 'Xóa');
      del.type = 'button'; del.addEventListener('click', () => { items.splice(i, 1); save(); draw(); });
      who.append(el('b', '', c.n), el('time', '', new Date(c.t).toLocaleString('vi-VN')), del);
      li.append(who, el('p', '', c.b)); listEl.appendChild(li);
    });
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const n = form.name.value.trim(), b = form.body.value.trim();
    hint.classList.toggle('err', !n || !b);
    if (!n || !b) { hint.textContent = !n ? 'Nhập tên hiển thị.' : 'Nhập nội dung bình luận.'; (!n ? form.name : form.body).focus(); return; }
    items.unshift({ n, b, t: Date.now() }); items = items.slice(0, 100);
    hint.textContent = save() ? 'Đã đăng bình luận.' : 'Đã đăng, nhưng trình duyệt không lưu được.';
    form.body.value = ''; draw();
  });
  draw();
}

/* ===== Cột phải dính (trang bài, Tin tức): nếu cột cao hơn màn hình thì cho cột cuộn theo trang tới khi
   lộ hết phần dưới (thẻ quảng bá) rồi mới dính, để banner dưới "Bài nổi bật" / "Xu hướng" luôn xem được ===== */
$$('.aside, .zside').forEach(side => {
  const fit = () => {
    const room = innerHeight - (navbar ? navbar.offsetHeight : 0) - 24;
    side.style.top = side.offsetHeight > room ? `${innerHeight - side.offsetHeight - 24}px` : '';
  };
  fit(); addEventListener('resize', fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(side);
});

/* ===== Yêu cầu 9/12: TRÌNH PHÁT ÂM THANH trong bài (figure.aplayer, dựng bởi dung_trang.py) =====
   Phát/tạm dừng, tua lùi/tới 10 giây, bấm hoặc kéo trên sóng âm/thanh tiến độ để tua, phím ← → trên sóng âm,
   tốc độ phát, âm lượng + tắt tiếng, tải xuống, nút Lưu: nhớ bài và vị trí đang nghe trên máy người xem
   (localStorage), mở lại bài sẽ nghe tiếp từ chỗ đã lưu. */
$$('[data-audio]').forEach(box => {
  const au = $('audio', box), wave = $('.apwave', box), bars = $$('.apwave i', box);
  const fill = $('.aptrack i', box), track = $('.aptrack', box), now = $('.aptime b', box);
  const playBtn = $('[data-ap="play"]', box), rate = $('[data-ap="rate"]', box), vol = $('[data-ap="vol"]', box);
  const muteBtn = $('[data-ap="mute"]', box), saveBtn = $('[data-ap="save"]', box);
  const KEY = 'xbs-audio-' + (document.body.dataset.id || location.pathname);
  const fmtT = s => { s = Math.max(0, Math.floor(s || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const dur = () => au.duration || +wave.getAttribute('aria-valuemax') || 1;
  const draw = () => {
    const p = Math.min(1, au.currentTime / dur()), k = Math.floor(p * bars.length);
    fill.style.width = (p * 100) + '%';
    bars.forEach((b, i) => { b.classList.toggle('on', i < k); b.classList.toggle('cur', i === k && p > 0); });
    now.textContent = fmtT(au.currentTime);
    wave.setAttribute('aria-valuenow', Math.floor(au.currentTime));
    wave.setAttribute('aria-valuetext', fmtT(au.currentTime));
  };
  const seek = t => { au.currentTime = Math.max(0, Math.min(dur() - .2, t)); draw(); };
  const at = (el, e) => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const write = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); return true; } catch (e) { return false; } };

  playBtn.addEventListener('click', () => { au.paused ? au.play().catch(() => toast('Trình duyệt chưa phát được tệp âm thanh.')) : au.pause(); });
  au.addEventListener('play', () => { box.classList.add('playing'); playBtn.setAttribute('aria-label', 'Tạm dừng'); });
  au.addEventListener('pause', () => { box.classList.remove('playing'); playBtn.setAttribute('aria-label', 'Phát'); if (saveBtn.getAttribute('aria-pressed') === 'true') write({ t: au.currentTime, r: au.playbackRate }); });
  au.addEventListener('ended', () => { box.classList.remove('playing'); });
  au.addEventListener('timeupdate', draw);
  au.addEventListener('loadedmetadata', draw);
  $$('[data-ap="-10"],[data-ap="10"]', box).forEach(b => b.addEventListener('click', () => seek(au.currentTime + +b.dataset.ap)));

  /* bấm / kéo trên sóng âm và thanh tiến độ */
  [wave, track].forEach(el => {
    let down = false;
    el.addEventListener('pointerdown', e => { down = true; el.setPointerCapture(e.pointerId); seek(at(el, e) * dur()); });
    el.addEventListener('pointermove', e => { if (down) seek(at(el, e) * dur()); });
    el.addEventListener('pointerup', () => { down = false; });
    el.addEventListener('pointercancel', () => { down = false; });
  });
  wave.addEventListener('keydown', e => {
    const d = { ArrowLeft: -5, ArrowRight: 5, PageDown: -30, PageUp: 30 }[e.key];
    if (d) { e.preventDefault(); seek(au.currentTime + d); }
    else if (e.key === 'Home') { e.preventDefault(); seek(0); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); playBtn.click(); }
  });

  /* tốc độ, âm lượng */
  rate.addEventListener('change', () => { au.playbackRate = +rate.value; });
  vol.addEventListener('input', () => { au.volume = +vol.value; au.muted = au.volume === 0; });
  muteBtn.addEventListener('click', () => { au.muted = !au.muted; if (!au.muted && au.volume === 0) { au.volume = .8; vol.value = .8; } });
  au.addEventListener('volumechange', () => {
    box.classList.toggle('muted', au.muted || au.volume === 0);
    muteBtn.setAttribute('aria-label', au.muted ? 'Bật tiếng' : 'Tắt tiếng');
  });

  /* Lưu: nhớ bài + chỗ đang nghe */
  const setSaved = on => { saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); saveBtn.title = on ? 'Đã lưu – bấm để bỏ lưu' : 'Lưu: nhớ bài và chỗ đang nghe'; };
  const saved = read();
  setSaved(!!saved);
  if (saved && saved.t > 1) {
    const resume = () => { seek(saved.t); if (saved.r) { au.playbackRate = saved.r; rate.value = String(saved.r); } };
    au.readyState >= 1 ? resume() : au.addEventListener('loadedmetadata', resume, { once: true });
    now.textContent = fmtT(saved.t);
  }
  saveBtn.addEventListener('click', () => {
    const on = saveBtn.getAttribute('aria-pressed') !== 'true';
    const ok = write(on ? { t: au.currentTime, r: au.playbackRate } : null);
    setSaved(on && ok);
    toast(!ok ? 'Trình duyệt không cho lưu trên máy này.' : on ? `Đã lưu bài nghe tại ${fmtT(au.currentTime)}. Mở lại bài sẽ nghe tiếp từ đây.` : 'Đã bỏ lưu bài nghe.');
  });
  addEventListener('pagehide', () => { if (saveBtn.getAttribute('aria-pressed') === 'true') write({ t: au.currentTime, r: au.playbackRate }); });
});