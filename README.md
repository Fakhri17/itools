# itools

Client-side online toolkit built with Vue 3, TypeScript, Vite, Pinia, Vue Router, and Tailwind CSS v4.

## Development

```sh
npm install
npm run dev
```

## Architecture

- `src/components/ui`: reusable UI primitives such as copy button, file drop, code area, and tool card
- `src/components/layout`: application shell components (header, sidebar, command palette, and tool layout)
- `src/tools/<slug>`: self-contained tools (`meta.ts`, `Tool.vue`, and optional Web Workers)
- `src/lib`: framework-independent tool logic and shared helpers
- `src/registry`: auto-discovered tool registry and category definitions
- `src/stores`: Pinia global state (theme, favorites, recent tools, and app errors)
- `src/pages`: route-level pages
- `src/router`: SPA routes generated from the tool registry
- `src/types`: shared TypeScript types

All text, developer, security, conversion, and image processing happens locally in the browser (except IP Lookup and DNS Lookup, which query public endpoints directly).

## License

This project is dual-licensed under either the [MIT License](LICENSE-MIT) or the [GNU General Public License v3.0](LICENSE-GPL), at your option.

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in this project shall be dual-licensed as above, without any additional terms or conditions.

Note: The `itools` name, logo, and branding are not covered by these licenses and remain the property of their respective owner.

For third-party dependencies, fonts, icons, and external service notices, see [docs/license.md](docs/license.md).
