/* NẠP ĐA NGÔN NGỮ (rất nhẹ – gắn vào MỌI trang: <script src="/i18n-nap.js" defer></script>).
   – Bấm nút có thuộc tính data-lang → tải i18n.js + language.css rồi mở bảng chọn 16 ngôn ngữ.
   – Người xem đã chọn ngôn ngữ khác tiếng Việt (localStorage "site-lang") → tải ngay để dịch trang.
   Trang tiếng Việt không tốn thêm gì: i18n.js (~22 KB) chỉ tải khi cần.
   Nút mẫu: <button type="button" class="langbtn" data-lang aria-label="Ngôn ngữ">🌐<span class="langcode"></span></button> */
(() => {
  const GOC = (window.I18N_CAU_HINH && window.I18N_CAU_HINH.goc) || '/';
  const napJs = src => (napJs.c = napJs.c || {})[src] || (napJs.c[src] = new Promise((ok, loi) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => { delete napJs.c[src]; s.remove(); loi(new Error(src)); };
    document.head.appendChild(s);
  }));
  const napCss = href => { if (!document.querySelector(`link[href="${href}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } };
  const moi = () => { napCss(GOC + 'language.css'); return napJs(GOC + 'i18n.js'); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lang]');
    if (!b) return;
    e.preventDefault();
    moi().then(() => window.siteI18n.openPicker(b)).catch(() => alert('Chưa tải được bảng chọn ngôn ngữ. Kiểm tra kết nối mạng rồi thử lại.'));
  });
  try {
    const L = localStorage.getItem('site-lang');
    if (L && L !== 'vi') moi().catch(() => { });
  } catch (e) { /* trình duyệt chặn lưu trữ: giữ tiếng Việt */ }
})();
