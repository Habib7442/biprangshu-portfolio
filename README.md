# Biprangshu Bhattacharjee: vastu consultant website

Start with `CLAUDE.md`, then `docs/BUILD-PLAN.md`.

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev
```

- Site: http://localhost:3000
- Styles page, development only: http://localhost:3000/dev/styles

No env values are needed yet. When they are, copy `.env.example` to `.env.local` and fill it in.

## Checks

```
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

The browser test uses the last build, so build first. The first time, also run `npx playwright install chromium`.

## Where to change things

| What | Where |
|---|---|
| Phone, WhatsApp, email, address, hours, social links | `lib/settings.ts` (empty values stay hidden) |
| Fixed text | `messages/en.json`, `bn.json`, `hi.json` |
| Colours, type, spacing, corners | `app/tokens.css` |
