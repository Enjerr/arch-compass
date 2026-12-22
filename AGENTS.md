# AGENTS.md — ArchCompass

## Stack & Structure
- **Stack:** Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + Lucide Icons (100% client-side, GitHub Pages).
- **Data & Vocabulary:** `src/data/decisionTree.ts` (dual mode `client` / `architect`, decision levels, presets).
- **Domain Engine:** `src/engine/recommender.ts` (pure functions: `analyzeArchitecture`, `generateAdrMarkdown`).
- **UI Components:** `src/components/` (`DecisionTree.tsx`, `DiagramC4.tsx`, `AnalysisPanel.tsx`, `BlueprintPanel.tsx`, `Watermark.tsx`).

## Applicable Skills (`.agents/skills/`)
- `code-simplification`: Keep React/TS code readable, minimal nesting, preserve exact behavior.
- `systematic-debugging`: Trace root causes before patching UI or recommender rules.
- `writing-good-tests`: High-signal tests for `src/engine/recommender.ts` (*Name the break*, literal hand-derived expectations, no change detectors).

## Skipped Skills (Java/Spring Boot only)
`backend-feature`, `backend-bugfix`, `backend-pr-review`, `code-quality`, `openapi-contract`, `run`, `spring-boot-testing`, and `validation` belong to Java 21 / Spring Boot 4 / Maven repositories and are intentionally excluded from this frontend repo.

## Verification & Git Rules
- Type check: `.\node_modules\.bin\tsc.cmd -b` (Windows) / `npx tsc -b` (CI).
- Unit tests: `npm test` (Node native test runner executing `src/engine/recommender.test.ts`).
- Production build: `npm run build` (runs on GitHub Actions `ubuntu-latest`; local Windows App Control may block Rollup native `.node`).
- **Git rule:** Never push directly to `main`. Work on feature branches and merge via Pull Request.
