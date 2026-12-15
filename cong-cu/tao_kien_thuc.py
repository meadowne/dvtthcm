"""Sinh TRI THỨC cho chatbox từ nội dung của web.

Ra 2 tệp (chạy lại mỗi khi thêm/sửa bài):
  web/api/_kien-thuc.js     cho hàm máy chủ api/chat.js: mỗi bài chia thành các đoạn ~600 ký tự để tìm đoạn liên quan.
                            (tệp bắt đầu bằng "_" nên Vercel không coi là đường dẫn /api riêng)
  web/chat-tra-cuu.json     cho chatbox.js ở CHẾ ĐỘ TRA CỨU (khi chưa có khóa AI / hết lượt / mất mạng / xem trên máy):
                            danh sách bài (tiêu đề, sapo, hashtag…), hỏi–đáp soạn sẵn, thuật ngữ, chuyên mục, liên hệ.

Nguồn (chọn MỘT trong hai):
  A. cong-cu/du-lieu/bai-viet.json – danh sách bài, mỗi bài:
       {"id": "tt-01", "title": "...", "url": "ten-trang.html", "cm": "Tin tức", "sub": "tiểu mục (có thể rỗng)",
        "date": "2026-12-15", "author": "...", "tags": ["..."], "sapo": "...", "hot": false,
        "noi_dung": "đoạn 1\\n\\n## Tiêu đề nhỏ\\n\\nđoạn 2\\n- ý 1\\n- ý 2"}
     (nội dung là chữ thuần; dòng "## " là tiêu đề nhỏ, dòng "- " là gạch đầu dòng; HTML cũng được – sẽ bị bỏ thẻ)
  B. --html <thư mục web>: tự đọc mọi tệp .html (bỏ menu, đầu/chân trang, script). Trang có thẻ <article> thì chỉ lấy
     trong <article>, không thì <main>, không thì <body>. Trang ít chữ (< 400 ký tự) bị bỏ. Trang không muốn đưa vào
     chatbox: thêm <meta name="chatbox" content="bo-qua"> hoặc liệt kê ở BO_QUA bên dưới.
Thông tin chung của web: cong-cu/du-lieu/thong-tin-web.json (giới thiệu, liên hệ, chuyên mục, hỏi–đáp, thuật ngữ).

Chạy (từ thư mục chứa cong-cu/ và web/):
  python -I cong-cu/tao_kien_thuc.py               # nguồn A
  python -I cong-cu/tao_kien_thuc.py --html web    # nguồn B
"""
import glob
import html
import json
import os
import re
import sys
from html.parser import HTMLParser

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# thư mục gốc web: biến môi trường WEB_GOC, hoặc <gốc>/web nếu có (như mẫu), không thì chính <gốc> (cong-cu/ nằm ngay trong repo web)
WEB = os.environ.get("WEB_GOC") or (os.path.join(GOC, "web") if os.path.isdir(os.path.join(GOC, "web")) else GOC)
DU_LIEU = os.path.join(GOC, "cong-cu", "du-lieu")
BO_QUA = {"404.html", "search.html", "demo.html"}   # SỬA: trang không đưa vào tri thức chatbox


def thuan(s):
    """bỏ thẻ HTML, giải mã &amp;…, gộp khoảng trắng"""
    s = re.sub(r"<[^>]+>", " ", str(s or ""))
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def ngay_vn(d):
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", d or "")
    return "%s/%s/%s" % (m.group(3), m.group(2), m.group(1)) if m else (d or "")


def chia_doan(cac_y, dai=650, toi_da=900):
    """gộp các đoạn/ý liên tiếp thành khúc ~600 ký tự; đoạn quá dài thì cắt ở dấu chấm gần mốc 700"""
    khuc, cur = [], ""
    for d in cac_y:
        d = re.sub(r"\s+", " ", d).strip()
        if not d:
            continue
        if cur and len(cur) + len(d) > dai:
            khuc.append(cur)
            cur = ""
        cur = (cur + "\n" + d).strip() if cur else d
        while len(cur) > toi_da:
            cat = max(cur.rfind(". ", 0, 760), 500)
            khuc.append(cur[:cat + 1].strip())
            cur = cur[cat + 1:].strip()
    if cur:
        khuc.append(cur)
    return khuc


# ---------------------------------------------------------------- nguồn A: bai-viet.json
def doc_json():
    p = os.path.join(DU_LIEU, "bai-viet.json")
    bai = json.load(open(p, encoding="utf-8"))
    for a in bai:
        y = [thuan(a.get("sapo", ""))]
        for dong in re.split(r"\n+", a.get("noi_dung", "")):
            dong = dong.strip()
            if dong.startswith("## "):
                y.append("## " + thuan(dong[3:]))
            elif dong.startswith("- "):
                y.append("- " + thuan(dong[2:]))
            else:
                y.append(thuan(dong))
        a["_y"] = y
    return bai


