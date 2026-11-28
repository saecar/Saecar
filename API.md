# Saecar API Reference

> Saecar API adalah layanan RESTful Web Service berbasis Laravel dan PHP yang dirancang untuk menyediakan infrastruktur backend yang handal, aman, dan efisien bagi ekosistem aplikasi Saecar. Layanan ini mengimplementasikan arsitektur REST, menggunakan format JSON untuk pertukaran data, serta mendukung pengelolaan sumber daya sistem secara terstruktur.

## 🌐 Base URL

| Environment | Base URL | Keterangan |
| :--- | :--- | :--- |
| **Development** | `http://localhost:5000` | Digunakan untuk pengembangan lokal (Localhost) |
| **Production** | `https://saecar.onrender.com` | Digunakan untuk lingkungan produksi (Live Server) |

## 🔐 Autentikasi

Saecar API menggunakan mekanisme autentikasi berbasis token (*Bearer Token*) yang dihasilkan melalui protokol OAuth2 / Sanctum. Setiap permintaan (*request*) ke endpoint yang dilindungi harus menyertakan header `Authorization` dengan format di bawah ini:

```http
Authorization: Bearer <your_access_token>
Content-Type: application/json
Accept: application/json
```

## 📋 Daftar Endpoint

| Method | Path | Keterangan | Auth |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/v1/auth/register` | Mendaftarkan pengguna baru | Tidak |
| **POST** | `/api/v1/auth/login` | Autentikasi pengguna dan mendapatkan token | Tidak |
| **GET** | `/api/v1/user/profile` | Mendapatkan profil pengguna yang sedang masuk | Ya |
| **GET** | `/api/v1/cars` | Mendapatkan daftar seluruh kendaraan | Tidak |
| **POST** | `/api/v1/cars` | Menambahkan data kendaraan baru | Ya |

## 🔍 Detail Spesifikasi Endpoint

### 1. Register Pengguna
Mendaftarkan akun entitas baru ke dalam sistem Saecar.

* **Method:** `POST`
* **Path:** `/api/v1/auth/register`
* **Headers:**
  * `Content-Type: application/json`
  * `Accept: application/json`
* **Body JSON:**
  ```json
  {
    "name": "Ahmad Fauzi",
    "email": "ahmad.fauzi@example.com",
    "password": "securepassword123",
    "password_confirmation": "securepassword123"
  }
  ```
* **Response 201 Created (JSON):**
  ```json
  {
    "success": true,
    "message": "Registrasi berhasil",
    "data": {
      "user": {
        "id": 1,
        "name": "Ahmad Fauzi",
        "email": "ahmad.fauzi@example.com",
        "updated_at": "2023-10-25T10:00:00.000000Z",
        "created_at": "2023-10-25T10:00:00.000000Z"
      },
      "token": "1|laravel_sanctum_token_string_example..."
    }
  }
  ```
* **Response 400 Bad Request (JSON):**
  ```json
  {
    "success": false,
    "message": "Validasi gagal",
    "errors": {
      "email": [
        "Email sudah terdaftar di dalam sistem."
      ]
    }
  }
  ```
* **Contoh cURL:**
  ```bash
  curl -X POST "https://saecar.onrender.com/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "name": "Ahmad Fauzi",
    "email": "ahmad.fauzi@example.com",
    "password": "securepassword123",
    "password_confirmation": "securepassword123"
  }'
  ```

---

### 2. Login Pengguna
Melakukan otentikasi kredensial pengguna untuk menerbitkan Bearer Token.

* **Method:** `POST`
* **Path:** `/api/v1/auth/login`
* **Headers:**
  * `Content-Type: application/json`
  * `Accept: application/json`
* **Body JSON:**
  ```json
  {
    "email": "ahmad.fauzi@example.com",
    "password": "securepassword123"
  }
  ```
* **Response 200 OK (JSON):**
  ```json
  {
    "success": true,
    "message": "Login berhasil",
    "data": {
      "token": "2|laravel_sanctum_token_string_example..."
    }
  }
  ```
* **Response 401 Unauthorized (JSON):**
  ```json
  {
    "success": false,
    "message": "Kredensial yang Anda masukkan salah."
  }
  ```
* **Contoh cURL:**
  ```bash
  curl -X POST "https://saecar.onrender.com/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "email": "ahmad.fauzi@example.com",
    "password": "securepassword123"
  }'
  ```

---

### 3. Ambil Profil Pengguna
Mengambil informasi detail akun pengguna yang sedang aktif berdasarkan token otentikasi.

* **Method:** `GET`
* **Path:** `/api/v1/user/profile`
* **Headers:**
  * `Authorization: Bearer <your_access_token>`
  * `Accept: application/json`
* **Query Params:** *Tidak ada*
* **Response 200 OK (JSON):**
  ```json
  {
    "success": true,
    "message": "Detail profil berhasil diambil",
    "data": {
      "id": 1,
      "name": "Ahmad Fauzi",
      "email": "ahmad.fauzi@example.com",
      "created_at": "2023-10-25T10:00:00.000000Z",
      "updated_at": "2023-10-25T10:00:00.000000Z"
    }
  }
  ```
* **Response 401 Unauthorized (JSON):**
  ```json
  {
    "message": "Unauthenticated."
  }
  ```
* **Contoh cURL:**
  ```bash
  curl -X GET "https://saecar.onrender.com/api/v1/user/profile" \
  -H "Authorization: Bearer 2|laravel_sanctum_token_string_example..." \
  -H "Accept: application/json"
  ```

---

### 4. Ambil Daftar Kendaraan
Menampilkan daftar seluruh data kendaraan yang terdaftar pada sistem dengan dukungan paginasi.

* **Method:** `GET`
* **Path:** `/api/v1/cars`
* **Headers:**
  * `Accept: application/json`
* **Query Params:**
  * `page` (integer, opsional): Nomor halaman paginasi (Default: 1)
  * `per_page` (integer, opsional): Jumlah item per halaman (Default: 15)
* **Response 200 OK (JSON):**
  ```json
  {
    "success": true,
    "message": "Daftar kendaraan berhasil diambil",
    "data": {
      "current_page": 1,
      "data": [
        {
          "id": 1,
          "brand": "Toyota",
          "model": "Avanza",
          "year": 2022,
          "license_plate": "B 1234 XYZ",
          "status": "available",
          "created_at": "2023-10-25T10:00:00.000000Z",
          "updated_at": "2023-10-25T10:00:00.000000Z"
        }
      ],
      "first_page_url": "https://saecar.onrender.com/api/v1/cars?page=1",
      "from": 1,
      "last_page": 1,
      "last_page_url": "https://saecar.onrender.com/api/v1/cars?page=1",
      "per_page": 15,
      "to": 1,
      "total": 1
    }
  }
  ```
* **Response 500 Internal Server Error (JSON):**
  ```json
  {
    "success": false,
    "message": "Terjadi kesalahan pada server.",
    "error": "QueryException details..."
  }
  ```
* **Contoh cURL:**
  ```bash
  curl -X GET "https://saecar.onrender.com/api/v1/cars?page=1" \
  -H "Accept: application/json"
  ```

---

### 5. Tambah Kendaraan Baru
Menambahkan entri data kendaraan baru ke dalam sistem basis data. Endpoint ini memerlukan hak akses terotentikasi.

* **Method:** `POST`
* **Path:** `/api/v1/cars`
* **Headers:**
  * `Authorization: Bearer <your_access_token>`
  * `Content-Type: application/json`
  * `Accept: application/json`
* **Body JSON:**
  ```json
  {
    "brand": "Honda",
    "model": "Civic",
    "year": 2023,
    "license_plate": "D 5678 ABC",
    "status": "available"
  }
  ```
* **Response 201 Created (JSON):**
  ```json
  {
    "success": true,
    "message": "Kendaraan berhasil ditambahkan",
    "data": {
      "id": 2,
      "brand": "Honda",
      "model": "Civic",
      "year": 2023,
      "license_plate": "D 5678 ABC",
      "status": "available",
      "updated_at": "2023-10-25T11:30:00.000000Z",
      "created_at": "2023-10-25T11:30:00.000000Z"
    }
  }
  ```
* **Response 400 Bad Request (JSON):**
  ```json
  {
    "success": false,
    "message": "Validasi gagal",
    "errors": {
      "license_plate": [
        "Plat nomor sudah terdaftar."
      ]
    }
  }
  ```
* **Response 401 Unauthorized (JSON):**
  ```json
  {
    "message": "Unauthenticated."
  }
  ```
* **Contoh cURL:**
  ```bash
  curl -X POST "https://saecar.onrender.com/api/v1/cars" \
  -H "Authorization: Bearer 2|laravel_sanctum_token_string_example..." \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "brand": "Honda",
    "model": "Civic",
    "year": 2023,
    "license_plate": "D 5678 ABC",
    "status": "available"
  }'
  ```

## ⚠️ Kode Error & Penanganan

Saecar API menggunakan standar kode status HTTP (*HTTP Status Codes*) untuk mengindikasikan status dari setiap transaksi permintaan (*request*).

| Kode Status | Keterangan / Deskripsi | Penanganan Klien (*Client Action*) |
| :--- | :--- | :--- |
| **200 - OK** | Permintaan berhasil diproses sepenuhnya. | Lanjutkan pemrosesan data respon pada aplikasi klien. |
| **201 - Created** | Sumber daya (*resource*) baru berhasil dibuat. | Perbarui state lokal atau arahkan pengguna ke halaman konfirmasi. |
| **400 - Bad Request** | Permintaan tidak valid akibat