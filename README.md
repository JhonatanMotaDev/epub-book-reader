# Margin.

Personal, minimalist, offline-first EPUB reader PWA.

## Tech Stack

- **React + TypeScript + Vite**
- **Tailwind CSS** + CSS Design Tokens (`src/styles/tokens.css`)
- **EPUB.js** (paginated horizontal reading, CFI persistence, annotations)
- **Dexie.js / IndexedDB** (local book blobs, reading progress, highlights, notes, preferences)
- **vite-plugin-pwa + Workbox** (offline app shell & installability)
- **Vitest + Playwright** (unit & E2E testing)

## Getting Started

```bash
npm install
npm run dev
```

## Build & Preview

```bash
npm run build
npm run preview
```

## Tests & Lint

```bash
npm run test
npm run lint
npm run test:e2e
```
