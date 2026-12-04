# itools — Aturan Project

Situs kumpulan tools internet gratis yang berjalan **sepenuhnya di browser (client-side)**. Tidak ada backend sendiri. Berbentuk SPA dan di-deploy ke Netlify sebagai static site.

## Stack

- **TypeScript**
- **Vue 3** + Vite (Composition API, `<script setup lang="ts">`)
- **Pinia** untuk state global (tema, favorit, recent tools, dan state yang dibagi antar komponen)
- **Vue Router** dalam mode SPA (`createWebHistory`)
- **Tailwind CSS v4**, token desain di `src/assets/main.css`
- **Bootstrap Icons** dan **Google Fonts**, dimuat lewat `<link>` di `index.html`

Jangan menambah atau mengganti stack ini (misalnya ke Nuxt, SSR, atau SSG) tanpa diminta.

## Aturan TypeScript

- Semua file pakai TypeScript: `.ts` untuk logic, `<script setup lang="ts">` untuk komponen. Tidak ada file `.js` baru di `src/`.
- Mode `strict` dan `noUncheckedIndexedAccess` tetap aktif. Jangan melonggarkan `tsconfig` untuk menghindari error.
- Hindari `any`. Kalau tipenya memang belum jelas, pakai `unknown` lalu dipersempit.
- Props dan emits diberi tipe: `defineProps<{...}>()` dan `defineEmits<{...}>()`.
- Response API luar diberi interface sendiri, dan datanya dicek dulu sebelum dipakai.
- Tipe yang dipakai bersama ditaruh di `src/types/`.
- `npm run build` (sudah termasuk type-check `vue-tsc --build`) harus lolos tanpa error.

## Aturan Pinia

- Store global di `src/stores/`, pakai setup store (`defineStore('id', () => {...})`). Saat ini ada `theme` dan `tools` (favorit, recent, query search).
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
- Jangan pakai CDN `<script>` sebagai jalan pintas untuk menghindari install. Pengecualian yang sudah disetujui hanya stylesheet font dan ikon di `index.html`.

## Struktur Folder

```
src/
  tools/
    <slug>/
      meta.ts          # metadata tool (wajib)
      Tool.vue         # UI tool (wajib)
      use<Nama>.ts     # composable, opsional
      <nama>.worker.ts # Web Worker khusus tool ini, opsional
  lib/                 # fungsi murni tanpa Vue, bisa dites
                       # termasuk helper bersama: debounce.ts, workerClient.ts
  components/
    layout/            # AppHeader, AppSidebar, ToolLayout
    ui/                # CopyButton, FileDrop, CodeArea, ToolCard
  registry/            # auto-registrasi tool + daftar kategori
  router/
  pages/               # Home, Category, NotFound
  stores/              # Pinia store global
  types/               # tipe shared (ToolMeta, Category, dll)
  assets/main.css      # Tailwind + token desain
public/
  _redirects           # /* /index.html 200 (SPA fallback Netlify)
```

## Format `meta.ts`

```ts
import type { ToolMeta } from "@/types/tool";

export default {
  slug: "ip-lookup", // sama dengan nama folder, kebab-case
  name: "IP Lookup",
  description: "Find the country, city, and ISP behind any IP address.", // 1 kalimat pendek dan santai, dipakai untuk card dan SEO
  category: "network", // harus salah satu dari src/registry/categories.ts
  tags: ["ip", "geolocation", "isp"], // dipakai untuk search dan tools terkait
  icon: "bi-hdd-network", // class Bootstrap Icons, tanpa emoji
  offline: false, // metadata internal: true kalau 100% jalan tanpa internet
  externalApi: "ipwho.is", // metadata internal: nama API kalau ada request keluar, selain itu null
  status: "stable", // metadata internal: 'stable' | 'beta'
} satisfies ToolMeta;
```

`offline`, `externalApi`, dan `status` hanya untuk catatan internal, tidak ditampilkan di UI.

## Cara Menambah Tool Baru

1. Buat folder `src/tools/<slug>/` berisi `meta.ts` dan `Tool.vue`.
2. **Jangan edit router, menu, home, atau search secara manual.** Semuanya otomatis dari registry (`import.meta.glob`). Kalau slug tidak sama dengan nama folder atau kategorinya tidak dikenal, muncul warning di console saat dev.
3. `Tool.vue` dibungkus `ToolLayout` dan memakai komponen dari `components/ui/` kalau ada yang cocok.
4. Logic yang bisa dipisah taruh di `src/lib/` sebagai fungsi murni.
5. Kalau butuh kategori baru, tambahkan ke `src/registry/categories.ts` dan tipe `CategoryId` di `src/types/tool.ts`, lalu sebutkan di ringkasan perubahan.

