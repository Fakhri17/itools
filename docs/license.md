# Third-Party Licenses & Audit

This document lists the third-party software dependencies, non-code assets, and external services used by **itools**, along with their licenses and compatibility notes with the project's dual license (`MIT OR GPL-3.0-only`).

## Audit Summary

- **Total lockfile packages audited:** 247 (211 installed on this platform)
- **Blocking / conflicting licenses found:** **None**
  - GPL / AGPL / LGPL packages: `0`
  - Non-commercial licenses: `0`
  - Unlicensed / unknown packages: `0` (see note on `memorystream` below)

### License Distribution (`package-lock.json` + `node_modules`)

| License | Count (Lockfile) | Notes |
| --- | ---: | --- |
| MIT | 214 | Includes `memorystream@0.3.1` (uses legacy `licenses` array) |
| MPL-2.0 | 12 | `lightningcss` + 11 optional platform binaries (build-time CSS compiler) |
| ISC | 11 | Permissive |
| Apache-2.0 | 3 | `typescript`, `detect-libc`, `baseline-browser-mapping` |
| 0BSD | 2 | `tslib` (optional) |
| BlueOak-1.0.0 | 2 | `graceful-fs`, `isexe` (permissive) |
| BSD-2-Clause | 1 | `entities` |
| BSD-3-Clause | 1 | `source-map-js` |
| CC-BY-4.0 | 1 | `caniuse-lite` (dev/build-time browser support data) |

## Direct Dependencies

### Listed under `dependencies`

| Package | Resolved Version | License | Runtime / Build Role |
| --- | --- | --- | --- |
| `vue` | `3.5.46` | MIT | Client-side UI framework (bundled) |
| `vue-router` | `5.5.1` | MIT | SPA client-side routing (bundled) |
| `pinia` | `4.1.0` | MIT | State management (bundled) |
| `tailwindcss` | `4.3.5` | MIT | CSS compiler (build-time only) |
| `@tailwindcss/vite` | `4.3.5` | MIT | Vite plugin for Tailwind CSS (build-time only) |

### Listed under `devDependencies`

| Package | Resolved Version | License | Role |
| --- | --- | --- | --- |
| `vite` | `8.3.8` | MIT | Build tool & dev server |
| `@vitejs/plugin-vue` | `6.0.11` | MIT | Vue SFC Vite plugin |
| `vite-plugin-vue-devtools` | `8.2.1` | MIT | DevTools Vite plugin |
| `typescript` | `6.0.3` | Apache-2.0 | TypeScript compiler |
| `vue-tsc` | `3.3.14` | MIT | Vue TypeScript type checker |
| `@vue/tsconfig` | `0.9.1` | MIT | Vue TypeScript config preset |
| `@tsconfig/node24` | `24.0.6` | MIT | Node 24 TypeScript config preset |
| `@types/node` | `24.19.2` | MIT | Node.js type definitions |
| `npm-run-all2` | `9.0.4` | MIT | Parallel/sequential npm script runner |

## Non-Code Assets

### Fonts (Loaded at Runtime via Google Fonts CDN)

Font files are not vendored in this repository; stylesheets are loaded from `https://fonts.googleapis.com` in `index.html`.

| Font Family | License | Upstream |
| --- | --- | --- |
| Bricolage Grotesque | SIL Open Font License 1.1 (OFL-1.1) | Atelier Triay / Google Fonts |
| IBM Plex Sans | SIL Open Font License 1.1 (OFL-1.1) | IBM / Google Fonts |
| IBM Plex Mono | SIL Open Font License 1.1 (OFL-1.1) | IBM / Google Fonts |

### Icons (Loaded at Runtime via jsDelivr CDN)

| Asset | Version | License | Upstream |
| --- | --- | --- | --- |
| Bootstrap Icons | `1.13.2` | MIT | The Bootstrap Authors (`cdn.jsdelivr.net`) |

### First-Party Brand & Generated Assets

- `public/icon.svg`, `public/favicon.ico`, and build-generated PNGs (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `og-image.png`, `screenshot-wide.png`, `screenshot-narrow.png` produced by `build/brandPng.ts`) are original project branding assets. As noted in `README.md`, the `itools` name, logo, and branding are not covered by the MIT/GPL-3.0 code licenses.

### Built-In Reference Data & Algorithms

- No third-party vendored source files or copied code blocks with external copyright headers were found in `src/`, `build/`, `public/`, or `tests/`.
- Built-in datasets (`src/lib/httpStatusCodes.ts`, `src/lib/htmlEntity.ts`, `src/lib/loremIpsum.ts`) consist of standard web specifications/tables and public-domain Lorem Ipsum text.

## External Runtime Services (Not Bundled)

Certain tools make client-side browser requests or link to external third-party services. These are not licensed software dependencies, but deployers should be aware of each service's Terms of Service:

| Service | Used In | Notes |
| --- | --- | --- |
| `ipwho.is` (`https://ipwho.is/`) | `src/lib/ipLookup.ts` | Free tier has rate limits and separate commercial terms; review ipwho.is ToS before commercial deployment. |
| Cloudflare DNS over HTTPS (`https://cloudflare-dns.com/dns-query`) | `src/lib/dnsLookup.ts` | Public DoH resolver; subject to Cloudflare 1.1.1.1 terms. |
| OpenStreetMap / Google Maps links | `src/tools/exif-viewer/Tool.vue`, `src/tools/ip-lookup/Tool.vue` | Outbound links only (no SDK or map tiles embedded). |

## Flagged / Notable Items for Review

No dependencies conflict with `MIT OR GPL-3.0-only`. The items below are flagged for transparency:

1. **`lightningcss` (`1.33.0`) + 11 optional native binaries — `MPL-2.0` (Weak Copyleft)**
   - **Pulled in by:** `@tailwindcss/node` (via `tailwindcss` / `@tailwindcss/vite`) and `vite`.
   - **Impact:** Low / no conflict. `MPL-2.0` is file-level weak copyleft and is compatible with both MIT and GPL-3.0-only projects when used unmodified. Furthermore, `lightningcss` is a build-time CSS compiler and is not bundled into `dist/`.
   - **Note:** Because `tailwindcss` and `@tailwindcss/vite` are currently listed under `dependencies` instead of `devDependencies` in `package.json`, dependency scanners classify `lightningcss` as a production dependency.

2. **`caniuse-lite` (`1.0.30001826`) — `CC-BY-4.0` (Attribution)**
   - **Pulled in by:** `browserslist` (dev/build-time only).
   - **Impact:** None for end-user distribution (`dist/`), as it is only used during build/tooling. If redistributed, `CC-BY-4.0` requires attribution.

3. **`memorystream` (`0.3.1`) — `MIT` (Legacy Metadata Warning)**
   - **Pulled in by:** `npm-run-all2` (dev dependency).
   - **Impact:** None (actually MIT-licensed). Its `package.json` uses the deprecated `"licenses"` array rather than the modern `"license"` string, so `package-lock.json` omits the `"license"` field and automated tools may report it as `UNKNOWN`.

4. **`ipwho.is` External API — Third-Party Service Terms**
   - **Used in:** `src/lib/ipLookup.ts`.
   - **Impact:** Not a code license issue, but worth noting before public/commercial hosting if the free tier restricts commercial usage or exceeds rate limits.
