/* CẤU HÌNH CHUNG cho hàm chatbox (api/chat.js) và hàm dịch (api/dich.js).
 * ĐÂY LÀ TỆP DUY NHẤT PHẢI SỬA KHI ĐƯA SANG DỰ ÁN MỚI (phía máy chủ). Mọi chỗ có "SỬA" đều phải thay cho đúng web mới.
 * Tệp bắt đầu bằng dấu "_" nên Vercel KHÔNG coi là một đường dẫn /api riêng (chỉ để các hàm khác require).
 */
module.exports = {
  /* Tên web (giữ nguyên khi dịch) và một câu mô tả web bằng tiếng Anh (cho lời dặn người dịch AI) */
  TEN_WEB: 'Đến với tư tưởng Hồ Chí Minh',
  MO_TA_TIENG_ANH: 'a Vietnamese multimedia e-book website presenting the book "Đến với tư tưởng Hồ Chí Minh" (Approaching Ho Chi Minh Thought) by the revolutionary journalist and writer Trần Bạch Đằng, published by Tre Publishing House; the e-book was built by a student group (Nhóm 5) for study purposes',

  /* Tên miền được phép gọi /api (chặn web khác dùng ké khóa AI của mình).
     dvtthcm.vercel.app là tên miền Vercel mặc định của dự án. localhost/127.0.0.1 để thử trên máy. */
  HOSTS: ['dvtthcm.io.vn', 'www.dvtthcm.io.vn', 'dvtthcm.vercel.app', 'localhost', '127.0.0.1'],
  /* bản xem trước (preview) của Vercel có tên kiểu dvtthcm-git-nhanh-taikhoan.vercel.app */
  HOST_RE: /^dvtthcm[\w-]*\.vercel\.app$/,

  /* Tên riêng, thương hiệu luôn GIỮ NGUYÊN khi dịch (AI được dặn không dịch) */
  GIU_NGUYEN: ['Đến với tư tưởng Hồ Chí Minh', 'Trần Bạch Đằng', 'Nhà xuất bản Trẻ', 'NXB Trẻ'],

  /* Chatbox: giới hạn chống lạm dụng */
  CHAT: {
    CAU_TOI_DA: 500,          // số ký tự tối đa của một câu hỏi
    LUOT_NHO: 6,              // số tin nhắn hội thoại cũ gửi kèm (3 hỏi + 3 đáp)
    MOI_PHUT_MOI_IP: 12,      // số câu hỏi tối đa mỗi phút mỗi địa chỉ IP
    TONG_THOI_GIAN_MS: 24000, // cả lượt hỏi (tra Wikipedia + gọi AI) phải xong trong khoảng này (hàm Vercel tối đa 30 giây)
    TRA_WIKIPEDIA: true,      // câu kiến thức chung mà web không có → tra Wikipedia tiếng Việt (miễn phí, không cần khóa)
    WIKI_UA: 'dvtthcm-chatbot/1.0 (+https://dvtthcm.io.vn)'   // Wikipedia yêu cầu User-Agent có tên + địa chỉ web
  },

  /* Dịch: giới hạn chống lạm dụng */
  DICH: {
    DOAN_TOI_DA: 40,          // số đoạn tối đa mỗi lần gọi
    KY_TU_TOI_DA: 9000,       // tổng ký tự tối đa mỗi lần gọi
    MOI_PHUT_MOI_IP: 30
  },

  /* Ngôn ngữ dịch AI hỗ trợ: mã → tên tiếng Anh (đưa vào lời dặn). Phải khớp danh sách trong cong-cu/tao_locales.py */
  LANGS: {
    en: 'English', 'zh-CN': 'Simplified Chinese', 'zh-TW': 'Traditional Chinese (Taiwan)', ja: 'Japanese', ko: 'Korean',
    fr: 'French', de: 'German', es: 'Spanish', ru: 'Russian', th: 'Thai', id: 'Indonesian', ms: 'Malay',
    pt: 'Portuguese (Brazil)', ar: 'Arabic', hi: 'Hindi', vi: 'Vietnamese'
  }
};
