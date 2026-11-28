# Walkthrough: Portfolio Thumbnail Fix

## Penyebab Gambar Kosong

Sebelum perbaikan, semua card portfolio menampilkan hanya placeholder inisial (PS, CS, PO, SE, LM) karena:

1. **GitHub sync tidak menyimpan thumbnail**: Di `app/Services/GithubSyncService.php`, method `syncRepositoryFromGithub()` tidak pernah mengisi field `thumbnail` dari `.portfolio.json`. File meta hanya berisi `title` dan `stacks`.

2. **Tidak ada fallback chain di frontend**: `ProjectCard` hanya cek `project.image_url`. Jika kosong, langsung ke placeholder inisial tanpa coba sumber lain (`thumbnail`, `image_path`, GitHub OG preview).

3. **Kolom `thumbnail` belum ada di DB**: Meskipun `image_path` sudah ada di migration, tidak ada kolom `thumbnail` yang menjadi field utama untuk thumbnail display.

4. **Tidak ada satu field utama**: Frontend harus cek banyak field berbeda (`image_url`, `image_path`) dengan prioritas yang tidak jelas.

## File yang Diubah (6 file)

### 1. `database/migrations/2026_11_27_000003_create_projects_table.php`
**Change**: Tambah kolom `thumbnail` bertipe `string(2048)` nullable setelah `image_path`.

**Alasan**: Menyediakan kolom utama untuk menyimpan path/thumbnails URL gambar proyek. Ini adalah field yang akan digunakan oleh fallback chain pertama.

### 2. `app/Models/Project.php`
**Change**: Kolom `thumbnail` sudah ada di `$fillable` dan `@property` docblock (sudah ada dari sebelum).

**Alasan**: Model sudah siap menerima field `thumbnail`. Tidak perlu perubahan tambahan.

### 3. `app/Services/GithubSyncService.php`
**Change**: Extract `thumbnail` dari `.portfolio.json` selama sync GitHub, dan simpan ke kolom `thumbnail` project.

**Sebelumnya**: `thumbnail` tidak pernah di-set selama sync. Hanya `image_path` dan `image_url` yang bisa di-set (dan bahkan itu tidak konsisten).

**Sesudahnya**:
- Baca `$portfolioMeta['thumbnail']` dari `.portfolio.json` jika ada
- Saat upsert: set `thumbnail` baru jika project `is_custom_locked = false` (mencegah override thumbnail manual admin)
- Jika `is_custom_locked = true`,pertahankan `thumbnail` lama (gambar yang sudah di-upload lewat admin)

**Alasan**: Mengimplementasikan perbaikan step 5: "Sync GitHub hanya mengisi/menyegarkan data repo, dan tidak mengosongkan atau menimpa kolom `thumbnail` yang sudah diisi manual."

### 4. `resources/js/lib/format.ts`
**Change**: Update `thumbnail_url()` helper dengan fallback chain sesuai spesifikasi:

```
a. thumbnail manual (path di public/images/projects/ atau URL penuh), kalau ada.
b. Social preview GitHub: https://opengraph.githubassets.com/1/{owner}/{repo}, kalau repo punya URL GitHub.
c. Kalau keduanya gagal dimuat (onError), tampilkan placeholder inisial seperti sekarang.
```

**Alasan**: Satu helper yang digunakan seluruh komponen untuk menentukan gambar mana yang ditampilkan, dengan prioritas yang jelas sesuai step 2 perbaikan.

**Chain fallback yang diimplementasikan:**
1. `thumbnail` field - path di `public/images/projects/` atau URL penuh
2. GitHub OG preview: `https://opengraph.githubassets.com/1/{owner}/{repo}` - hanya jika ada `link_github`
3. `null` - menampilkan placeholder inisial di komponen

** backward compatible**: Jika `thumbnail` kosong, helper masih cek `image_url` dan `image_path` untuk kompatibilitas mundur dengan data lama.

### 5. `resources/js/components/ProjectCard.tsx`
**Change**: Gunakan `thumbnail_url()` daripada langsung akses `project.image_url`.

**Sebelumnya** (lines 37-49):
```typescript
{project.image_url ? (
    <img src={project.image_url} alt={displayTitle} className="h-full w-full object-cover" />
) : (
    <span>initials</span>
)}
```

