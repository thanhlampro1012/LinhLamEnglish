# Linh & Lâm: từ điển bỏ túi

Trang học từ vựng tiếng Anh cho người Việt, khoảng 3.000 từ từ A1 đến C2. Mở là dùng, không cần tài khoản: https://thanhlampro1012.github.io/LinhLamEnglish/

## Làm được gì

- Tra Anh sang Việt và Việt sang Anh, gõ không dấu hay gõ sai một chữ vẫn ra. Tra “went” thì tới “go”. Mở một lần rồi là tra được cả khi mất mạng.
- Mỗi từ có phiên âm Anh, Mỹ, nghĩa theo từ loại, câu ví dụ và các từ cùng gốc.
- Bảy cách học: thẻ từ, điền từ, chọn nghĩa, phát âm, xếp chữ, ghép cặp, danh sách.
- Lịch ôn 1, 3, 7, 14, 30 ngày. Mỗi từ chỉ lên một bậc trong một ngày, trả lời sai thì quay lại sau 10 phút.
- Học hết một bộ thì có một bông hoa ép vào Sổ học.
- Ba bài đọc in sẵn theo dạng câu của IELTS Reading, có lời giải và chỗ chứa đáp án.
- Tự ghi từ của mình, hoặc nhập từ PDF, Word, CSV.

## Dữ liệu

Tiến độ nằm trong trình duyệt (`localStorage`, khóa `linhlam_vocab_v5`). Có thể tải bản sao lưu, khôi phục, hoặc đăng nhập để đồng bộ qua Firebase. Thư viện Firebase chỉ được nạp khi người dùng chọn đăng nhập.

Hỏi AI là phần tùy chọn. Nếu có khóa Gemini riêng thì câu hỏi gửi tới Google, khóa chỉ lưu trên máy. Nếu không có khóa thì câu hỏi gửi tới máy chủ công cộng text.pollinations.ai, giao diện có ghi rõ điều này.

## Chạy trên máy

Không cần cài hay build, chỉ cần một máy chủ tĩnh:

```powershell
python -m http.server 5201
```

- `index.html`: toàn bộ trang và dữ liệu từ.
- `sw.js`: giữ một bản trên máy để mở khi mất mạng. Đổi phông hoặc biểu tượng thì tăng số trong `KHO`.
- `fonts/`: Gentium Book Plus và IBM Plex Sans Condensed, giấy phép SIL OFL kèm theo.
