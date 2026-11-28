# Saecar
> Saecar adalah platform web fullstack berbasis Laravel yang dirancang untuk menyediakan sistem REST API berperforma tinggi, manajemen data yang aman, serta integrasi database MySQL yang optimal untuk kebutuhan modern.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Category: Web Fullstack](https://img.shields.io/badge/Category-Web_Fullstack-blue.svg)](https://github.com/topics/web-fullstack)
[![PHP](https://img.shields.io/badge/PHP-8.2+-777BB4.svg?logo=php&logoColor=white)](https://php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-10.x-FF2D20.svg?logo=laravel&logoColor=white)](https://laravel.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1.svg?logo=mysql&logoColor=white)](https://www.mysql.com/)

---

## 🌟 Fitur Utama

- 🚀 **RESTful API Engine**: Menyediakan endpoint API yang cepat, konsisten, dan terdokumentasi dengan baik untuk konsumsi klien multi-platform.
- 🔐 **Autentikasi Aman**: Implementasi sistem otentikasi berbasis token menggunakan Laravel Sanctum untuk keamanan sesi pengguna dan akses API.
- 📊 **Manajemen Database Relasional**: Struktur basis data yang dinormalisasi dengan baik menggunakan Eloquent ORM untuk performa kueri yang efisien.
- ⚙️ **Arsitektur Modular**: Desain kode yang bersih (*Clean Code*), menerapkan prinsip SOLID, dan mudah untuk dikembangkan (skalabel).

---

## 🛠 Tech Stack & Komponen

### Arsitektur 3-Tier Terpadu
- **Frontend / Client Layer**: Mendukung integrasi dengan klien modern (seperti Next.js/React atau aplikasi mobile) yang di-host secara terpisah (misalnya di Vercel).
- **Backend / Application Layer**: Dibangun di atas **Laravel (PHP)**, menangani logika bisnis, validasi input, middleware, dan pemrosesan REST API.
- **Database Layer**: Menggunakan **MySQL** (kompatibel dengan deployment cloud seperti Railway atau Supabase untuk alternatif PostgreSQL jika diperlukan) untuk penyimpanan data relasional yang persisten.

### Skema Database & Flow Autentikasi
- **Entitas Utama**: 
  - `users`: Menyimpan informasi kredensial dan profil pengguna.
  - `personal_access_tokens`: Mengelola token otentikasi API via Laravel Sanctum.
  - Tabel relasional pendukung sesuai modul bisnis aplikasi.
- **Flow Autentikasi Data**:
  1. Klien mengirimkan kredensial (`email` & `password`) ke endpoint `/api/login`.
  2. Backend memverifikasi data menggunakan Laravel Auth.
  3. Jika valid, backend menghasilkan token akses unik (`Bearer Token`) yang dikembalikan ke klien.
  4. Klien menyertakan token tersebut pada header `Authorization` untuk mengakses endpoint yang dilindungi (*protected routes*).

### Konfigurasi Environment Variables (`.env.example`)
Berikut adalah contoh konfigurasi environment untuk deployment (Vercel untuk frontend/API handler dan database cloud seperti Railway/Supabase):

```env
APP_NAME=Saecar
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://your-domain.com

LOG_CHANNEL=stack
LOG_DEPRECATIONS_CHANNEL=null
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=saecar_db
DB_USERNAME=root
DB_PASSWORD=your_secure_password

BROADCAST_DRIVER=log
CACHE_DRIVER=file
FILESYSTEM_DISK=local
QUEUE_CONNECTION=sync
SESSION_DRIVER=file
SESSION_LIFETIME=120
```

### Panduan Deployment Online
1. **Database**: Buat instance MySQL baru di platform cloud seperti **Railway** atau **PlanetScale**. Salin kredensial koneksi.
2. **Backend (Laravel)**: 
   - Deploy repositori backend ke platform seperti **Railway** atau **Render**.
   - Atur variabel lingkungan (`.env`) pada dashboard cloud sesuai dengan kredensial database Anda.
   - Jalankan perintah migrasi via terminal platform: `php artisan migrate --force`.
3. **Frontend**: Hubungkan repositori frontend (jika ada dalam monorepo terpisah) ke **Vercel** dan arahkan `NEXT_PUBLIC_API_URL` ke URL backend Laravel Anda.

---

## 🚀 Cara Pemasangan & Persiapan

Ikuti langkah-langkah berikut untuk menyiapkan lingkungan pengembangan lokal Anda:

### Prasyarat
Pastikan komputer Anda telah terinstal:
- PHP >= 8.2
- Composer
- MySQL Server
- Git

### Langkah-langkah Instalasi

1. **Clone repositori**
   ```bash
   git clone https://github.com/saecar/saecar.git
   cd saecar
   ```

2. **Instal dependensi PHP**
   ```bash
   composer install
   ```

3. **Konfigurasi file Environment**
   Salin file `.env.example` menjadi `.env` lalu sesuaikan konfigurasi database Anda.
   ```bash
   cp .env.example .env
   ```

4. **Generate Application Key**
   ```bash
   php artisan key:generate
   ```

5. **Jalankan Migrasi Database**
   Pastikan database MySQL Anda sudah aktif dan buat database kosong dengan nama `saecar`, lalu jalankan:
   ```bash
   php artisan migrate --seed
   ```

6. **Jalankan Server Lokal**
   ```bash
   php artisan serve
   ```
   Aplikasi kini dapat diakses melalui `http://localhost:8000`.

---

## 📂 Struktur Folder

```text
saecar/
├── app/                  # Logika inti aplikasi (Controllers, Models, Middleware)
│   ├── Http/
│   │   ├── Controllers/  # Mengatur logika request/response API
│   │   └── Middleware/   # Filter HTTP requests
│   └── Models/           # Model Eloquent ORM
├── bootstrap/            # File bootstrap framework
├── config/               # File konfigurasi aplikasi
├── database/             # Migrasi, Factory, dan Seeders
├── public/               # Entry point publik (index.asset, assets)
├── resources/            # Views, asset mentah (JS/CSS)
├── routes/               # Definisi rute (web.php, api.php)
├── storage/              # File log, cache, dan file unggahan
├── tests/                # Unit dan Feature test
├── .env.example          # Template environment variables
├── composer.json         # Dependensi proyek PHP
└── README.md             # Dokumentasi Proyek
```

---

## 🤝 Kontribusi & Lisensi

Kontribusi selalu diterima dengan tangan terbuka! Jika Anda ingin berkontribusi pada pengembangan Saecar:
1. Fork repositori ini.
2. Buat *branch* fitur baru (`git checkout -b feature/FiturBaru`).
3. Commit perubahan Anda (`git commit -m 'Menambahkan Fitur Baru'`).
4. Push ke branch tersebut (`git push origin feature/FiturBaru`).
5. Buat *Pull Request* baru.

Proyek ini dilisensikan di bawah **MIT License** - lihat file [LICENSE](LICENSE) untuk detail lebih lanjut.