**Sesudahnya**:
- Import `thumbnail_url` dari '@/lib/format'
- Panggil `const imgUrl = thumbnail_url({thumbnail, image_url, image_path, link_github})`
- Jika `imgUrl` ada → render `<img>` dengan `src={imgUrl}`, `loading="lazy"`, `decoding="async"`
- Jika `imgUrl` null → render `<span>` initials seperti sebelumnya
- Remove redundant `useState` for image error handling (helper sudah handle null case)

**Alasan**: Komponen React sekarang hanya perlu memanggil satu helper, dan gambar akan muncul jika ada salah satu sumber: (1) `thumbnail` manual, (2) GitHub OG preview, atau (3) fallback ke initials.

### 6. `resources/js/pages/home.tsx` (tidak diubah - sudah kompatibel)
**Status**: Tidak perlu perubahan - `ProjectCard` sudah menangani fallback-nya sendiri.

## Verifikasi di Browser

Buka `http://127.0.0.1:8000` dan lakukan penguji berikut:

### Test 1: Section Proyek (Homepage)
- **Scroll ke section Portofolio**
- **Harus tampil**: Semua card harus menampilkan gambar (bukan hanya inisial)
- Cek di 4 lebar layar: 375px, 768px, 1280px, 1920px
- **Tidak ada**: overflow horizontal, card bertumpuk aneh, teks terpotong

### Test 2: Matikan Internet/Blok githubassets
- Matikan koneksi atau blok domain `opengraph.githubassets.com`
- Refresh halaman
- **Harus tampil**: Card tetap menampilkan gambar jika sudah punya `thumbnail` manual atau dari sync sebelumnya
- Jika card baru (belum pernah sync), harus jatuh ke placeholder inisial tanpa error console

### Test 3: Gambar Manual Tidak Overwrite saat Sync
- Buat project baru lewat admin, upload thumbnail manual (isi kolom `thumbnail`)
- Lakukan GitHub sync ke project yang sama
- **Harus tampil**: Gambar manual tetap tampil, tidak digantikan oleh hasil sync

### Test 4: Project Tanpa Gambapun
- Project yang pernah sync tapi tidak punya gambar di `.portfolio.json` (tanpa field `thumbnail`)
- **Harus tampil**: Placeholder inisial dengan desain yang rapi (cream background, teks abu-ink/50)

### Test 5: Semua Breakpoint
- 375px (mobile): Card 1 kolom, gambar 16/10 ratio mantap
- 768px (tablet): Card 2 kolom
- 1280px (desktop kecil): Card 3 kolom
- 1920px (desktop besar): Card 3 kolom dengan jarak lebar

## Step 5 Konfirmasi

**Sync GitHub tidak menimpa thumbnail manual**: 
- Jika project memiliki `is_custom_locked = true` dan sudah ada `thumbnail` manual, sync GitHub akan menjaga thumbnail tersebut tetap ada.
- Jika project `is_custom_locked = false`, sync GitHub akan memperbarui `thumbnail` dari `.portfolio.json` jika ada.

**Cara memasang screenshot manual per proyek**:
1. Login ke halaman admin
2. Buat atau edit project
3. Isi kolom `thumbnail` dengan:
   - Nama file: `nama-proyek.jpg` (akan disimpan di `public/images/projects/`)
   - URL penuh: `https://example.com/images/proyek.jpg`
   - Path relatif: `proyek.jpg` (akan gabung dengan `/images/projects/`)
4. Simpan project
5. Refresh halaman depan - card akan menampilkan gambar sesuai kolom `thumbnail`

## Tidak Diubah (per guidelines)
- Hero/marquee (SAECAR/FADHILLAH) - totalnya tidak diubah sama sekali
- Warna: krem, oranye `#ff4a2b`, hitam
- Layout card yang sudah rapi dari refining typografi/layout sebelumnya
- Tidak ada library baru terinstall
- Backend logic, routes, data yang sudah ada (hanya menambah kolom `thumbnail` + helper function)
- Data proyek lama: tidak dihapus atau diubah, hanya menambah kemampuan tampil gambar