# ---------------------------------------------------------------- nguồn B: đọc trang HTML
class DocTrang(HTMLParser):
    """Gom chữ theo khối (đoạn, tiêu đề, mục danh sách…) trong <article>, <main>, <body>; bỏ hẳn các vùng không phải nội dung."""
    BO = {"script", "style", "noscript", "svg", "nav", "header", "footer", "aside", "form", "button", "template", "iframe", "select", "textarea", "dialog"}
    RONG = {"meta", "link", "br", "img", "input", "hr", "source", "wbr", "area", "base", "col", "embed", "track"}   # thẻ không có thẻ đóng
    KHOI = {"p", "li", "h1", "h2", "h3", "h4", "blockquote", "td", "th", "figcaption", "dd", "dt"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.bo_the, self.bo_sau = None, 0      # vùng đang bỏ qua: tên thẻ gốc + độ sâu thẻ cùng tên lồng nhau
        self.vung = {"article": [], "main": [], "body": []}
        self.trong = {"article": 0, "main": 0, "body": 0}
        self.khoi = None
        self.chu = []
        self.title = ""
        self.h1 = ""
        self.meta = {}
        self._title = False
        self._h1 = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and (a.get("name") or a.get("property")):
            self.meta[(a.get("name") or a.get("property")).lower()] = a.get("content") or ""
        if tag == "title":
            self._title = True
        if self.bo_the:
            if tag == self.bo_the:
                self.bo_sau += 1
            return
        if tag not in self.RONG and (tag in self.BO or "chatbox-bo-qua" in (a.get("class") or "")):
            self.ket_khoi()
            self.bo_the, self.bo_sau = tag, 1
            return
        if tag == "br":   # <br> là một khoảng trắng (tiêu đề "Đến với tư tưởng<br>Hồ Chí Minh")
            if self._h1:
                self.h1 += " "
            if self.khoi:
                self.chu.append(" ")
        if tag in self.trong:
            self.trong[tag] += 1
        if tag == "h1":
            self._h1 = True
        if tag in self.KHOI:
            self.ket_khoi()
            self.khoi = tag
            self.chu = []

    def handle_endtag(self, tag):
        if tag == "title":
            self._title = False
        if self.bo_the:
            if tag == self.bo_the:
                self.bo_sau -= 1
                if not self.bo_sau:
                    self.bo_the = None
            return
        if tag == "h1":
            self._h1 = False
        if tag == self.khoi:
            self.ket_khoi()
        if tag in self.trong and self.trong[tag]:
            self.trong[tag] -= 1

    def handle_data(self, data):
        if self._title:
            self.title += data
        if self.bo_the:
            return
        if self._h1:
            self.h1 += data
        if self.khoi:
            self.chu.append(data)

    def ket_khoi(self):
        if self.khoi:
            s = re.sub(r"\s+", " ", "".join(self.chu)).strip()
            if s:
                if self.khoi in ("h2", "h3", "h4"):
                    s = "## " + s
                elif self.khoi == "li":
                    s = "- " + s
                for v, n in self.trong.items():
                    if n:
                        self.vung[v].append(s)
        self.khoi = None
        self.chu = []


def muc_luc_app(thu_muc):
    """RIÊNG WEB NÀY: tên chương lấy từ mảng T trong js/app.js (nguồn duy nhất của mục lục) → {tệp: (tên chương, "Chương n")}.
    Thẻ <h1> của chương nằm trong <header> (bị bỏ khi đọc) và viết HOA, nên không dùng làm tên bài được."""
    try:
        s = open(os.path.join(thu_muc, "js", "app.js"), encoding="utf-8").read()
        T = [t for nhom in json.loads(re.search(r"const T=(\[\[.*?\]\]);", s).group(1)) for t in nhom]
        sp = [int(x) for x in re.findall(r"\d+", re.search(r"SP=\[([\d,\s]*)\]", s).group(1))]
    except (OSError, AttributeError, ValueError):
        return {}
    ra = {}
    for i, t in enumerate(T):
        tep = ("trang-trach-nhiem", "loi-gioi-thieu")[i] + ".html" if i < 2 else "c%d.html" % (i - 1)
        ra[tep] = (t, "Phần mở đầu" if i < 2 else "Chương đặc biệt" if i in sp else "Chương %d" % (i - 1))
    return ra


def cat_ngan(s, n=240):
    s = re.sub(r"\s+", " ", s).strip()
    return s if len(s) <= n else s[:s.rfind(" ", 0, n)].rstrip(",;:") + "…"


def doc_html(thu_muc):
    bai = []
    ML = muc_luc_app(thu_muc)
    for p in sorted(glob.glob(os.path.join(thu_muc, "**", "*.html"), recursive=True)):
        ten = os.path.relpath(p, thu_muc).replace(os.sep, "/")
        if os.path.basename(ten) in BO_QUA:
            continue
        d = DocTrang()
        d.feed(open(p, encoding="utf-8", errors="replace").read())
        d.ket_khoi()
        if d.meta.get("chatbox") == "bo-qua" or "noindex" in d.meta.get("robots", ""):
            continue
        y = d.vung["article"] or d.vung["main"] or d.vung["body"]
        tieu_de = thuan(d.h1) or re.split(r" \| | · ", thuan(d.title))[0]
        cm, sub = d.meta.get("article:section", ""), ""
        if ten in ML:   # chương sách: tên chuẩn từ mục lục; "Chương n" để ở tiểu mục (được tìm cùng đoạn: hỏi "chương 5" khớp đúng chương)
            tieu_de, sub = ML[ten]
            cm = cm or "Sách"
        elif ten == "index.html":
            sub = "Trang chủ"
        y = [s for s in y if s != tieu_de]
        if sum(len(s) for s in y) < 400:
            continue
        # trang không có <meta name="description"> → lấy vài câu đầu làm tóm tắt (cho chế độ tra cứu tìm bài và trả lời "chương này")
        sapo = d.meta.get("description", "") or cat_ngan(" ".join(s.lstrip("#- ") for s in y[:3]))
        dau = sapo.rstrip("…. ").strip()[:80]
        lap = bool(dau) and any(s.startswith(dau) for s in y[:3])   # mô tả trang thường là đoạn đầu bài cắt ngắn → khỏi lặp
        bai.append({"id": re.sub(r"\.html$", "", ten).replace("/", "-"), "title": tieu_de, "url": ten,
                    "cm": cm, "sub": sub, "date": (d.meta.get("article:published_time", "") or "")[:10],
                    "author": d.meta.get("author", ""), "tags": [t.strip() for t in d.meta.get("keywords", "").split(",") if t.strip()],
                    "sapo": sapo, "_y": ([sapo] if sapo and not lap else []) + y})
    return bai


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if "--html" in sys.argv:
        i = sys.argv.index("--html")
        thu_muc = os.path.abspath(sys.argv[i + 1] if len(sys.argv) > i + 1 else WEB)
        bai = doc_html(thu_muc)
    else:
        bai = doc_json()
    tt = json.load(open(os.path.join(DU_LIEU, "thong-tin-web.json"), encoding="utf-8"))
    ds = []
    for a in sorted(bai, key=lambda a: a["id"]):
        ds.append({"id": a["id"], "title": thuan(a["title"]), "url": a["url"], "cm": a.get("cm", ""), "sub": a.get("sub", ""),
                   "date": ngay_vn(a.get("date", "")), "author": a.get("author", ""), "tags": a.get("tags", []),
                   "chunks": chia_doan(a["_y"])})
    kt = {"about": tt["gioi_thieu"], "contact": tt["lien_he"], "sections": "; ".join("%s (%s)" % (c["ten"], c["mo_ta"]) for c in tt["chuyen_muc"]),
          "articles": ds}
    os.makedirs(os.path.join(WEB, "api"), exist_ok=True)
    with open(os.path.join(WEB, "api", "_kien-thuc.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("/* TRI THỨC CHO CHATBOX AI – tạo tự động bởi cong-cu/tao_kien_thuc.py (%d bài). Không sửa tay. */\n" % len(ds))
        f.write("module.exports = %s;\n" % json.dumps(kt, ensure_ascii=False, separators=(",", ":")))
    tra_cuu = {
        "about": tt["gioi_thieu"], "contact": tt["lien_he"], "contact_link": tt.get("lien_he_link", ""),
        "qa": tt.get("hoi_dap", []), "terms": tt.get("thuat_ngu", []),
        "sections": [{"name": c["ten"], "href": c["href"], "d": c["mo_ta"], "k": c.get("tu_khoa", [])} for c in tt["chuyen_muc"]],
        "articles": [{"id": a["id"], "title": thuan(a["title"]), "url": a["url"], "cm": a.get("cm", ""), "sub": a.get("sub", ""),
                      "date": a.get("date", ""), "tags": a.get("tags", []), "sapo": thuan(a.get("sapo", ""))[:300], "hot": bool(a.get("hot"))}
                     for a in bai]
    }
    with open(os.path.join(WEB, "chat-tra-cuu.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(tra_cuu, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    so_doan = sum(len(a["chunks"]) for a in ds)
    print("Tri thức chatbox: %d bài, %d đoạn → %s (%d KB) + chat-tra-cuu.json"
          % (len(ds), so_doan, os.path.join(WEB, "api", "_kien-thuc.js"), os.path.getsize(os.path.join(WEB, "api", "_kien-thuc.js")) // 1024))


if __name__ == "__main__":
    main()
