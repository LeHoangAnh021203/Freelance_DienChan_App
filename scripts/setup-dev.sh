#!/usr/bin/env bash
# Chạy 1 lần sau khi clone repo: bash scripts/setup-dev.sh <ten>
# Tạo/chuyển sang nhánh dev/<ten>, và cấu hình để mọi lần push mặc định về nhánh đó.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

name="${1:-}"
if [ -z "$name" ]; then
  read -r -p "Nhập tên của bạn (không dấu, vd: an, binh): " name
fi

slug="$(printf '%s' "$name" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
if [ -z "$slug" ]; then
  echo "Tên không hợp lệ. Chỉ dùng chữ cái/số, không dấu." >&2
  exit 1
fi
branch="dev/$slug"

if git remote | grep -qx origin; then
  remote=origin
else
  remote="$(git remote | head -n 1)"
fi
if [ -z "$remote" ]; then
  echo "Repo chưa có remote. Hãy clone từ GitHub trước." >&2
  exit 1
fi

# Hook nằm trong repo (.githooks) và được bật cho máy này.
git config core.hooksPath .githooks
git config push.default current
git config push.autoSetupRemote true
git config dienchan.branch "$branch"

git fetch "$remote" --quiet

if git show-ref --verify --quiet "refs/remotes/$remote/$branch"; then
  git checkout -B "$branch" --track "$remote/$branch"
else
  base="$remote/main"
  git show-ref --verify --quiet "refs/remotes/$base" || base="$remote/master"
  git checkout -B "$branch" "$base"
  git push -u "$remote" "$branch"
fi

echo
echo "Xong. Bạn đang ở nhánh: $branch"
echo "Làm việc bình thường:  git add .  ->  git commit -m \"nội dung\"  ->  git push"
echo "Push sẽ luôn lên nhánh $branch. Push lên main sẽ bị chặn."
