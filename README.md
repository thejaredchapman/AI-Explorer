# AI-Explorer

An interactive field guide to AI: core concepts, a side-by-side model comparison (with a data-pulled date and Markdown export), products, code editors, resources and build guides. A draggable compass points at the section you are reading.

Built with TypeScript, React 19, Vite and Framer Motion. Requires Node 22.18+ (scripts run as TypeScript directly).

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check, then production build into dist/
npm test         # unit, component and refresh-script tests
```

Model data lives in `src/data/llmData.ts` (`dataAsOf` is the date shown on the page). A weekly agent built on the Anthropic SDK (`scripts/refresh-agent.ts`) checks it against provider pages and opens a PR; run it locally with `ANTHROPIC_API_KEY=... npm run refresh`. Section order, and each section's compass bearing, lives in `src/data/sections.ts`.

Use cases live in `src/data/useCaseData.ts` (50 per industry across ten industries, plus 100 creative ideas). Each entry is `[title, riskFlags]`; the A to D safety grade is computed from the flags by `gradeOf`, never stored. The Model Lab (Claude 5 family, ways in, cost lab, benchmarks, missions, quiz and the provider radar) lives in `src/data/modelLabData.ts`; its `labAsOf` date and the radar are refreshed by hand.

Guided demo: click "Take the guided tour" on the home page, or open the site with `?demo=1`. It auto-advances every 9s; use the arrow keys to step, Space to play/pause and Esc to exit. The script (one stop per section, with narration) lives in `src/data/demoTour.ts`; each stop's `id` must match a section in `src/data/sections.ts`.

Glass Demo: the "Glass Demo" tab (section `#glass-demo`) is an interactive demo mode with frosted-glass panels. Compare two models head to head, rank every model by weighted priorities, or start from an atlas use case to see its safety grade and best-fit models. "Play demo" auto-steps through scripted scenes (pause any time, or just start using the controls). Presets, keyword rules and the scene script live in `src/data/glassDemo.ts`.
