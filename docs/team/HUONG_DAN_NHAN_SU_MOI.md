# Hướng dẫn nhân sự mới (làm việc trên nhánh riêng)

Repo: https://github.com/appdienchan/App_DienChan.git

## Cài đặt 1 lần

```bash
git clone https://github.com/appdienchan/App_DienChan.git
cd App_DienChan
bash scripts/setup-dev.sh <ten-cua-ban>    # ví dụ: bash scripts/setup-dev.sh an
```

Windows: mở **Git Bash** (cài cùng Git for Windows) rồi chạy các lệnh trên.

Script sẽ tạo/chuyển sang nhánh `dev/<ten>` và cấu hình để `git push` luôn lên đúng nhánh này.

## Làm việc hằng ngày

```bash
git add .
git commit -m "mô tả ngắn việc đã làm"
git push
```

Không cần gõ tên nhánh. Nếu lỡ ở nhánh khác hoặc push lên `main`, hook sẽ chặn và báo cách sửa.

## Dành cho chủ repo

1. Mời nhân sự: GitHub repo → Settings → Collaborators → Add people (quyền **Write**).
2. Khóa `main`: Settings → Rules → Rulesets → New branch ruleset
   - Target branches: `main`
   - Bật **Require a pull request before merging** (và **Block force pushes**)
3. Khi nhân sự xong việc: vào tab Pull requests, tạo PR từ `dev/<ten>` vào `main`, review rồi Merge.

Lưu ý: hook trên máy chỉ là lớp nhắc nhở (có thể bị bỏ qua bằng `--no-verify`). Lớp bắt buộc thật sự là ruleset trên GitHub ở bước 2.
