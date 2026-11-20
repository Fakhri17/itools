# itools — Aturan Project

Situs kumpulan tools internet gratis yang berjalan **sepenuhnya di browser (client-side)**. Tidak ada backend sendiri. Berbentuk SPA dan di-deploy ke Netlify sebagai static site.

## Stack

- **TypeScript**
- **Vue 3** + Vite (Composition API, `<script setup lang="ts">`)
- **Pinia** untuk state global (tema, favorit, recent tools, dan state yang dibagi antar komponen)
- **Vue Router** dalam mode SPA (`createWebHistory`)
- **Tailwind CSS v4**
  Jangan menambah atau mengganti stack ini (misalnya ke Nuxt, SSR, atau SSG) tanpa diminta.

## Aturan TypeScript

- Semua file pakai TypeScript: `.ts` untuk logic, `<script setup lang="ts">` untuk komponen. Tidak ada file `.js` baru di `src/`.
- Mode `strict` tetap aktif. Jangan melonggarkan `tsconfig` untuk menghindari error.
- Hindari `any`. Kalau tipenya memang belum jelas, pakai `unknown` lalu dipersempit.
- Props dan emits diberi tipe: `defineProps<{...}>()` dan `defineEmits<{...}>()`.
- Response API luar diberi interface sendiri, dan datanya dicek dulu sebelum dipakai.
- Tipe yang dipakai bersama ditaruh di `src/types/`.
- Type-check (`vue-tsc --noEmit`) harus lolos tanpa error.

## Aturan Pinia

- Store global di `src/stores/`, pakai setup store (`defineStore('id', () => {...})`).
- State lokal milik satu tool cukup pakai `ref`/`reactive` atau composable di folder tool. Store khusus tool hanya dibuat kalau state-nya memang perlu bertahan saat pindah halaman.
- Store yang disimpan ke `localStorage` membaca dan menulisnya dengan try/catch.

## Aturan Router (SPA)

- Route tool di-generate dari registry, jangan ditulis manual satu per satu.
- Semua halaman di-load lazy (`() => import(...)`).
- Update `document.title` dan meta description di `router.afterEach` berdasarkan data route.
- `public/_redirects` wajib berisi `/* /index.html 200` supaya refresh di Netlify tidak 404.

## ATURAN LIBRARY (WAJIB)

- **Jangan pernah menjalankan `npm install`, `pnpm add`, `yarn add`, atau perintah sejenis.** Semua library diinstall manual oleh saya.
- Sebelum memakai library apa pun, cek `package.json`. Kalau belum ada:
  1. Berhenti dulu, jangan tulis kode yang meng-import library itu.
  2. Beri tahu saya: nama library, alasan butuh, perintah install persisnya, dan alternatif tanpa library kalau ada.
  3. Lanjut hanya setelah saya konfirmasi sudah install.
- Utamakan API bawaan browser: Web Crypto, Canvas, File API, Blob, URL, TextEncoder, Intl, Clipboard API, `fetch`, Web Worker.
- Library berat (wasm, model AI, dan sejenisnya) wajib di-load dengan dynamic `import()` dan hanya di dalam tool yang memakainya.
- Jangan pakai CDN `<script>` sebagai jalan pintas untuk menghindari install.

## Struktur Folder

```
src/
  tools/
    <slug>/
      meta.ts          # metadata tool (wajib)
      Tool.vue         # UI tool (wajib)
      use<Nama>.ts     # composable, opsional
  lib/                 # fungsi murni tanpa Vue, bisa dites
  components/
    layout/            # AppHeader, AppSidebar, ToolLayout
    ui/                # CopyButton, FileDrop, CodeArea, dll
  registry/            # auto-registrasi tool
  router/
  pages/               # Home, Category, NotFound
  stores/              # Pinia store global
  types/               # tipe shared (ToolMeta, Category, dll)
public/
  _redirects           # /* /index.html 200 (SPA fallback Netlify)
```

## Format `meta.ts`

```ts
import type { ToolMeta } from "@/types/tool";

export default {
  slug: "ip-lookup", // sama dengan nama folder, kebab-case
  name: "IP Lookup",
  description: "Cek IP publik, lokasi, dan ISP kamu.", // 1 kalimat, dipakai untuk SEO
  category: "network", // harus salah satu dari src/registry/categories
  tags: ["ip", "geolocation", "isp"],
  icon: "🌐",
  offline: false, // true kalau 100% jalan tanpa internet
  externalApi: "ipwho.is", // isi nama API kalau ada request keluar, selain itu null
  status: "stable", // 'stable' | 'beta'
  icon: "bi-hdd-network", // class Bootstrap Icons (tanpa emoji)
  offline: false, // metadata internal: true kalau 100% jalan tanpa internet
  externalApi: "ipwho.is", // metadata internal: isi nama API kalau ada request keluar, selain itu null
  status: "stable", // metadata internal: 'stable' | 'beta'
} satisfies ToolMeta;
```

## Cara Menambah Tool Baru

1. Buat folder `src/tools/<slug>/` berisi `meta.ts` dan `Tool.vue`.
2. **Jangan edit router, menu, home, atau search secara manual.** Semuanya otomatis dari registry (`import.meta.glob`).
3. `Tool.vue` dibungkus `ToolLayout` dan memakai komponen dari `components/ui/` kalau ada yang cocok.
4. Logic yang bisa dipisah taruh di `src/lib/` sebagai fungsi murni.
5. Kalau butuh kategori baru, tambahkan ke daftar kategori dan sebutkan di ringkasan perubahan.

## Aturan Kode

- Satu tool tidak boleh meng-import file milik tool lain. Kalau ada kode yang dipakai bersama, pindahkan ke `lib/` atau `components/ui/`.
- Komponen UI shared baru hanya dibuat kalau dipakai minimal 2 tool. Kalau belum, tulis lokal di folder tool dulu.
- Semua request ke API luar:
  - lewat satu fungsi di `lib/` supaya provider gampang diganti
  - ada state loading, error, dan pesan yang jelas kalau rate limit atau gagal
  - di UI tampilkan keterangan bahwa data dikirim ke API pihak ketiga
- Jangan tampilkan label/badge seperti `Offline`, sumber API (misalnya `ipwho.is`), atau status (`Beta`) di kartu maupun halaman tool.
- Jangan pakai emoji di UI; gunakan icon dari Bootstrap Icons (`bi-*`).
- Data user tidak boleh dikirim ke mana pun kecuali memang inti tool (contohnya IP lookup).
- Proses berat (lebih dari ~100ms) dijalankan di Web Worker supaya UI tidak freeze.
- UI responsif (mobile-first), support dark mode, elemen interaktif bisa diakses keyboard.
- Teks UI dalam bahasa Indonesia, nama variabel dan fungsi dalam bahasa Inggris.
- Jangan menambah fitur, halaman, atau refactor di luar yang diminta.

## Setelah Selesai Mengerjakan

Beri ringkasan singkat:

- file yang dibuat atau diubah
- library yang perlu saya install (kalau ada), lengkap dengan perintahnya
- hal yang belum selesai atau perlu dicek manual
