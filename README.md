# Hệ Thống Quản Lý Điểm Sinh Viên

Dự án này là hệ thống Fullstack quản lý điểm sinh viên đáp ứng đầy đủ yêu cầu:
- **Backend:** Python + FastAPI + PyMongo
- **Database:** MongoDB
- **Frontend:** React + Tailwind CSS
- **Authentication:** JWT + Bcrypt

## Yêu cầu Hệ Thống
1. Đã cài đặt **Python 3.10+**
2. Đã cài đặt **Node.js 20+**
3. Đã cài đặt **MongoDB** đang chạy ở `localhost:27017`

## Hướng Dẫn Chạy Backend
1. Mở terminal mới và di chuyển vào thư mục backend:
   ```bash
   cd d:\webstudient\backend
   ```
2. Kích hoạt môi trường ảo (Virtual Environment):
   ```bash
   # Dành cho Windows (PowerShell)
   .\venv\Scripts\Activate.ps1
   ```
3. Khởi động server FastAPI:
   ```bash
   uvicorn main:app --reload --port 8000
   ```
4. API Server sẽ chạy tại: [http://localhost:8000](http://localhost:8000)
    - Swagger UI để test API: [http://localhost:8000/docs](http://localhost:8000/docs)

## Hướng Dẫn Chạy Frontend
1. Mở terminal mới (khác với terminal backend) và di chuyển vào thư mục frontend:
   ```bash
   cd d:\webstudient\frontend
   ```
2. Cài đặt các thư viện (nếu chưa cài):
   ```bash
   npm install
   ```
3. Chạy môi trường Development:
   ```bash
   npm run dev
   ```
4. Giao diện trang chủ sẽ mở ở: [http://localhost:5173](http://localhost:5173)

## Kịch Bản Kiểm Tra (Cách Sử Dụng)
1. Truy cập `http://localhost:5173`
2. Đăng ký Admin (chọn role là `Administrator`). 
3. Vào trang Admin -> Users để xem danh sách.
4. Đăng ký thêm 1 tài khoản `Teacher` và 2 tài khoản `Student`.
5. Bằng tài khoản Admin, vào trang Add Subject, tạo môn học gán cho Teacher.
6. Vào trang Add Class, tạo lớp, chọn Subject, chọn Teacher, và giữ `Ctrl` để chọn 2 Students bạn vừa tạo.
7. Đăng xuất, đăng nhập vào bằng tài khoản `Teacher`.
8. Bạn sẽ thấy Class của bạn, chọn trang Grade Editing, nhập điểm các cột `Midterm`, `Final` cho sinh viên và nhấn `Save Draft`.
9. Thử chức năng Export CSV và PDF.
10. Nhấn `Lock Grades`. Quan sát console của Backend sẽ báo dòng log gửi Email tự động.
11. Đăng xuất, đăng nhập vào bằng tài khoản `Student`.
12. Vào mục `My Academic Record` để xem bảng điểm vừa được nhập. Bạn sẽ thấy tag trạng thái "Final" xanh lá cây.
13. Vào thư mục `Forum` để chat/giải đáp thắc mắc lớp học!