## Aturan Kode

- Satu tool tidak boleh meng-import file milik tool lain. Kalau ada kode yang dipakai bersama, pindahkan ke `lib/` atau `components/ui/`.
- Komponen UI shared baru hanya dibuat kalau dipakai minimal 2 tool. Kalau belum, tulis lokal di folder tool dulu.
- Semua request ke API luar:
  - lewat satu fungsi di `lib/` supaya provider gampang diganti
  - input divalidasi dulu sebelum request supaya kuota dan rate limit tidak terbuang
  - ada state loading, error, dan pesan yang jelas kalau rate limit atau gagal
- Jangan tampilkan label/badge seperti `Offline`, sumber API (misalnya `ipwho.is`), atau status (`Beta`) di kartu maupun halaman tool.
- Data user tidak boleh dikirim ke mana pun kecuali memang inti tool (contohnya IP lookup).
- UI responsif (mobile-first), support dark mode, elemen interaktif bisa diakses keyboard.
- Teks UI (label, pesan error, meta, SEO) dalam bahasa Inggris, kecuali fitur yang memang butuh bahasa Indonesia (misalnya output Terbilang atau satuan ons/kuintal). Format angka tampilan pakai `en-US`, tanggal pakai `en-GB`. Nama variabel dan fungsi dalam bahasa Inggris.
- Jangan menambah fitur, halaman, atau refactor di luar yang diminta.

## Performa

- Proses berat (lebih dari ~100ms) dijalankan di Web Worker supaya UI tidak freeze.
  - File worker ditaruh di folder tool (`<nama>.worker.ts`) dan memakai `handleWorkerRequests` dari `lib/workerClient.ts`.
  - Komponen memanggilnya lewat `createWorkerClient(() => new Worker(new URL('./<nama>.worker.ts', import.meta.url), { type: 'module' }))`. Pakai `cancel()` kalau ada request baru yang menggantikan, dan `dispose()` di `onBeforeUnmount`.
  - Contoh: `hash-generator` (hash file) dan `json-formatter` (input besar).
- Proses yang jalan saat mengetik dan inputnya bisa besar di-debounce pakai `lib/debounce.ts`.
- Kalau ada API bawaan browser yang lebih cepat tapi belum didukung semua browser, cek dulu ketersediaannya dan sediakan fallback (contoh: `Uint8Array.toBase64` di `lib/base64.ts`).

## Aturan Desain UI

- **Warna** hanya dari token di `src/assets/main.css`:
  - Netral pakai `stone-*`. Latar halaman `bg-paper` (gelap: `bg-stone-950`), panel `bg-white` (gelap: `bg-stone-900`).
  - Aksen pakai `accent-*` (oranye). Tombol utama `bg-accent-600 hover:bg-accent-700 text-white`.
  - Warna status: `rose` untuk error, `emerald` untuk sukses, `amber` untuk peringatan.
  - Jangan pakai `indigo`, `violet`, `purple`, atau `slate`. Tanpa gradient.
- **Font:**
  - `font-display` (Bricolage Grotesque) untuk judul. `h1`–`h3` sudah otomatis.
  - `font-sans` (IBM Plex Sans) untuk teks biasa.
  - `font-mono` (IBM Plex Mono) untuk kode, angka, breadcrumb, dan label kecil.
- **Bentuk:** `rounded-lg` untuk panel dan kartu, `rounded-md` untuk tombol dan input. Hindari `rounded-xl` ke atas. Pemisah pakai garis tipis (`border-stone-300/80`), bukan kotak bertumpuk atau shadow besar.
- **Label section kecil:** `font-mono text-xs uppercase tracking-[0.14em] text-stone-500`.
- **Fokus keyboard:** `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500`.
- **Ikon:** Bootstrap Icons (`<i class="bi bi-..." aria-hidden="true" />`). Jangan pakai emoji atau SVG inline baru.

## Setelah Selesai Mengerjakan

Beri ringkasan singkat:

- file yang dibuat atau diubah
- library yang perlu saya install (kalau ada), lengkap dengan perintahnya
- hal yang belum selesai atau perlu dicek manual
