# Diện Chẩn 3D (bản web)

App web tĩnh: tra huyệt, phác đồ, đồ hình trên khuôn mặt 3D. Không cần build, không cần máy chủ.

```bash
npx serve web-3d
```

- `app.js`: màn hình và luồng dùng. `mat3d.js`: dựng mặt 3D (three.js tải từ jsDelivr).
- Dữ liệu: `huyet.js` (tọa độ), `cong-dung.js`, `du-lieu.js`, `bo-sung.js`, `duong-sinh.js` (phác đồ), `do-hinh.js` (đồ hình, tạo bằng `node nguon/do-hinh.mjs`).
- Mặt 3D: ICT-FaceKit (USC, giấy phép MIT, ghi ở đầu `khuon-mat.js`).
- Hồ sơ người dùng chỉ lưu trên máy người dùng (localStorage).

**Bản thử, chưa phát hành.** Nội dung cần thầy Bùi Minh Tâm duyệt và cần văn bản đồng ý của tác giả sách.
