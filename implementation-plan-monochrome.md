# Monochrome Futuristic Theme Implementation Plan

## Overview
Transform the Saecar website to a monochrome black-white futuristic theme while preserving the hero marquee and backend logic.

## Key Changes Summary

### Color Tokens (app.css)
- Dark mode defaults: --bg: #0a0a0a, --surface: #111111, --text: #fafafa
- Remove all orange #ff4a2b references
- Primary buttons: white solid with black text
- Secondary buttons: white outline (1px)
- Navbar active: white text + thin underline
- Borders: rgba(255,255,255,0.10) / rgba(255,255,255,0.20)

### Typography & Layout
- Geo Sans / Geist Mono tokens updated
- Section spacing: py-32 md:py-40, mb-16 between title and content
- Container: max-w-[1200px] mx-auto px-6 md:px-10
- Bento grid portfolio: 12 columns, featured 7+5, rows of 4

### Portfolio (Bento Grid 12 Kolom)
- Row 1: featured card 7 kolom + 5 kolom lain
- Row 2: tiga card @4 kolom masing-masing
- Mobile: 1 kolom per baris
- Thumbnail: grayscale 100% → hover ke grayscale 0, transisi 300ms
- CTA di slot terakhir jika count % 12 ≠ 0

### Prestasi Section
- Timeline/tabel bersih, bukan card-card kecil
- Setiap baris: tahun (mono kiri), judul, deskripsi, garis pemisah tipis
- Hover baris naik sedikit kontras

### Harga Jasa Section
- 3 kolom pricing sejajar
- Paket tengah: border putih lebih terang + label "Populer" (chip putih solid)
- Daftar fitur ikon centang tipis
- Tombol di dasar (mt-auto)

### Hero Section (Warna Saja yang Diubah)
- "SAECAR" putih solid (#fafafa)
- "FADHILLAH" outline putih (text-stroke 1.5px, fill transparan)
- Huruf D dan H dibalik (solid putih)
- Foto: filter grayscale(1) contrast(1.05)
- Background: grid lines tipis (64px, opacity 4-5%) + radial glow putih halus (opacity 6-8%)
- Noise grain tipis (opacity 3%, pointer-events-none)

### Animasi
- Scroll reveal: opacity 0→1 + translateY 24px→0, 600-700ms, cubic-bezier(0.22,1,0.36,1), stagger 80ms
- Hover tombol: translateY(-1px) + border lebih terang, 200ms
- Hero title hover: teks fill berubah dari outline ke solid

### Mode Gelap/Merah (Optional)
- Toggle kecil di navbar
- localStorage menyimpan preferensi
- prefers-color-scheme dihormati di load pertama

### File Changes
- app.css: warna token baru, background effects, card styles, navbar
- home.tsx: grid layout perubahan, hero warna, mode toggle
- Komponen lain: warna text, border, gap updated

### Tanpa Ubah
- Logika backend, route, auth
- Hero marquee (hanya warna)
- Fix login OAuth yang sudah ada
- Tidak ada library baru kecuali motion (opsional)