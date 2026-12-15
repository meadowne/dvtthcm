"""Sinh BỘ DỊCH GIAO DIỆN + BẢNG THUẬT NGỮ cho đa ngôn ngữ.

Nguồn: cong-cu/tu-dien/*.txt – mỗi dòng một chuỗi: tiếng Việt ¦ en ¦ zh-CN ¦ zh-TW ¦ ja ¦ ko ¦ fr ¦ de ¦ es ¦ ru ¦ th ¦ id ¦ ms ¦ pt ¦ ar ¦ hi
       (16 cột theo NGON_NGU, phân cách bằng ký tự ¦ – KHÔNG dùng | vì chữ có thể chứa |). Dòng bắt đầu bằng # là ghi chú.
       Cột để trống = chưa có bản dịch (i18n.js sẽ nhờ AI dịch chuỗi đó).
       Tệp tên bắt đầu bằng "thuat-ngu" là BẢNG THUẬT NGỮ (không vào giao diện, chỉ để dặn AI dịch đúng thuật ngữ);
       cột tiếng Việt có thể ghi nhiều cách gọi cách nhau " / " (vd. "Sách nói / Audiobook").
Ra:
  web/locales/index.json      danh sách ngôn ngữ (mã, tên bản địa, tên tiếng Việt, tên tiếng Anh, chiều chữ)
  web/locales/<mã>.json       { "chuỗi tiếng Việt": "bản dịch" } – i18n.js tra đúng NGUYÊN VĂN chuỗi hiển thị (đã gộp khoảng trắng)
  web/api/_thuat-ngu.js       bảng thuật ngữ cho hàm dịch AI api/dich.js
Chuỗi có {n} là mẫu: {n} thay cho một số bất kỳ (vd. "Khoảng {n} phút đọc").
THÊM NGÔN NGỮ: thêm một dòng vào NGON_NGU, thêm một cột vào MỌI dòng của tu-dien/*.txt, thêm mã + tên tiếng Anh vào
LANGS của web/api/_cau-hinh.js, chạy lại.
Chạy: python -I cong-cu/tao_locales.py
"""
import glob
import json
import os
import sys

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# thư mục gốc web: biến môi trường WEB_GOC, hoặc <gốc>/web nếu có (như mẫu), không thì chính <gốc> (cong-cu/ nằm ngay trong repo web)
WEB = os.environ.get("WEB_GOC") or (os.path.join(GOC, "web") if os.path.isdir(os.path.join(GOC, "web")) else GOC)
TD = os.path.join(GOC, "cong-cu", "tu-dien")

# mã, tên bản địa, tên tiếng Việt, tên tiếng Anh, chiều chữ – THỨ TỰ = thứ tự cột trong tu-dien/*.txt và thứ tự trong bảng chọn
NGON_NGU = [
    ("vi", "Tiếng Việt", "Tiếng Việt", "Vietnamese", "ltr"),
    ("en", "English", "Tiếng Anh", "English", "ltr"),
    ("zh-CN", "简体中文", "Tiếng Trung giản thể", "Chinese (Simplified)", "ltr"),
    ("zh-TW", "繁體中文", "Tiếng Trung phồn thể", "Chinese (Traditional)", "ltr"),
    ("ja", "日本語", "Tiếng Nhật", "Japanese", "ltr"),
    ("ko", "한국어", "Tiếng Hàn", "Korean", "ltr"),
    ("fr", "Français", "Tiếng Pháp", "French", "ltr"),
    ("de", "Deutsch", "Tiếng Đức", "German", "ltr"),
    ("es", "Español", "Tiếng Tây Ban Nha", "Spanish", "ltr"),
    ("ru", "Русский", "Tiếng Nga", "Russian", "ltr"),
    ("th", "ภาษาไทย", "Tiếng Thái", "Thai", "ltr"),
    ("id", "Bahasa Indonesia", "Tiếng Indonesia", "Indonesian", "ltr"),
    ("ms", "Bahasa Melayu", "Tiếng Mã Lai", "Malay", "ltr"),
    ("pt", "Português", "Tiếng Bồ Đào Nha", "Portuguese", "ltr"),
    ("ar", "العربية", "Tiếng Ả Rập", "Arabic", "rtl"),
    ("hi", "हिन्दी", "Tiếng Hindi", "Hindi", "ltr"),
]


def doc_tep(tep, ma):
    """→ danh sách dòng (mỗi dòng = list 16 cột) + số dòng lỗi"""
    dong_ok, loi = [], 0
    for so, dong in enumerate(open(tep, encoding="utf-8"), 1):
        dong = dong.strip()
        if not dong or dong.startswith("#"):
            continue
        cot = [" ".join(c.split()) for c in dong.split("¦")]   # gộp khoảng trắng như i18n.js
        if len(cot) != len(ma):
            print("  ! %s dòng %d: %d cột (cần %d)" % (os.path.basename(tep), so, len(cot), len(ma)))
            loi += 1
            continue
        dong_ok.append(cot)
    return dong_ok, loi


def tao():
    ma = [n[0] for n in NGON_NGU]
    bang = {m: {} for m in ma[1:]}
    thuat_ngu, loi, trung = [], 0, 0
    for tep in sorted(glob.glob(os.path.join(TD, "*.txt"))):
        dong, l = doc_tep(tep, ma)
        loi += l
        if os.path.basename(tep).startswith("thuat-ngu"):
            thuat_ngu += [dict(zip(ma, cot)) for cot in dong]
            continue
        for cot in dong:
            if cot[0] in bang["en"]:
                trung += 1
            for m, c in zip(ma[1:], cot[1:]):
                if c:
                    bang[m][cot[0]] = c
    os.makedirs(os.path.join(WEB, "locales"), exist_ok=True)
    for m, d in bang.items():
        with open(os.path.join(WEB, "locales", m + ".json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump(d, f, ensure_ascii=False, indent=0, sort_keys=True)
            f.write("\n")
    ds = [{"ma": m, "ten": t, "vi": v, "en": e, "dir": d} for m, t, v, e, d in NGON_NGU]
    with open(os.path.join(WEB, "locales", "index.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"_ghi_chu": "Danh sách ngôn ngữ – sinh bởi cong-cu/tao_locales.py. Mỗi mã có tệp <mã>.json cùng thư mục (trừ vi).",
                   "ngon_ngu": ds, "so_chuoi": len(bang["en"])}, f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.makedirs(os.path.join(WEB, "api"), exist_ok=True)
    with open(os.path.join(WEB, "api", "_thuat-ngu.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("/* BẢNG THUẬT NGỮ cho hàm dịch api/dich.js – tạo tự động từ cong-cu/tu-dien/thuat-ngu*.txt bởi cong-cu/tao_locales.py. Không sửa tay. */\n")
        f.write("module.exports = %s;\n" % json.dumps(thuat_ngu, ensure_ascii=False, separators=(",", ":")))
    thieu = {m: sum(1 for k in bang["en"] if k not in d) for m, d in bang.items() if m != "en"}
    thieu = {m: n for m, n in thieu.items() if n}
    print("Bộ dịch giao diện: %d chuỗi × %d ngôn ngữ; thuật ngữ: %d%s%s%s" % (
        len(bang["en"]), len(bang), len(thuat_ngu),
        (" – %d dòng lỗi" % loi) if loi else "", (" – %d chuỗi trùng (dòng sau đè dòng trước)" % trung) if trung else "",
        (" – còn thiếu: " + ", ".join("%s %d" % x for x in thieu.items())) if thieu else ""))
    return loi


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(1 if tao() else 0)
