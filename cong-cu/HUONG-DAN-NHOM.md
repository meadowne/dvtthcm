# Hướng dẫn nhanh cho nhóm: chatbox AI, đa ngôn ngữ, lật sách

Thư mục `cong-cu/` chỉ dùng trên máy. `.vercelignore` chặn nó nên không bị đưa lên web.
Cần cài **Node 18+** và **Python 3.8+**. Không cần `npm install`.
Mọi lệnh dưới đây chạy trong thư mục gốc web (nơi có `index.html`).

## 1. Các tệp mới thêm

| Tệp | Làm gì |
|---|---|
| `api/chat.js` | Hàm máy chủ `/api/chat` cho chatbox: tìm đoạn liên quan trong sách, tra Wikipedia khi cần, rồi hỏi AI (Groq) |
| `api/dich.js` | Hàm máy chủ `/api/dich`: dịch nội dung bằng AI |
| `api/_cau-hinh.js` | **Cấu hình máy chủ**: tên web, tên miền được phép, giới hạn, danh sách ngôn ngữ |
| `api/_groq.js` | Gọi Groq với nhiều khóa và nhiều mô hình |
| `api/_kien-thuc.js`, `chat-tra-cuu.json` | Tri thức của chatbox. **Sinh tự động, không sửa tay** |
| `api/_thuat-ngu.js`, `locales/*.json` | Bộ dịch giao diện và bảng thuật ngữ. **Sinh tự động, không sửa tay** |
| `chatbox.js`, `chatbox.css` | Giao diện chatbox (nút chat đỏ ở góc phải dưới) |
| `i18n-nap.js`, `i18n.js`, `language.css` | Đa ngôn ngữ (nút quả địa cầu, 16 ngôn ngữ) |
| `vercel.json`, `.vercelignore` | Cho hàm chạy tối đa 30 giây; không deploy thư mục `cong-cu/` |

Cấu hình phía trình duyệt (lời chào, gợi ý của chatbox, đường dẫn đa ngôn ngữ) nằm ở **đầu `js/app.js`**.

## 2. Thêm hoặc sửa một chương

1. Sửa hoặc thêm tệp `cN.html` như trước. Nếu thêm chương mới, thêm tên chương vào mảng `T` ở đầu `js/app.js`. Chatbox cũng lấy tên chương từ mảng này.
2. Gắn lớp `chatbox-bo-qua` cho phần câu hỏi tương tác (`<section class="quiz chatbox-bo-qua">`) để AI không lẫn câu trắc nghiệm vào tư liệu.
3. Chạy lại tri thức cho chatbox:
   ```powershell
   python -I cong-cu/tao_kien_thuc.py --html .
   ```
4. Đẩy lên cả `api/_kien-thuc.js` và `chat-tra-cuu.json`.

Muốn sửa phần giới thiệu, liên hệ, hỏi–đáp soạn sẵn hay thuật ngữ của chatbox: sửa `cong-cu/du-lieu/thong-tin-web.json`, rồi chạy lại lệnh ở bước 3.

## 3. Thêm hoặc sửa chữ giao diện cần dịch sẵn

Bộ dịch nằm ở `cong-cu/tu-dien/*.txt`. Mỗi dòng có 16 cột cách nhau bằng ` ¦ `, theo thứ tự:
tiếng Việt, en, zh-CN, zh-TW, ja, ko, fr, de, es, ru, th, id, ms, pt, ar, hi.

- Cột tiếng Việt phải **trùng nguyên văn** chữ hiện trên trang, kể cả dấu câu và chữ hoa.
- `{n}` thay cho một số bất kỳ, ví dụ `Chương {n} · Trang {n}/{n}`.
- Chữ nào chưa có trong bộ dịch sẽ được AI dịch khi người xem đọc.

Sửa xong thì chạy:
```powershell
python -I cong-cu/tao_locales.py
```
Kết quả phải không còn "dòng lỗi". Sau đó đẩy lên thư mục `locales/` và `api/_thuat-ngu.js`.

Bảng thuật ngữ cho AI dịch nằm ở `cong-cu/tu-dien/thuat-ngu.txt` (55 thuật ngữ).

## 4. Thử trên máy trước khi đẩy

```powershell
node cong-cu/thu_gia_lap.js
```
Lệnh này chạy bộ thử tự động. Kết quả phải là **0 LỖI**.

```powershell
node cong-cu/may_chu_thu.js --gia-lap
```
Lệnh này mở máy chủ thử ở http://localhost:8780 với AI giả lập, không tốn lượt. Thêm `--het-luot` để thử trường hợp hết lượt.

## 5. Bật AI thật (người giữ tài khoản Vercel làm, chỉ làm một lần)

1. Tạo khóa tại https://console.groq.com → API Keys → Create API Key. Khóa có dạng `gsk_…` và chỉ hiện một lần.
2. Mở https://vercel.com → dự án `dvtthcm` → Settings → Environment Variables:
   - Key: `GROQ_API_KEY_1`
   - Value: dán khóa
   - Môi trường: chọn Production và Preview → Save.
3. Vào Deployments → dòng trên cùng → ⋯ → **Redeploy**.
4. Kiểm: mở https://dvtthcm.io.vn/api/chat, phải thấy `"configured":true`.

**Không bao giờ** ghi khóa vào code, gửi qua tin nhắn hay đưa lên GitHub.

Gói miễn phí tính lượt theo tài khoản Groq, chatbox và dịch dùng chung lượt. Dịch cả một chương dài tốn nhiều lượt. Khi thuyết trình, nên mở trước các trang sẽ chiếu ở ngôn ngữ đó: bản dịch được lưu trên máy nên lần sau hiện ngay.

## 6. Lật sách 3D và tiếng lật trang

- Code nằm trong `js/app.js` (tìm `LẬT TRANG 3D` và `TIẾNG LẬT GIẤY`); CSS nằm cuối `css/style.css`.
- Thời gian lật: biến `dur` trong hàm `lat3d` (780 ms khi 2 trang, 560 ms khi 1 trang).
- Âm lượng: `out.gain.value` trong `SFX`. Người đọc tự bật/tắt ở bảng Tùy chỉnh → "Âm thanh lật trang".
- Máy bật "giảm chuyển động" sẽ chỉ trượt nhẹ, không lật 3D.

## 7. Khi đưa lên GitHub bằng giao diện web

Nhớ tải lên đủ các tệp và thư mục mới:
- thư mục `api/` và `locales/`
- `chatbox.js`, `chatbox.css`, `chat-tra-cuu.json`
- `i18n-nap.js`, `i18n.js`, `language.css`
- `vercel.json`, `.vercelignore`
- và các tệp `.html`, `js/app.js`, `css/style.css` đã sửa

Thiếu thư mục `api/` thì chatbox chỉ chạy ở chế độ tra cứu và nội dung không được dịch.
