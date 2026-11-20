Baca `AGENTS.md` di root project dulu dan ikuti semua aturannya, terutama: **jangan install library apa pun.**

Project Vue 3 + Vite baru saja saya buat dengan create-vue. Library yang sudah saya install bisa dicek di `package.json`. Kalau ada yang kurang untuk MVP di bawah, sebutkan di awal sebelum mulai menulis kode.

## Tujuan MVP

Bangun kerangka situs **itools**: kumpulan tools client-side yang gampang ditambah tool baru cukup dengan menambah satu folder.

## Yang Dikerjakan

### 1. Bersihkan template

Hapus komponen, asset, dan style contoh bawaan create-vue yang tidak dipakai.

### 2. Registry otomatis

- `src/registry/` membaca semua `src/tools/*/meta` (eager) dan `src/tools/*/Tool.vue` (lazy) memakai `import.meta.glob`.
- Export: daftar tools, daftar kategori, helper `getToolBySlug`, `getToolsByCategory`, dan `getRelatedTools`.
- Kategori awal: `network`, `developer`, `text`, `security`, `converter`, masing-masing punya nama tampilan dan icon.
- Kalau ada `meta` yang slug-nya tidak sama dengan nama folder atau kategorinya tidak dikenal, tampilkan warning di console (mode dev saja).

### 3. Routing

- `/` untuk Home
- `/kategori/:category` untuk daftar tool per kategori
- `/:slug` untuk halaman tool, di-generate dari registry
- 404 untuk slug yang tidak ada
- `document.title` dan meta description diupdate per halaman dari data `meta`
- `public/_redirects` berisi `/* /index.html 200`

### 4. Layout

- `AppHeader`: logo/nama, search, toggle dark mode
- Sidebar kategori (di mobile jadi drawer)
- `ToolLayout`: judul, deskripsi, badge (offline / pakai API eksternal / beta), slot isi tool, dan bagian "Tools terkait"

### 5. Home

- Search instan berdasarkan name, description, dan tags (filter biasa, tanpa library)
- Grid kartu tool, dikelompokkan per kategori
- Bagian "Terakhir dipakai" dan "Favorit" (localStorage). Tombol favorit ada di kartu dan di halaman tool.

### 6. Komponen UI shared

`CopyButton`, `CodeArea` (textarea monospace dengan tombol copy dan clear), dan `FileDrop` (drag & drop + klik untuk pilih file).

### 7. Tools awal (6)

| slug                 | kategori  | catatan                                                                                                  |
| -------------------- | --------- | -------------------------------------------------------------------------------------------------------- |
| `ip-lookup`          | network   | `fetch` ke `https://ipwho.is/`, tampilkan IP, negara, kota, ISP, timezone. Fungsi request ada di `lib/`. |
| `json-formatter`     | developer | format, minify, validasi, dan tampilkan pesan error beserta posisinya                                    |
| `base64`             | converter | encode dan decode teks, support UTF-8                                                                    |
| `uuid-generator`     | developer | `crypto.randomUUID()`, generate banyak sekaligus, copy semua                                             |
| `hash-generator`     | security  | SHA-1, SHA-256, SHA-384, SHA-512 lewat Web Crypto, untuk teks dan file                                   |
| `password-generator` | security  | atur panjang dan jenis karakter, pakai `crypto.getRandomValues`, ada indikator kekuatan                  |

### 8. Tidak termasuk MVP

SSG/prerender, PWA, i18n, unit test, sitemap, analytics, dan iklan. Tapi struktur kodenya jangan menyulitkan kalau nanti ditambahkan.

## Cara Kerja

1. Tampilkan dulu rencana singkat: struktur file yang akan dibuat dan library yang dibutuhkan tapi belum ada. Tunggu konfirmasi saya.
2. Kerjakan bertahap: registry + router + layout dulu, lalu home, lalu tools satu per satu.
3. Pastikan `npm run dev` dan `npm run build` jalan tanpa error.
4. Di akhir, beri ringkasan sesuai format di `AGENTS.md`, ditambah langkah singkat cara menambah tool ke-7.
