# Checklist Triển Khai Hệ Thống

Dùng cho AI Agent và người vận hành khi đưa Chickie Studio lên máy chủ thật.

## Mục lục
1. [Quy tắc cho agent](#1-quy-tắc-cho-agent)
2. [Thông tin hệ thống](#2-thông-tin-hệ-thống)
3. [Trước khi triển khai](#3-trước-khi-triển-khai)
4. [Sao lưu và diễn tập](#4-sao-lưu-và-diễn-tập)
5. [Đổi mật khẩu database](#5-đổi-mật-khẩu-database)
6. [Triển khai](#6-triển-khai)
7. [Kiểm tra sau triển khai](#7-kiểm-tra-sau-triển-khai)
8. [Khôi phục khi lỗi](#8-khôi-phục-khi-lỗi)
9. [Mẫu báo cáo](#9-mẫu-báo-cáo)

---

## 1. Quy tắc cho agent

- Làm theo thứ tự. Mục có ⛔ mà không đạt thì **DỪNG** và báo người dùng, không tự tìm cách đi vòng.
- 🤖 agent tự kiểm tra được. 🧑 người dùng tự làm, agent chỉ hỏi kết quả. 🔐 agent làm được nhưng phải được người dùng đồng ý ngay trước đó.
- **KHÔNG** đọc, in, ghi log hoặc nhờ người dùng gửi giá trị mật khẩu, khóa hay token. Chỉ kiểm tra **tên** secret. Không chạy `docker inspect`, `docker compose config` hoặc `env` mà không lọc, vì chúng in ra mật khẩu.
- **KHÔNG** chạy `docker compose down -v`, `docker volume rm`, `docker system prune`: mất toàn bộ dữ liệu.
- Push hoặc merge vào `main` là lệnh triển khai, luôn thuộc nhóm 🔐.
- Không tick trực tiếp vào file này. Ghi kết quả từng mã vào [mẫu báo cáo](#9-mẫu-báo-cáo). Chưa kiểm tra được thì ghi `CHƯA KIỂM TRA`, không ghi là đạt.

```mermaid
flowchart LR
  A[Kiểm tra trước] --> B[Sao lưu và diễn tập]
  B --> C[Đổi mật khẩu database]
  C --> D[Triển khai]
  D --> E{Kiểm tra sau}
  E -->|Đạt| F[Báo cáo]
  E -->|Lỗi| G[Khôi phục]
  G --> F
```

## 2. Thông tin hệ thống

| Container | Cổng trên máy chủ | Vai trò |
|---|---|---|
| `chickie-client` | 3100 | Website khách |
| `chickie-crm` | 3101 | CRM |
| `chickie-server` | 8180 | API, địa chỉ công khai `https://chickie-studio-api.donglytravel.io.vn` |
| `chickie-db` | 3307 | MySQL 8.0 |

- Quy trình: `.github/workflows/deploy.yml`, chạy trên self-hosted runner khi `main` có commit mới.
- Dữ liệu cần giữ: volume MySQL (`chickie_mysql_data`) và ảnh tải lên (`chickie_uploads_data`).
- Flyway tự chạy migration khi server khởi động. Migration không tự lùi lại được.

Lệnh `docker` chạy trên máy chủ. Lệnh `./mvnw`, `npm` chạy trong thư mục từng app.

## 3. Trước khi triển khai

### 3.1. Mã nguồn
- [ ] **A1** 🤖⛔ Test đạt và độ phủ từ 80%: `server`: `./mvnw verify`; `crm` và `client`: `npm run lint`, `npx tsc --noEmit`, `npx vitest run --coverage`, `npm run test:e2e`, `npm run build`.
- [ ] **A2** 🤖⛔ Không sửa migration đã có trên `main`, chỉ thêm file mới. Lệnh sau không in ra dòng nào:
  ```bash
  git diff --name-status --diff-filter=MDR origin/main...HEAD -- server/src/main/resources/db/migration
  ```
- [ ] **A3** 🤖⛔ Không có mật khẩu, khóa hoặc token thật trong thay đổi. File `.env` không nằm trong git: `git ls-files .env` không in gì.
- [ ] **A4** 🤖 `docs/CHANGELOG.md` đã ghi các thay đổi sắp triển khai.

### 3.2. GitHub Actions
Xem tại **Settings → Secrets and variables → Actions**, hoặc dùng `gh secret list` và `gh variable list`.

- [ ] **B1** 🤖⛔ Đủ 6 secret bắt buộc: `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `JWT_SECRET`, `ADMIN_INITIAL_PASSWORD`, `MAIL_USERNAME`, `MAIL_PASSWORD`.
- [ ] **B2** 🧑⛔ Người dùng xác nhận: `JWT_SECRET` từ 32 ký tự; `ADMIN_INITIAL_PASSWORD` từ 8 ký tự, có chữ hoa, chữ thường, chữ số.
- [ ] **B3** 🤖⛔ Biến `CLIENT_BASE_URL` là tên miền website khách, có `https://`, không có dấu `/` ở cuối. Thiếu biến này thì link trong email và SEO trỏ về `localhost`.
- [ ] **B4** 🤖 Nếu dùng VNPay: có `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET`. `deploy.yml` hiện chưa truyền `VNPAY_PAY_URL` nên vẫn dùng cổng sandbox; phải bổ sung trước khi nhận tiền thật.
- [ ] **B5** 🤖 Trạng thái runner tại **Settings → Actions → Runners**. Runner đang `Offline` thì lần triển khai chỉ xếp hàng rồi tự hủy sau 24 giờ. Chỉ bật runner sau khi xong mục 4 và 5.
- [ ] **B6** 🤖 Không có lần triển khai cũ đang `queued` hoặc `in_progress` trong tab **Actions**. Nếu có, runner bật lên sẽ chạy ngay.

- [ ] **B7** 🤖⛔ Tên miền API, website khách và CRM đều phân giải được: `nslookup chickie-studio-api.donglytravel.io.vn 8.8.8.8`. Địa chỉ API được ghi cố định vào website và CRM lúc build, nên nếu tên miền này không hoạt động thì cả hai không lấy được dữ liệu. Đổi tên miền thì phải sửa trong `docker-compose.yml` trước khi triển khai.

### 3.3. Bảo mật
- [ ] **C1** 🧑⛔ Đã thu hồi mật khẩu ứng dụng Gmail cũ. Các mật khẩu từng nằm trong lịch sử git đều coi như đã lộ.
- [ ] **C2** 🧑⛔ `admin` và `staff` trên CRM thật không còn dùng mật khẩu mặc định.
- [ ] **C3** 🧑 Biết trước: tài khoản nào còn mật khẩu mặc định thì `admin` bị đổi sang `ADMIN_INITIAL_PASSWORD`, `staff` bị khóa.
- [ ] **C4** 🤖 Cổng 3307 của MySQL không truy cập được từ internet. `docker-compose.yml` đang mở cổng này trên mọi địa chỉ mạng, nên phải chặn bằng tường lửa.

## 4. Sao lưu và diễn tập

- [ ] **D1** 🤖⛔ Còn đủ dung lượng đĩa cho bản sao lưu và image mới: `docker system df` và kiểm tra ổ đĩa.
- [ ] **D2** 🔐⛔ Sao lưu database **trước khi đổi mật khẩu**:
  ```bash
  docker exec chickie-db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction --routines --triggers chickie_db > /tmp/chickie_backup.sql && tail -n 1 /tmp/chickie_backup.sql'
  docker cp chickie-db:/tmp/chickie_backup.sql ./chickie_backup.sql
  docker exec chickie-db rm /tmp/chickie_backup.sql
  ```
  Đạt khi dòng cuối là `-- Dump completed` và file có dung lượng khác 0. Bản sao lưu chứa dữ liệu khách hàng: không đưa vào git, không gửi ra ngoài, lưu thêm một bản ở máy khác.
- [ ] **D3** 🔐⛔ Sao lưu ảnh tải lên: `docker cp chickie-server:/app/uploads ./chickie_uploads_backup`
- [ ] **D4** 🤖⛔ Ghi lại phiên bản database hiện tại:
  ```bash
  docker exec chickie-db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -uchickie_user chickie_db -e "SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 5"'
  ```
- [ ] **D5** 🔐⛔ Giữ lại image đang chạy để khôi phục:
  ```bash
  for s in server crm client; do docker tag "$(docker inspect --format '{{.Image}}' chickie-$s)" chickie-rollback-$s:latest; done
  docker image ls "chickie-rollback-*"
  ```
- [ ] **D6** 🔐⛔ Khi có migration mới: chạy thử trên **bản sao** bằng MySQL 8.0. Migration V17 đến V30 mới được thử trên MariaDB. Chạy trong thư mục mã nguồn của bản sắp triển khai:
  ```bash
  docker build -t chickie-rehearsal-server ./server
  docker network create chickie-rehearsal
  docker run -d --name chickie-rehearsal-db --network chickie-rehearsal -e MYSQL_ALLOW_EMPTY_PASSWORD=yes -e MYSQL_DATABASE=chickie_db mysql:8.0
  # Chờ tới khi log có "ready for connections" ở cổng 3306
  docker logs chickie-rehearsal-db 2>&1 | grep "port: 3306"
  docker exec -i chickie-rehearsal-db mysql -uroot chickie_db < chickie_backup.sql
  docker run -d --name chickie-rehearsal-server --network chickie-rehearsal \
    -e SPRING_DATASOURCE_URL="jdbc:mysql://chickie-rehearsal-db:3306/chickie_db?useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true" \
    -e SPRING_DATASOURCE_USERNAME=root -e SPRING_DATASOURCE_PASSWORD= \
    -e JWT_SECRET=chi-dung-de-dien-tap-khong-phai-khoa-that -e ADMIN_INITIAL_PASSWORD=ChiDienTap123 \
    -e MAIL_ENABLED=false chickie-rehearsal-server
  docker logs -f chickie-rehearsal-server
  ```
  Giữ nguyên `MAIL_ENABLED=false`, nếu không bản diễn tập có thể gửi email cho khách thật. Đạt khi log có `Started ChickieStudioApplication` và không có lỗi Flyway. Xong thì dọn đúng các thành phần diễn tập:
  ```bash
  docker rm -f -v chickie-rehearsal-server chickie-rehearsal-db
  docker network rm chickie-rehearsal
  docker image rm chickie-rehearsal-server
  ```

## 5. Đổi mật khẩu database

Chỉ làm khi `MYSQL_PASSWORD` hoặc `MYSQL_ROOT_PASSWORD` trên GitHub khác mật khẩu database đang dùng. MySQL chỉ đọc hai biến này khi tạo volume lần đầu, nên đổi trên GitHub không làm đổi mật khẩu thật.

- [ ] **E1** 🧑⛔ Người dùng tự mở MySQL bằng `docker exec -it chickie-db mysql -u root -p` rồi chạy với mật khẩu trùng secret trên GitHub:
  ```sql
  ALTER USER 'chickie_user'@'%' IDENTIFIED BY '<mật khẩu mới>';
  ALTER USER 'root'@'%' IDENTIFIED BY '<mật khẩu root mới>';
  ALTER USER 'root'@'localhost' IDENTIFIED BY '<mật khẩu root mới>';
  ```
- [ ] **E2** 🧑 Biết trước: từ lúc này tới khi bản mới chạy, website cũ mất kết nối database. Làm ngay trước mục 6, vào giờ vắng khách.

## 6. Triển khai

- [ ] **F1** 🔐⛔ Người dùng đồng ý triển khai, đã nêu rõ commit sẽ lên và thời gian gián đoạn dự kiến.
- [ ] **F2** 🔐 Kích hoạt bằng một trong ba cách: merge vào `main`; **Run workflow** trong tab Actions; hoặc bật runner khi đã có lần chạy đang xếp hàng.
- [ ] **F3** 🤖⛔ Lần chạy có kết luận `success` và đúng commit của `main`. Các lỗi thường gặp:

| Dấu hiệu | Nguyên nhân | Xử lý |
|---|---|---|
| `queued` mãi | Runner tắt | Bật runner trên máy chủ |
| `required variable ... is missing a value` | Thiếu secret | Bổ sung ở B1. Bản cũ chưa bị thay |
| `chickie-db` không `healthy`, hoặc server báo `Access denied` | Mật khẩu MySQL khác secret | Làm lại E1 |
| Server báo thiếu `JWT_SECRET` hoặc `ADMIN_INITIAL_PASSWORD` | Secret trống hoặc quá yếu | Sửa secret rồi chạy lại |
| `API healthcheck failed` nhưng server vẫn đang khởi động | Workflow chỉ chờ 10 giây | Chờ log báo `Started`, rồi tự làm mục 7 |
| Lỗi Flyway | Migration thất bại | DỪNG, chuyển sang mục 8. Không tự sửa bảng `flyway_schema_history` |

## 7. Kiểm tra sau triển khai

`success` ở F3 chưa đủ, vì bước kiểm tra API trong workflow vẫn đạt khi API trả mã lỗi.

### 7.1. Hạ tầng
- [ ] **G1** 🤖⛔ Cả 4 container `Up`, `chickie-db` là `healthy`, không khởi động lại liên tục: `docker ps --filter name=chickie`
- [ ] **G2** 🤖⛔ Chạy lại lệnh ở D4: phiên bản mới nhất bằng số lớn nhất trong `server/src/main/resources/db/migration`, mọi dòng có `success = 1`.
- [ ] **G3** 🤖 Log server không có lỗi mới: `docker logs --since 15m chickie-server 2>&1 | grep -E "ERROR|Exception"`. Không chép thông tin khách hàng từ log vào báo cáo.

### 7.2. Địa chỉ
Mỗi lệnh phải in `200`. Thay `$SITE` bằng giá trị `CLIENT_BASE_URL`.

```bash
API=https://chickie-studio-api.donglytravel.io.vn
for u in "$API/api/public/home/featured" "$API/api/public/products" "$API/api/public/system-settings/general" \
         "$SITE/vi" "$SITE/en" "$SITE/vi/products" "$SITE/vi/combo" "$SITE/vi/dat-lich-thu-do" "$SITE/sitemap.xml" "$SITE/robots.txt"; do
  curl -s -o /dev/null -w "%{http_code} $u\n" "$u"
done
```

- [ ] **H1** 🤖⛔ Tất cả địa chỉ trên trả `200`.
- [ ] **H2** 🤖⛔ CRM mở được trang đăng nhập: `http://localhost:3101` trên máy chủ và tên miền CRM.
- [ ] **H3** 🤖 `sitemap.xml` chứa tên miền thật, không có `localhost`: `curl -s "$SITE/sitemap.xml" | grep -c localhost` in `0`.
- [ ] **H4** 🤖⛔ API quản trị từ chối khi chưa đăng nhập: `curl -s -o /dev/null -w "%{http_code}" "$API/api/admin/users"` in `401` hoặc `403`.

### 7.3. Nghiệp vụ
- [ ] **I1** 🧑⛔ Đăng nhập CRM bằng tài khoản admin được.
- [ ] **I2** 🧑⛔ Trong **Cấu hình** CRM đã có đúng tài khoản ngân hàng, hotline, địa chỉ, giờ mở cửa. Thiếu tài khoản ngân hàng thì website không hiện mã QR.
- [ ] **I3** 🤖 Website hiện đúng hotline và địa chỉ, ảnh sản phẩm tải được, không tràn ngang ở bề rộng 375px, console không có lỗi.
- [ ] **I4** 🔐 Đặt một đơn thử: mã đơn hiện ra, số tiền trên web khớp CRM, mã QR đúng người nhận, email xác nhận tới nơi và link trong email mở đúng website. Đơn thử tạo dữ liệu thật, nên hủy đơn sau khi xong.
- [ ] **I5** 🧑 Nhân viên dùng tài khoản `staff` đã được đặt lại mật khẩu và mở khóa nếu bị khóa.

## 8. Khôi phục khi lỗi

🔐 Hỏi người dùng trước khi khôi phục. Không xóa volume và không xóa bản sao lưu.

1. Lưu log để tìm nguyên nhân: `docker logs chickie-server > server_loi.log 2>&1`
2. Chọn mức khôi phục:

| Tình huống | Cách làm |
|---|---|
| Chưa có container nào bị thay | Không cần khôi phục, sửa nguyên nhân rồi chạy lại |
| Lỗi mã nguồn, dữ liệu vẫn đúng | Ưu tiên sửa rồi triển khai lại |
| Migration thất bại hoặc dữ liệu sai | Dừng server, khôi phục database từ D2 và chạy lại image ở D5 |

3. Khôi phục database sẽ **mất mọi đơn đặt sau thời điểm sao lưu**. Phải nói rõ điều này khi xin đồng ý.
4. Khi chạy lại image ở D5, phải truyền mật khẩu database hiện tại, vì image cũ không biết mật khẩu mới. Người dùng tự nhập các giá trị này.
5. Làm lại mục 7.

## 9. Mẫu báo cáo

```markdown
## Báo cáo triển khai <ngày giờ>
- Commit: <mã commit>
- Lần chạy Actions: <link>
- Kết luận: THÀNH CÔNG | THẤT BẠI | ĐÃ KHÔI PHỤC | DỪNG TRƯỚC KHI TRIỂN KHAI
- Phiên bản database: <trước> → <sau>
- Bản sao lưu: <nơi lưu>

| Mã | Kết quả | Bằng chứng hoặc lý do |
|---|---|---|
| A1 | ĐẠT / KHÔNG ĐẠT / CHƯA KIỂM TRA / KHÔNG ÁP DỤNG | |

### Việc người dùng cần làm
- ...
```
