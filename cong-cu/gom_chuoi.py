"""Gom CHUỖI GIAO DIỆN cần dịch sẵn từ các trang HTML của web → cong-cu/du-lieu/chuoi-can-dich.txt

Lấy: chữ trong <header>, <nav>, <footer>, <button>, <label>, <summary>, <th>, <option>, <legend>, <figcaption> ngắn;
thuộc tính aria-label, title, placeholder; tiêu đề tab (phần trước " | "); và chữ ngắn (≤ 80 ký tự) lặp lại ở ≥ 2 trang.
Bỏ: chuỗi đã có trong cong-cu/tu-dien/*.txt, chuỗi không có chữ cái, chuỗi trong phần tử translate="no".
Kết quả xếp theo số trang có chuỗi (hay gặp nhất trước). Mỗi dòng có sẵn dấu ¦ ở cuối để agent điền 15 bản dịch
rồi chép vào tu-dien/1-giao-dien.txt (hoặc tệp tu-dien mới), sau đó chạy tao_locales.py.
Chuỗi do JavaScript tạo ra (thông báo, nút vẽ bằng JS) không có trong HTML: tìm trong tệp .js (textContent, toast(...)…).
Chạy: python -I cong-cu/gom_chuoi.py [thư mục web]
"""
import glob
import os
import re
import sys
from html.parser import HTMLParser

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GIAO_DIEN = {"header", "nav", "footer", "button", "label", "summary", "th", "option", "legend", "figcaption", "dialog"}
BO = {"script", "style", "noscript", "svg", "code", "pre", "textarea"}
RONG = {"meta", "link", "br", "img", "input", "hr", "source", "wbr", "area", "base", "col", "embed", "track"}


class Gom(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ngan = []          # (chuỗi, là giao diện?)
        self.mo = []            # ngăn xếp thẻ đang mở: (tên, bỏ qua?, giao diện?)
        self.title = ""
        self._t = False

    def bo(self):
        return any(x[1] for x in self.mo)

    def gd(self):
        return any(x[2] for x in self.mo)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._t = True
        bo_qua = tag in BO or a.get("translate") == "no" or "notranslate" in (a.get("class") or "")
        if not bo_qua and not self.bo():
            for k in ("aria-label", "title", "placeholder"):
                if a.get(k):
                    self.ngan.append((a[k], True))
        if tag not in RONG:
            self.mo.append((tag, bo_qua, tag in GIAO_DIEN))

    def handle_endtag(self, tag):
        if tag == "title":
            self._t = False
        for i in range(len(self.mo) - 1, -1, -1):   # đóng tới thẻ cùng tên gần nhất (HTML hay thiếu thẻ đóng)
            if self.mo[i][0] == tag:
                del self.mo[i:]
                break

    def handle_data(self, data):
        if self._t:
            self.title += data
            return
        if self.bo():
            return
        s = " ".join(data.split())
        if s:
            self.ngan.append((s, self.gd()))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    mac_dinh = os.environ.get("WEB_GOC") or (os.path.join(GOC, "web") if os.path.isdir(os.path.join(GOC, "web")) else GOC)
    web = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else mac_dinh)
    da_co = set()
    for tep in glob.glob(os.path.join(GOC, "cong-cu", "tu-dien", "*.txt")):
        for d in open(tep, encoding="utf-8"):
            if d.strip() and not d.startswith("#"):
                da_co.add(" ".join(d.split("¦")[0].split()))
    dem, gd = {}, set()
    trang = sorted(glob.glob(os.path.join(web, "**", "*.html"), recursive=True))
    for p in trang:
        g = Gom()
        g.feed(open(p, encoding="utf-8", errors="replace").read())
        ds = list(g.ngan)
        if g.title.strip():
            ds.append((" ".join(g.title.split()).split(" | ")[0], True))
        for s, la_gd in set(ds):
            if not re.search(r"[A-Za-zÀ-ỹ]", s) or s in da_co or len(s) > 300:
                continue
            dem[s] = dem.get(s, 0) + 1
            if la_gd:
                gd.add(s)
    chon = [s for s in dem if s in gd or (dem[s] >= 2 and len(s) <= 80)]
    chon.sort(key=lambda s: (-dem[s], s))
    os.makedirs(os.path.join(GOC, "cong-cu", "du-lieu"), exist_ok=True)
    ra = os.path.join(GOC, "cong-cu", "du-lieu", "chuoi-can-dich.txt")
    with open(ra, "w", encoding="utf-8", newline="\n") as f:
        f.write("# %d chuỗi giao diện chưa có trong tu-dien/ (gom từ %d trang). Số trong ngoặc = số trang có chuỗi.\n" % (len(chon), len(trang)))
        f.write("# Điền 15 bản dịch theo thứ tự: en ¦ zh-CN ¦ zh-TW ¦ ja ¦ ko ¦ fr ¦ de ¦ es ¦ ru ¦ th ¦ id ¦ ms ¦ pt ¦ ar ¦ hi, xóa phần (n), chép sang tu-dien/.\n")
        for s in chon:
            f.write("%s ¦   (%d)\n" % (s, dem[s]))
    print("Gom được %d chuỗi chưa dịch từ %d trang → %s" % (len(chon), len(trang), ra))


if __name__ == "__main__":
    main()
