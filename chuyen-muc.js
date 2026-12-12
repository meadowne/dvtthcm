/* Xuất bản số Việt Nam – trang chuyên mục, tiểu mục, hashtag.
   Mọi danh sách bài đều dựng từ window.XBS_ARTICLES (bai-viet.js): thêm bài mới vào bai-viet.js là trang tự cập nhật.
   Không có số liệu giả: "Top lượt đọc" lấy bài nổi bật + bài mới nhất (chưa có hệ thống đo lượt đọc);
   nút Thích chỉ lưu trên máy người xem, không hiện số lượt. */
(() => {
  const DATA = (window.XBS_ARTICLES || []).slice();
  const body = document.body;
  const CM = body.dataset.cm;
  const prefix = { tt: 'tt-', pl: 'pl-', ml: 'ml-', td: 'td-' };
  const inCm = c => DATA.filter(a => a.id.startsWith(prefix[c]));
  const newest = (a, b) => (b.date + b.time).localeCompare(a.date + a.time);
  const fmt = a => a.date.split('-').reverse().join('/');
  const tagSlug = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const ic = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<use href="#i-${name}"/>`; return s; };
  const img = (src, alt = '', w = 640, h = 400) => { const i = el('img'); i.src = src; i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; i.width = w; i.height = h; return i; };
  const minutes = a => Math.max(1, Math.round((a.words || 200) / 200));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const say = msg => (typeof toast === 'function' ? toast(msg) : alert(msg));

  /* nhãn chủ đề trên thẻ */
  const label = a => a.sub || a.cm;
  const tagLink = (t, cls = 'tag') => { const x = el('a', cls, '#' + t); x.href = `hashtag.html?tag=${tagSlug(t)}`; return x; };

  /* thẻ bài cơ bản: ảnh, nhãn, tiêu đề, (sapo), tác giả – ngày */
  const card = (a, opt = {}) => {
    const box = el('a', 'card ' + (opt.cls || '')); box.href = a.file;
    const pic = el('div', 'pic'); pic.appendChild(img(opt.big ? a.cover : a.img, '', opt.big ? 1280 : 640, opt.big ? 800 : 400));
    if (a.video) { const v = el('span', 'vbadge'); v.append(ic('play'), document.createTextNode('Video')); pic.appendChild(v); }
    const b = el('div', 'body');
    b.append(el('span', 'tag', opt.tag || label(a)), el(opt.h || 'h3', '', a.title));
    if (opt.sapo) b.appendChild(el('p', 'sapo1', a.sapo));
    b.appendChild(el('p', 'meta', `${a.author} · ${fmt(a)}`));
    box.append(pic, b);
    return box;
  };

  /* ---------------------------------------------------------------- lọc theo hashtag (chip) */
  const topTags = (list, n) => {
    const c = {};
    list.forEach(a => a.tags.forEach(t => { c[t] = (c[t] || 0) + 1; }));
    return Object.entries(c).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'vi')).slice(0, n).map(x => x[0]);
  };
  const chipBar = (bar, list, onPick) => {
    const tags = topTags(list, 8);
    const mk = (text, val) => {
      const b = el('button', 'zchip', text); b.type = 'button'; b.dataset.val = val;
      b.setAttribute('aria-pressed', val === '' ? 'true' : 'false');
      b.addEventListener('click', () => {
        $$('.zchip', bar).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        onPick(val);
      });
      return b;
    };
    /* yêu cầu 8/12: chip không có dấu #, gói trong .zin để chia hàng đều */
    const inn = el('div', 'zin');
    inn.appendChild(mk('Tất cả', ''));
    tags.forEach(t => inn.appendChild(mk(t, t)));
    bar.appendChild(inn);
    /* chia chip thành các hàng dài gần bằng nhau (ví dụ 5 + 4 thay cho 8 + 1): giữ nguyên số hàng,
       thu hẹp khung chứa tới mức nhỏ nhất mà chưa phải xuống thêm hàng */
    const rows = () => new Set([...inn.children].map(c => c.offsetTop)).size;
    const balance = () => {
      inn.style.maxWidth = '';
      const n = rows();
      if (n < 2) return;
      let lo = 0, hi = inn.offsetWidth;
      while (hi - lo > 4) { const mid = (lo + hi) / 2; inn.style.maxWidth = mid + 'px'; if (rows() > n) lo = mid; else hi = mid; }
      inn.style.maxWidth = Math.ceil(hi) + 'px';
    };
    balance();
    if (document.fonts) document.fonts.ready.then(balance);
    let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(balance, 120); });
  };

  /* ================================================================ TIN TỨC – kiểu Z, nền tối */
  if (CM === 'tt') {
    const list = inCm('tt').sort(newest);
    const feat = list.find(a => a.hot) || list[0];
    const rest = list.filter(a => a !== feat);
    const fBox = $('[data-feature="tt"]'), grid = $('[data-list="tt"]'), empty = $('.zempty');

    const drawFeature = show => {
      fBox.replaceChildren(); fBox.hidden = !show;
      if (!show) return;
      const a = feat, box = el('a', 'zbig'); box.href = a.file;
      const pic = el('div', 'zpic'); pic.appendChild(img(a.cover, '', 1280, 800));
      const tx = el('div', 'ztext');
      const meta = el('div', 'zmeta');
      const av = el('span', 'zav', a.author.trim().charAt(0)); av.setAttribute('aria-hidden', 'true');
      const rt = el('span', 'zrt'); rt.append(ic('clock'), document.createTextNode(`${minutes(a)} phút đọc`));
      meta.append(av, el('span', '', `${a.author} · ${fmt(a)}`), rt);
      tx.append(el('span', 'ztag', 'Tin nổi bật'), el('h2', '', a.title), el('p', '', a.sapo), meta);
      box.append(pic, tx); fBox.appendChild(box);
    };
    const drawGrid = items => {
      grid.replaceChildren();
      items.forEach((a, i) => {
        const c = card(a, { cls: 'zcard', tag: a.tags[0] });
        c.style.setProperty('--i', i % 6);
        grid.appendChild(c);
      });
      empty.hidden = items.length > 0 || !fBox.hidden;
    };
    const pick = tag => {
      const ok = a => !tag || a.tags.includes(tag);
      drawFeature(ok(feat));
      drawGrid(rest.filter(ok));
    };
    chipBar($('[data-chips="tt"]'), list, pick);
    pick('');

    /* Xu hướng: bài mới nhất; "Top lượt đọc": bài nổi bật + bài mới nhất (chưa có số liệu lượt đọc thật) */
    const trendA = rest[0];
    if (trendA) {
      const t = el('a', 'ztrend'); t.href = trendA.file;
      const p = el('div', 'zpic'); p.appendChild(img(trendA.img, ''));
      t.append(p, el('span', 'ztag', trendA.tags[0]), el('b', '', trendA.title));
      $('[data-trend="tt"]').appendChild(t);
    }
    const top = [feat, ...rest.slice(1)].slice(0, 3);   /* bài nổi bật + các bài mới nhất (bài ở ô Xu hướng không lặp lại) */
    const ol = $('[data-top="tt"]');
    top.forEach(a => { const li = el('li'), x = el('a', '', a.title); x.href = a.file; li.append(x, el('small', '', fmt(a))); ol.appendChild(li); });
    const ht = $('[data-hot-tags="tt"]');
    topTags(list, 6).forEach(t => ht.appendChild(tagLink(t, 'zhtag')));
  }

  /* ================================================================ TIÊU ĐIỂM & GÓC NHÌN */
  /* Thiết kế lại 11/12 (nội dung, số bài, ảnh giữ nguyên – chỉ đổi cách trình bày):
     1. Banner: dải thẻ bài của chuyên mục chạy liên tục từ phải sang trái, tràn hết chiều ngang.
     2. Thách thức / Xu hướng và Giải pháp: thẻ màu xếp theo vị trí (to + dọc, rồi 2 thẻ ngang); đủ mọi bài của tiểu mục.
     3. Đã bỏ quả cầu và thanh tiến độ bên trái. Nút Thích, Chia sẻ, sắp xếp, dải Đề xuất giữ nguyên chức năng. */
  if (CM === 'td') {
    const list = inCm('td');
    const LIKE = id => `xbs-like-${id}`;
    const liked = id => { try { return localStorage.getItem(LIKE(id)) === '1'; } catch (e) { return false; } };
    const share = async a => {
      const url = new URL(a.file, location.href).href;
      if (navigator.share) { try { await navigator.share({ title: a.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); say('Đã sao chép liên kết bài viết'); } catch (e) { say('Liên kết: ' + url); }
    };
    /* nhãn thẻ: bài nổi bật ghi "Tiêu điểm", các bài khác lấy hashtag đầu tiên */
    const chipText = a => (a.hot ? 'Tiêu điểm' : (a.tags && a.tags[0]) || a.sub);

    /* bố cục theo nhóm 4 bài: to + dọc / ngang + ngang; phần dư 3 → to + dọc + ngang rộng; 2 → hai thẻ ngang; 1 → một thẻ rộng */
    const kindsFor = n => {
      const out = [];
      for (let i = 0; i < n; i += 4) {
        const r = Math.min(4, n - i);
        out.push(...(r === 4 ? ['big', 'tall', 'w1', 'w2'] : r === 3 ? ['big', 'tall', 'full'] : r === 2 ? ['half', 'half'] : ['full']));
      }
      return out;
    };

    const tdCard = (a, kind, i) => {
      const art = el('article', 'tdcard k-' + kind);
      art.style.setProperty('--d', (i % 4) * 0.09 + 's');
      const pic = el('a', 'pic'); pic.href = a.file; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true'); pic.appendChild(img(a.img, ''));
      if (a.video) { const v = el('span', 'vbadge'); v.append(ic('play'), document.createTextNode('Video')); pic.appendChild(v); }
      const h = el('h3'), ha = el('a', '', a.title); ha.href = a.file; h.appendChild(ha);
      const tag = el('span', 'tag'); tag.append(document.createTextNode(fmt(a)), el('i', 'dot'), el('b', '', chipText(a)));
      const more = el('a', 'rmore'); more.href = a.file; more.setAttribute('aria-label', 'Đọc tiếp: ' + a.title);
      more.append(document.createTextNode('Đọc tiếp'), ic('arrow'));
      const bar = el('div', 'tdbar');
      const like = el('button', 'tdlike'); like.type = 'button';
      const setLike = on => { like.setAttribute('aria-pressed', on); like.replaceChildren(ic('heart'), document.createTextNode(on ? 'Đã thích' : 'Thích')); };
      setLike(liked(a.id));
      like.addEventListener('click', () => {
        const on = like.getAttribute('aria-pressed') !== 'true';
        try { on ? localStorage.setItem(LIKE(a.id), '1') : localStorage.removeItem(LIKE(a.id)); } catch (e) {}
        setLike(on); like.classList.remove('pop'); void like.offsetWidth; like.classList.add('pop');
      });
      const sh = el('button', 'tdshare'); sh.type = 'button'; sh.append(ic('share'), document.createTextNode('Chia sẻ'));
      sh.addEventListener('click', () => share(a));
      bar.append(like, sh);
      const act = el('div', 'tdact'); act.append(more, bar);
      const tx = el('div', 'tdtx'); tx.append(tag, h, el('p', '', a.sapo), act);
      art.append(pic, tx);
      if (kind === 'big' || kind === 'full') {
        const w = el('span', 'tdwave'); w.setAttribute('aria-hidden', 'true');
        for (let k = 0; k < 16; k++) { const b = el('i'); b.style.height = (28 + Math.abs(Math.sin(k * 1.7)) * 72) + '%'; b.style.animationDelay = (-k * 0.11) + 's'; w.appendChild(b); }
        art.appendChild(w);
      }
      return art;
    };

    /* thẻ nảy lên khi cuộn tới */
    const pop = 'IntersectionObserver' in window && !calm
      ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); pop.unobserve(e.target); } }), { threshold: .12 })
      : null;

    $$('[data-td]').forEach(grid => {
      const key = grid.dataset.td, sel = $(`[data-sort="${key}"]`);
      const items = list.filter(a => a.subKey === key);
      const draw = () => {
        const how = sel.value;
        const s = items.slice().sort(how === 'old' ? (a, b) => newest(b, a) : how === 'az' ? (a, b) => a.title.localeCompare(b.title, 'vi') : newest);
        const kinds = kindsFor(s.length);
        grid.replaceChildren();   /* yêu cầu 9/12: bỏ ô đếm số bài, chỉ để bài của tiểu mục */
        s.forEach((a, i) => { const c = tdCard(a, kinds[i], i); grid.appendChild(c); if (pop) pop.observe(c); else c.classList.add('in'); });
      };
      sel.addEventListener('change', draw); draw();
    });

    /* dải thẻ chạy liên tục từ phải sang trái: bài của chuyên mục, lặp vòng, cong nhẹ như ảnh mẫu */
    const flow = $('[data-td-flow]');
    if (flow && list.length) {
      const arts = list.slice().sort(newest);
      const mk = (a, dup) => {
        const c = el('a', 'tdfc'); c.href = a.file;
        if (dup) { c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); }
        const p = img(a.img, '', 320, 420); p.loading = 'eager'; c.appendChild(p);
        const cap = el('span', 'cap'), d = el('small');
        d.append(ic('clock'), document.createTextNode(fmt(a)));
        cap.append(el('b', '', a.title), d);
        c.append(el('span', 'chip' + (a.hot ? ' hot' : ''), chipText(a)), cap);
        return c;
      };
      let cards = [], cw = 230, H0 = 200, step = 252, total = 0, vw = 0, sh = 340, off = 0, cur = -1, hold = false, seen = true, running = false, last = 0;
      const SPEED = 44;   /* px mỗi giây */
      const frame = dt => {
        if (!hold) off += dt * .001 * SPEED;
        const mid = vw / 2; let bi = 0, bd = 9;
        cards.forEach((c, i) => {
          const x = (((i * step - off) % total) + total) % total - step;
          const d = (x + cw / 2 - mid) / mid, ad = Math.min(1.25, Math.abs(d));
          const h = H0 * (1 + .5 * Math.pow(ad, 1.4));
          c.style.height = h + 'px';
          c.style.transform = `translate3d(${x.toFixed(1)}px,${((sh - h) / 2).toFixed(1)}px,${(-ad * 90).toFixed(0)}px) rotateY(${(d * 30).toFixed(1)}deg) rotateZ(${(d * -2).toFixed(2)}deg)`;
          if (ad < bd) { bd = ad; bi = i; }
        });
        if (bi !== cur) { if (cards[cur]) cards[cur].classList.remove('on'); cards[bi].classList.add('on'); cur = bi; }
      };
      const loop = t => {
        if (!seen || document.hidden) { running = false; return; }
        const dt = Math.min(64, t - last); last = t; frame(dt); requestAnimationFrame(loop);
      };
      const start = () => { if (running || calm) return; running = true; last = performance.now(); requestAnimationFrame(loop); };
      const build = () => {
        flow.replaceChildren(); cards = []; cur = -1;
        if (calm) { flow.classList.add('calm'); arts.forEach(a => flow.appendChild(mk(a))); return; }
        vw = flow.clientWidth; cw = vw < 640 ? 170 : vw < 1000 ? 200 : 230; H0 = Math.round(cw * .86); step = cw + 22;
        sh = Math.round(H0 * 1.6 + 24); flow.style.height = sh + 'px'; flow.style.setProperty('--cw', cw + 'px');
        const M = Math.ceil((vw / step + 3) / arts.length) * arts.length; total = M * step;
        for (let i = 0; i < M; i++) { const c = mk(arts[i % arts.length], i >= arts.length); flow.appendChild(c); cards.push(c); }
        frame(0); start();
      };
      build();
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (flow.clientWidth !== vw) build(); }, 150); });
      /* dừng khi rê chuột / lấy tiêu điểm bàn phím vào dải, để bấm vào thẻ dễ hơn */
      flow.addEventListener('pointerenter', () => { hold = true; }); flow.addEventListener('pointerleave', () => { hold = false; });
      flow.addEventListener('focusin', () => { hold = true; }); flow.addEventListener('focusout', () => { hold = false; });
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) start(); }).observe(flow);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    }

    /* Đề xuất (yêu cầu 9/12, ảnh mẫu image17): thẻ tối có ảnh, nhãn chuyên mục, nút trước/sau – bài của các chuyên mục khác.
       Lấy bài có ảnh thật, xen kẽ các chuyên mục (Tin tức, Mạng lưới, Pháp lý), mới nhất trước. */
    const dx = $('[data-dx-list]');
    if (dx) {
      const real = a => a.img && !a.img.includes('anh-tam');
      const pools = ['tt', 'ml', 'pl'].map(c => inCm(c).filter(real).sort(newest));
      const pick = [];
      for (let i = 0; pick.length < 12 && i < 20; i++) pools.forEach(p => { if (p[i] && pick.length < 12) pick.push(p[i]); });
      pick.forEach(a => {
        const c = el('a', 'dxcard'); c.href = a.file;
        const p = el('span', 'dxpic'); p.appendChild(img(a.img, '', 320, 200));
        const t = el('span', 'dxtext'); t.append(el('span', 'dxtag', a.cm), el('b', '', a.title));
        const go = el('span', 'dxgo'); go.appendChild(ic('arrow'));
        c.append(p, t, go); dx.appendChild(c);
      });
      const step = d => dx.scrollBy({ left: d * Math.max(260, dx.clientWidth * .8), behavior: calm ? 'auto' : 'smooth' });
      $$('[data-dx]').forEach(b => b.addEventListener('click', () => step(+b.dataset.dx)));
      const upd = () => {
        const [prev, next] = $$('[data-dx]');
        prev.disabled = dx.scrollLeft < 8; next.disabled = dx.scrollLeft + dx.clientWidth > dx.scrollWidth - 8;
      };
      dx.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    }
  }

  /* ================================================================ PHÁP LÝ */
  /* Thiết kế lại 10/12 (nội dung, số bài, ảnh giữ nguyên – chỉ đổi cách trình bày):
     1. Banner (HTML tĩnh).
     2. "Văn bản và quy định": các bài của tiểu mục dựng thành cuốn sổ lò xo lật được (2 trang/lượt; điện thoại 1 trang/lượt).
     3. "Quản lý và phát triển xuất bản": dải Tin bài tiêu điểm = bài MỚI NHẤT của tiểu mục (tự cập nhật khi thêm bài vào bai-viet.js)
        + lưới thẻ chia 4 cột, mọi bài của tiểu mục (2 hàng khi có 8 bài). */
  if (CM === 'pl') {
    const all = inCm('pl').sort(newest);
    const docs = all.filter(a => a.subKey === 'van-ban');
    const mgmt = all.filter(a => a.subKey === 'quan-ly');
    const ACC = ['lime', 'pk', 'yl'];
    const btnI = name => { const i = el('i'); i.appendChild(ic(name)); return i; };

    /* ---------- cuốn sổ lật ---------- */
    const bk = $('[data-pl-book]');
    if (bk && docs.length) {
      const mq = matchMedia('(max-width: 760px)');
      const per = () => (mq.matches ? 1 : 2);
      let idx = 0, busy = false;

      const cover = el('div', 'bkcover');
      const spread = el('div', 'bkspread');
      const L = el('div', 'bkpage bkl'), R = el('div', 'bkpage bkr');
      const rings = el('div', 'bkrings'); rings.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 9; i++) rings.appendChild(el('i'));
      const spine = el('div', 'bkspine'); spine.setAttribute('aria-hidden', 'true');
      const leaf = el('div', 'bkleaf'); leaf.hidden = true; leaf.setAttribute('aria-hidden', 'true');
      const F = el('div', 'bkpage bkf'), B = el('div', 'bkpage bkb');
      leaf.append(F, B);
      spread.append(L, spine, R, rings, leaf);
      cover.appendChild(spread);

      const ctl = el('div', 'bkctl');
      const prev = el('button', 'bkbtn'); prev.type = 'button';
      const next = el('button', 'bkbtn'); next.type = 'button';
      const dots = el('div', 'bkdots');
      const stat = el('span', 'bkstat'); stat.setAttribute('aria-live', 'polite');
      ctl.append(prev, dots, stat, next);
      bk.append(cover, ctl);

      /* nội dung một trang: bài thứ n, hoặc trang cuối khi hết bài */
      const fill = (node, a, n) => {
        node.replaceChildren();
        node.dataset.acc = ACC[n % 3];
        if (!a) {
          const w = el('div', 'bkend');
          const b = el('button', 'btn bkback'); b.type = 'button'; b.append('Lật về đầu', btnI('back'));
          w.append(el('b', '', 'Hết văn bản'), el('p', '', 'Bạn đã xem hết các văn bản và quy định.'), b);
          node.appendChild(w);
          return;
        }
        const head = el('div', 'bkhead'); head.appendChild(el('span', 'bkbadge', `Bài ${n + 1}${n === 0 ? ' · Mới nhất' : ''}`));
        const tx = el('div', 'bktext'); const h = el('h3'); const hl = el('a', '', a.title); hl.href = a.file; h.appendChild(hl);
        tx.append(h, el('p', 'bkmeta', `${fmt(a)} · ${a.author}`));
        const pic = el('a', 'bkpic'); pic.href = a.file; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true'); pic.appendChild(img(a.img, '', 480, 360));
        const main = el('div', 'bkmain'); main.append(tx, pic);
        const tg = el('div', 'bktags'); a.tags.slice(0, 3).forEach(t => tg.appendChild(tagLink(t, 'bktag')));
        const go = el('a', 'btn'); go.href = a.file; go.append('Xem chi tiết văn bản', btnI('arrow'));
        node.append(head, main, el('p', 'bksapo', a.sapo), tg, go);
      };

      const spreads = () => Math.ceil(docs.length / per());
      const paint = fade => {
        const p = per();
        idx -= idx % p;
        cover.classList.toggle('one', p === 1);
        fill(L, docs[idx], idx);
        if (p === 2) fill(R, docs[idx + 1], idx + 1);
        prev.disabled = idx <= 0;
        next.disabled = idx + p >= docs.length;
        const lastNo = p === 2 && docs[idx + 1] ? `–${idx + 2}` : '';
        stat.textContent = `Bài ${idx + 1}${lastNo} / ${docs.length}`;
        prev.replaceChildren(ic('back'), document.createTextNode(idx - p >= 0 ? `Bài ${idx - p + 1}` : 'Trước'));
        next.replaceChildren(document.createTextNode(idx + p < docs.length ? `Lật sang Bài ${idx + p + 1}` : 'Sau'), ic('arrow'));
        dots.replaceChildren();
        for (let i = 0; i < spreads(); i++) {
          const d = el('button', 'bkdot'); d.type = 'button'; d.setAttribute('aria-label', `Trang ${i + 1}`);
          d.setAttribute('aria-current', i * p === idx ? 'true' : 'false');
          d.addEventListener('click', () => jump(i * p)); dots.appendChild(d);
        }
        if (fade && !calm) { cover.classList.remove('fade'); void cover.offsetWidth; cover.classList.add('fade'); }
      };

      /* lật trang 3D: tờ giấy xoay quanh gáy sổ */
      const flip = dir => {
        const p = per(), n = idx + dir * p;
        if (busy || n < 0 || n >= docs.length) return;
        if (calm || p === 1) { idx = n; paint(true); return; }
        busy = true;
        if (dir > 0) {
          leaf.className = 'bkleaf nx';
          fill(F, docs[idx + 1], idx + 1); fill(B, docs[n], n); fill(R, docs[n + 1], n + 1);
          F.className = 'bkpage bkr bkf'; B.className = 'bkpage bkl bkb';
        } else {
          leaf.className = 'bkleaf pv';
          fill(F, docs[idx], idx); fill(B, docs[n + 1], n + 1); fill(L, docs[n], n);
          F.className = 'bkpage bkl bkf'; B.className = 'bkpage bkr bkb';
        }
        leaf.hidden = false;
        const an = leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${dir > 0 ? -180 : 180}deg)` }], { duration: 850, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
        an.onfinish = () => { idx = n; paint(); leaf.hidden = true; an.cancel(); busy = false; };
      };
      const jump = n => { if (busy || n === idx) return; if (Math.abs(n - idx) <= per()) flip(n > idx ? 1 : -1); else { idx = n; paint(true); } };

      prev.addEventListener('click', () => flip(-1));
      next.addEventListener('click', () => flip(1));
      cover.addEventListener('click', e => { if (e.target.closest('.bkback')) jump(0); });
      bk.tabIndex = -1;
      bk.addEventListener('keydown', e => { if (e.key === 'ArrowRight') flip(1); else if (e.key === 'ArrowLeft') flip(-1); });
      /* vuốt trên cảm ứng */
      let x0 = null, swiped = false;
      cover.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; swiped = false; } });
      cover.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 55) { swiped = true; flip(dx < 0 ? 1 : -1); } });
      cover.addEventListener('click', e => { if (swiped) { e.preventDefault(); swiped = false; } }, true);
      (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(() => paint(true));
      paint();
    }

    /* ---------- dải tiêu điểm + lưới thẻ ---------- */
    const hotBox = $('[data-pl-hot]');
    if (hotBox && mgmt.length) {
      const a = mgmt[0];   /* bài mới nhất của tiểu mục */
      const hot = el('article', 'plhot');
      const pic = el('a', 'plhotpic'); pic.href = a.file; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true'); pic.appendChild(img(a.cover, '', 1280, 800));
      const tx = el('div', 'plhottext');
      const h = el('h3'); const hl = el('a', '', a.title); hl.href = a.file; h.appendChild(hl);
      const go = el('a', 'btn'); go.href = a.file; go.append('Đọc tiếp', btnI('arrow'));
      tx.append(el('span', 'plhotlab', 'Tin bài tiêu điểm'), h, el('p', '', a.sapo), el('span', 'plhotmeta', `${fmt(a)} · ${a.author}`), go);
      hot.append(pic, tx); hotBox.appendChild(hot);
    }
    const grid = $('[data-pl-grid]');
    if (grid) mgmt.forEach((a, i) => {
      const c = el('a', 'plcard'); c.href = a.file; c.style.setProperty('--i', i);
      const p = el('div', 'plcpic'); p.appendChild(img(a.img, '', 640, 400));
      const b = el('div', 'plcbody'); b.append(el('h3', '', a.title), el('span', 'plcdate', fmt(a)));
      c.append(p, b); grid.appendChild(c);
    });
  }

  /* ================================================================ MẠNG LƯỚI LIÊN KẾT (trang chính + 5 tiểu mục) */
  if (CM === 'ml') {
    const all = inCm('ml').sort(newest);
    const ofSub = key => all.filter(a => a.subKey === key);
    const real = a => a.img && !a.img.includes('anh-tam');   /* bài có ảnh thật (không phải nền tạm) */
    const featureOf = key => { const s = ofSub(key); return s.find(a => a.hot && real(a)) || s.find(real) || s[0]; };

    /* 5 vòng tròn đầu trang: rê chuột (hoặc Tab tới) vòng tròn nào thì dây nối với vòng đó sáng lên */
    $$('.mnet .mnode').forEach(n => {
      const hot = on => $$('.mnet .wire').forEach(w => w.classList.toggle('hot', on && w.dataset.k.split(' ').includes(n.dataset.k)));
      ['mouseenter', 'focus'].forEach(ev => n.addEventListener(ev, () => hot(true)));
      ['mouseleave', 'blur'].forEach(ev => n.addEventListener(ev, () => hot(false)));
    });

    /* trang chính: 3 bài mới nhất mỗi tiểu mục */
    $$('[data-ml][data-limit]').forEach(box => {
      ofSub(box.dataset.ml).slice(0, +box.dataset.limit).forEach(a => box.appendChild(card(a, { cls: 'mlcard', tag: a.tags[0] })));
    });

    const styles = {
      /* Tổng quan: lưới thẻ ảnh nhỏ + chip lọc */
      ga: (box, items) => {
        const draw = tag => {
          box.replaceChildren();
          const s = items.filter(a => !tag || a.tags.includes(tag));
          s.forEach((a, i) => { const c = card(a, { cls: 'gacard', tag: a.tags[0], sapo: true }); c.style.setProperty('--i', i); box.appendChild(c); });
          const e = $('.zempty'); if (e) e.hidden = s.length > 0;
        };
        const bar = $('[data-chips^="ml:"]');
        if (bar) chipBar(bar, items, draw);
        draw('');
      },
      /* Nhà xuất bản – Nền tảng: thẻ ảnh lớn có chuyển động, bài nổi bật lên đầu */
      lu: (box, items) => {
        items.forEach((a, i) => {
          const c = el('a', 'lucard' + (i === 0 ? ' first' : '')); c.href = a.file;
          const p = el('div', 'lupic'); p.appendChild(img(i === 0 ? a.cover : a.cover, '', 1280, 800));
          const t = el('div', 'lutext');
          t.append(el('span', 'lunum', String(i + 1).padStart(2, '0')), el('h2', '', a.title), el('p', 'meta', `${a.author} · ${fmt(a)}${a.video ? ' · Video' : ''}`));
          c.append(p, t); box.appendChild(c);
        });
        if (!calm && 'IntersectionObserver' in window) {
          const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .15 });
          $$('.lucard', box).forEach(c => io.observe(c));
          const par = () => $$('.lupic img', box).forEach(im => { const r = im.parentElement.getBoundingClientRect(); im.style.transform = `translateY(${((r.top + r.height / 2) - innerHeight / 2) * -.06}px) scale(1.12)`; });
          addEventListener('scroll', () => requestAnimationFrame(par), { passive: true }); par();
        } else $$('.lucard', box).forEach(c => c.classList.add('in'));
      },
      /* Truyền thông & Cộng đồng: một thẻ nổi bật lớn + lưới */
      us: (box, items) => {
        items.forEach((a, i) => box.appendChild(card(a, { cls: i === 0 ? 'uscard big' : 'uscard', big: i === 0, sapo: i === 0, tag: a.tags[0] })));
      },
      /* Công nghệ & Bản quyền: lưới thẻ */
      ww: (box, items) => items.forEach(a => {
        const c = card(a, { cls: 'wwcard', tag: a.tags[0], sapo: true });
        const b = el('span', 'btn', 'Đọc bài'); b.appendChild(el('i')).appendChild(ic('arrow'));   /* cả thẻ là liên kết nên nút là span */
        $('.body', c).appendChild(b); box.appendChild(c);
      }),
      /* Giáo dục, Thư viện & Thị trường: 3 cột, mỗi bài có nút */
      col: (box, items) => items.forEach(a => {
        const c = el('article', 'colcard');
        const p = el('a', 'pic'); p.href = a.file; p.tabIndex = -1; p.setAttribute('aria-hidden', 'true'); p.appendChild(img(a.img, ''));
        const h = el('h3'), ha = el('a', '', a.title); ha.href = a.file; h.appendChild(ha);
        const b = el('a', 'btn', 'Đọc bài'); b.href = a.file; b.setAttribute('aria-label', 'Đọc bài: ' + a.title);
        const i = el('i'); i.appendChild(ic('arrow')); b.appendChild(i);
        c.append(p, el('span', 'tag', a.tags[0]), h, el('p', '', a.sapo), b); box.appendChild(c);
      })
    };
    $$('[data-ml][data-style]').forEach(box => {
      const key = box.dataset.ml;
      let items = ofSub(key);
      if (box.hasAttribute('data-skip-feature')) { const f = featureOf(key); items = items.filter(a => a !== f); }
      else if (box.dataset.style === 'lu' || box.dataset.style === 'us') { const f = featureOf(key); items = [f, ...items.filter(a => a !== f)]; }
      styles[box.dataset.style](box, items);
    });

    /* ảnh lớn đầu trang (Truyền thông & Cộng đồng) */
    const hero = $('[data-ml-hero]');
    if (hero) {
      const a = featureOf(hero.dataset.mlHero);
      const l = el('a', 'ushero-in'); l.href = a.file;
      l.append(img(a.cover, '', 1280, 800));
      const t = el('div', 'wrap ustext'); t.append(el('span', 'tag', 'Câu chuyện nổi bật'), el('h2', '', a.title), el('p', '', a.sapo));
      l.appendChild(t); hero.appendChild(l);
    }
    /* bài có video nổi bật (Công nghệ & Bản quyền) */
    const vf = $('[data-ml-video]');
    if (vf) {
      const s = ofSub(vf.dataset.mlVideo), a = DATA.find(x => x.id === vf.dataset.vidId) || s.find(x => x.video) || featureOf(vf.dataset.mlVideo);
      const c = el('a', 'wwbig'); c.href = a.file;
      const p = el('div', 'wwpic');
      if (vf.dataset.vidSrc) {   /* yêu cầu 9/12: cho chạy video của bài nổi bật (đoạn trích, tắt tiếng, lặp lại) */
        const v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = !calm; v.preload = 'metadata';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-label', 'Đoạn trích video: ' + a.title);
        v.poster = vf.dataset.vidPoster; v.src = vf.dataset.vidSrc; v.width = 960; v.height = 540;
        p.appendChild(v); p.classList.add('live');
        const lb = el('span', 'wwlive'); lb.append(el('i'), document.createTextNode('Đoạn trích phóng sự')); p.appendChild(lb);
        if ('IntersectionObserver' in window && !calm) new IntersectionObserver(es => es.forEach(en => (en.isIntersecting ? v.play().catch(() => {}) : v.pause())), { threshold: .25 }).observe(v);
      } else p.appendChild(img(a.cover, '', 1280, 800));
      const play = el('span', 'wwplay'); play.appendChild(ic('play')); p.appendChild(play);
      const t = el('div', 'wwtext'); t.append(el('span', 'tag', a.video ? 'Phóng sự video' : 'Nổi bật'), el('h2', '', a.title), el('p', '', a.sapo), el('span', 'btn', 'Xem bài'));
      $('.btn', t).appendChild(el('i')).appendChild(ic('arrow'));
      c.append(p, t); vf.appendChild(c);
    }
    /* ảnh nổi bật có ô tròn lồng vào (Giáo dục, Thư viện & Thị trường) */
    const cf = $('[data-ml-circle]');
    if (cf) {
      const s = ofSub(cf.dataset.mlCircle), a = featureOf(cf.dataset.mlCircle), b = s.find(x => x !== a && x.img && !x.img.includes('anh-tam')) || s[1];
      const c = el('a', 'cwbig'); c.href = a.file;
      const p = el('div', 'cwpic'); p.appendChild(img(a.cover, '', 1280, 800));
      const ring = el('span', 'cwring'); ring.appendChild(img(b.img, '', 400, 400)); p.appendChild(ring);
      const t = el('div', 'cwtext'); t.append(el('span', 'tag', 'Nổi bật'), el('h2', '', a.title), el('p', '', a.sapo), el('p', 'meta', `${a.author} · ${fmt(a)}`));
      c.append(p, t); cf.appendChild(c);
    }
  }

  /* ================================================================ HASHTAG */
  if (CM === 'tag') {
    const want = new URLSearchParams(location.search).get('tag') || '';
    const count = {};
    DATA.forEach(a => a.tags.forEach(t => { count[t] = (count[t] || 0) + 1; }));
    const all = Object.keys(count).sort((x, y) => count[y] - count[x] || x.localeCompare(y, 'vi'));
    const cur = all.find(t => tagSlug(t) === want);
    const cloud = $('[data-tag-cloud]');
    all.forEach(t => {
      const a = tagLink(t, 'htag');
      if (t === cur) a.setAttribute('aria-current', 'true');
      cloud.appendChild(a);
    });
    const list = $('[data-tag-list]'), title = $('[data-tag-title]');
    const items = (cur ? DATA.filter(a => a.tags.includes(cur)) : DATA.slice()).sort(newest);
    if (cur) {
      title.textContent = `#${cur}`;
      document.title = `#${cur} | Xuất bản số Việt Nam`;
      $('.band h1').textContent = '#' + cur;
    } else title.textContent = want ? 'Không tìm thấy hashtag này. Chọn một hashtag bên dưới.' : 'Tất cả hashtag · bài mới nhất';
    (cur ? items : items.slice(0, 12)).forEach(a => list.appendChild(card(a, { cls: 'htcard', tag: label(a) })));
  }
})();