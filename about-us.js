/* Trang "Chúng tôi" – tương tác riêng. Nạp SAU script.js (dùng hàm toast() có sẵn ở đó). */
(() => {
  const one = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const say = m => { if (typeof toast === 'function') toast(m); };

  /* 1. Các khối hiện dần khi cuộn tới */
  const reveal = all('.ab-rv');
  if ('IntersectionObserver' in window && !quiet) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    reveal.forEach(el => io.observe(el));
  } else reveal.forEach(el => el.classList.add('in'));

  /* 2. Hành trình một cuốn sách: tự chuyển ~4,5 giây/thẻ, dừng khi rê chuột, chạm hoặc dùng bàn phím trong khối */
  const tour = one('.ab-tour');
  if (tour) {
    const track = one('.ab-trk', tour);
    const cards = all('.ab-tc', track);
    const count = one('.ab-count', tour);
    const bar = one('.ab-prog', tour);
    const playBtn = one('[data-play]', tour);
    const WAIT = 4500;
    const pad = n => String(n).padStart(2, '0');
    let now = 0, timer = 0, settle = 0, touchHold = 0, target = null, sentAt = 0;
    let paused = quiet, hovering = false, focused = false, touching = false, visible = false;
    bar.style.setProperty('--d', WAIT + 'ms');

    const mark = i => {
      now = i;
      cards.forEach((c, j) => { c.classList.toggle('on', j === i); c.setAttribute('aria-current', j === i ? 'step' : 'false'); });
      count.textContent = pad(i + 1) + ' / ' + pad(cards.length);
    };
    const stop = () => { clearTimeout(timer); bar.classList.remove('run'); };
    const plan = () => {
      stop();
      if (paused || hovering || focused || touching || !visible || document.hidden) return;
      void bar.offsetWidth;            // chạy lại thanh tiến trình từ đầu
      bar.classList.add('run');
      timer = setTimeout(() => go(now + 1), WAIT);
    };
    const go = i => {
      i = (i + cards.length) % cards.length;
      target = cards[i].offsetLeft - cards[0].offsetLeft; sentAt = performance.now();
      track.scrollTo({ left: target, behavior: quiet ? 'auto' : 'smooth' });
      mark(i);
      plan();
    };
    const setPaused = p => {
      paused = p;
      playBtn.setAttribute('aria-pressed', String(!p));
      playBtn.setAttribute('aria-label', p ? 'Tiếp tục tự chuyển' : 'Tạm dừng tự chuyển');
      one('use', playBtn).setAttribute('href', p ? '#i-play' : '#i-pause');
      plan();
    };

    one('[data-prev]', tour).addEventListener('click', () => go(now - 1));
    one('[data-next]', tour).addEventListener('click', () => go(now + 1));
    playBtn.addEventListener('click', () => setPaused(!paused));
    cards.forEach((c, j) => c.addEventListener('click', () => go(j)));
    tour.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(now - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(now + 1); }
    });

    // người dùng tự vuốt/cuộn: khi cuộn xong thì đánh dấu thẻ đang ở đầu
    // (bỏ qua lúc trang đang tự cuộn tới thẻ vừa chọn, để thẻ không bị đánh dấu nhầm giữa chừng)
    track.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (target !== null) {
          const arrived = Math.abs(track.scrollLeft - target) < 4;
          if (!arrived && performance.now() - sentAt < 1500) return;
          target = null;
          if (arrived) return;
        }
        const step = cards[1].offsetLeft - cards[0].offsetLeft;
        const i = Math.min(cards.length - 1, Math.max(0, Math.round(track.scrollLeft / step)));
        if (i !== now) { mark(i); plan(); }
      }, 140);
    }, { passive: true });

    // dừng khi rê chuột / chạm / đang thao tác bàn phím trong khối
    tour.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; plan(); } });
    tour.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovering = false; plan(); } });
    tour.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      touching = true; target = null; clearTimeout(touchHold); plan();
    });
    const release = e => {
      if (e.pointerType === 'mouse') return;
      clearTimeout(touchHold);
      touchHold = setTimeout(() => { touching = false; plan(); }, 6000);
    };
    tour.addEventListener('pointerup', release);
    tour.addEventListener('pointercancel', release);
    tour.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { focused = true; plan(); } });
    tour.addEventListener('focusout', e => { if (!tour.contains(e.relatedTarget)) { focused = false; plan(); } });

    // chỉ tự chuyển khi khối đang nằm trên màn hình
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; plan(); }, { threshold: 0.35 }).observe(tour);
    } else { visible = true; }
    document.addEventListener('visibilitychange', plan);
    setPaused(paused);
    mark(0);
  }

  /* 3. Nguyên tắc biên tập: chọn thẻ bên trái để đổi nội dung bên phải */
  const tabs = all('.ab-tab');
  if (tabs.length) {
    const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
    const pick = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', e => {
        const last = tabs.length - 1;
        const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: last }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        pick((to + tabs.length) % tabs.length, true);
      });
    });
  }

  /* 4. Ảnh chưa có (ví dụ chuyên mục Multimedia): tải lên đúng tên tệp là tự hiện, chưa có thì giữ hình nền tạm */
  all('img[data-optional]').forEach(img => {
    const drop = () => img.remove();
    if (img.complete) { if (!img.naturalWidth) drop(); }
    else img.addEventListener('error', drop);
  });

  /* 5. Biểu mẫu liên hệ: gửi thật tới địa chỉ ghi ở data-action của thẻ <form> */
  const form = one('#ab-form');
  if (form) {
    const status = one('.ab-status', form);
    const btn = one('.ab-send', form);
    const label = one('span', btn);
    const show = (text, kind) => { status.textContent = text; status.className = 'ab-status' + (kind ? ' ' + kind : ''); };
    const fields = all('input[required]:not([type=checkbox]),textarea[required]', form);
    fields.forEach(f => f.addEventListener('input', () => f.classList.remove('bad')));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const wrong = fields.filter(f => !f.checkValidity());
      fields.forEach(f => f.classList.toggle('bad', wrong.includes(f)));
      if (wrong.length) { show('Bạn vui lòng điền đủ họ tên, email hợp lệ và nội dung lời nhắn.', 'err'); wrong[0].focus(); return; }
      const agree = one('[name="Đồng ý"]', form);
      if (!agree.checked) { show('Bạn vui lòng đánh dấu ô đồng ý trước khi gửi.', 'err'); agree.focus(); return; }

      const data = Object.fromEntries(new FormData(form));
      if (data._honey) return;                // ô bẫy chống thư rác: người thật không điền
      delete data._honey;
      const action = (form.dataset.action || '').trim();
      if (!action) { show('Biểu mẫu chưa được kết nối với hộp thư của ban biên tập. Bạn vui lòng thử lại sau.', 'err'); return; }

      btn.disabled = true; label.textContent = 'Đang gửi…'; show('', '');
      try {
        const res = await fetch(action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            ...data,
            _replyto: data.email,
            _subject: `[Xuất bản số Việt Nam] ${data['Chủ đề']} – ${data['Họ và tên']}`,
            _template: 'table'
          })
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || out.success === false || out.success === 'false') throw new Error(out.message || 'HTTP ' + res.status);
        form.reset();
        show('Cảm ơn bạn! Lời nhắn đã đến ban biên tập. Chúng tôi sẽ phản hồi trong vòng 3 ngày làm việc.', 'ok');
        say('Đã gửi lời nhắn đến ban biên tập');
      } catch (err) {
        show('Chưa gửi được lời nhắn. Bạn kiểm tra kết nối mạng rồi thử lại sau ít phút nhé.', 'err');
        console.warn('Gửi biểu mẫu chưa thành công:', err);
      } finally {
        btn.disabled = false; label.textContent = 'Gửi lời nhắn';
      }
    });
  }
})();
