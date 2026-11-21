# MVP itools

Baca `AGENTS.md` di root project dulu dan ikuti semua aturannya, terutama: **jangan install library apa pun.**

**Status: selesai.** Semua poin di bawah sudah dikerjakan dan `npm run build` (termasuk type-check) lolos. Sisa pengecekan ada di bagian [Belum dicek](#belum-dicek).

## Tujuan

Kerangka situs **itools**: kumpulan tools client-side yang gampang ditambah tool baru cukup dengan menambah satu folder.

## Cakupan

### 1. Bersihkan template

Komponen, asset, store, dan style contoh bawaan create-vue sudah dihapus.

### 2. Registry otomatis

- `src/registry/` membaca semua `src/tools/*/meta.ts` (eager) dan `src/tools/*/Tool.vue` (lazy) memakai `import.meta.glob`.
- Export: daftar tools, daftar kategori, helper `getToolBySlug`, `getToolsByCategory`, dan `getRelatedTools`.
- Kategori awal: `network`, `developer`, `text`, `security`, `converter`, masing-masing punya nama tampilan, deskripsi, dan icon.
- Kalau slug tidak sama dengan nama folder, kategori tidak dikenal, atau `Tool.vue` tidak ada, muncul warning di console (mode dev saja).

### 3. Routing

- `/` untuk Home
- `/kategori/:category` untuk daftar tool per kategori
- `/:slug` untuk halaman tool, di-generate dari registry
- 404 untuk slug atau kategori yang tidak ada
- `document.title` dan meta description diupdate per halaman dari data `meta`
- `public/_redirects` berisi `/* /index.html 200`

### 4. Layout

- `AppHeader`: logo, search, toggle dark mode
- Sidebar kategori (di mobile jadi drawer, bisa ditutup dengan Escape)
- `ToolLayout`: breadcrumb, judul, deskripsi, tombol favorit, slot isi tool, dan bagian "Tools terkait" (tanpa badge offline / sumber API / beta)
- Gaya visual mengikuti bagian "Aturan Desain UI" di `AGENTS.md`

### 5. Home

- Search instan berdasarkan name, description, dan tags (filter biasa, tanpa library)
- Grid kartu tool, dikelompokkan per kategori
- Bagian "Terakhir dipakai" dan "Favorit" (localStorage). Tombol favorit ada di kartu dan di halaman tool.

### 6. Komponen UI shared

`CopyButton`, `CodeArea` (textarea monospace dengan tombol copy dan clear), `FileDrop` (drag & drop + klik untuk pilih file), dan `ToolCard`.

### 7. Tools awal (6)

| slug                 | kategori  | perilaku                                                                                                                                                                                                                             |
| -------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ip-lookup`          | network   | `fetch` ke `https://ipwho.is/` lewat `lib/ipLookup.ts`. Tampilkan IP, negara, kota, ISP, timezone, ASN, dan koordinat. Format IP divalidasi sebelum request. Hasil per IP di-cache selama sesi, IP sendiri selalu diambil ulang. |
| `json-formatter`     | developer | Format, minify, validasi, dan pesan error dengan baris dan kolom. Input mulai 200 ribu karakter diproses di Web Worker.                                                                                                              |
| `base64`             | converter | Encode dan decode teks UTF-8. Pakai `Uint8Array.toBase64/fromBase64` kalau browser mendukung, dengan fallback. Input di atas 50 ribu karakter di-debounce.                                                                        |
| `uuid-generator`     | developer | UUID v4, 1–100 sekaligus, salin semua. Mengubah jumlah hanya menambah atau memotong daftar. Opsi huruf besar dan tanda hubung hanya mengubah format. Fallback ke `getRandomValues` kalau `randomUUID` tidak tersedia.             |
| `hash-generator`     | security  | SHA-1, SHA-256, SHA-384, SHA-512 lewat Web Crypto, untuk teks dan file. Teks di-debounce. File di-hash di Web Worker, maksimal 1 GB.                                                                                               |
| `password-generator` | security  | Pilihan panjang 16, 20, atau 24 karakter dan jenis karakter bisa diatur. Pakai `crypto.getRandomValues` tanpa bias. Indikator kekuatan dihitung dari pool karakter yang dipakai.                                                  |

### 8. Tidak termasuk MVP

SSG/prerender, PWA, i18n, unit test, sitemap, analytics, dan iklan. Struktur kodenya dibuat supaya tidak menyulitkan kalau nanti ditambahkan.

## Belum dicek

- Uji manual di browser (`npm run dev`): hash file besar, JSON besar, dark mode, dan tampilan mobile.
- Jalur `Uint8Array.toBase64/fromBase64` bawaan browser. Sejauh ini yang teruji baru fallback-nya.

## Cara Menambah Tool Baru

1. Buat folder `src/tools/<slug>/` (kebab-case).
2. Isi `meta.ts` sesuai format di `AGENTS.md`. `slug` harus sama dengan nama folder, `category` harus ada di `src/registry/categories.ts`.
3. Buat `Tool.vue`, bungkus dengan `<ToolLayout :meta="meta">`, dan pakai komponen dari `components/ui/` kalau cocok.
4. Taruh logic murni di `src/lib/`. Proses berat pindahkan ke `<nama>.worker.ts` di folder tool (lihat bagian "Performa" di `AGENTS.md`).
5. Selesai. Route, menu, home, dan search otomatis ikut terisi.
