# SurvivorGame: working notes for Claude

Design document (source of truth for design): https://docs.google.com/document/d/1L4k0_iECQ_ntKNYvntooGSo_12j02Vu_E0VQErz_lAo/edit

## Architecture rules
- `src/sim/` is the simulation. It must never import from `src/render/`, `src/hud.ts` or touch the DOM.
- Renderers implement `Renderer` (`src/render/renderer.ts`). ASCII now, sprites later.
- One continuous clock: 10 ticks per game second. "Task mode" is the clock running faster, never a separate system.
- Needs use real-world units (kcal, litres, hours). Cite the source of a real-world number in a comment.
- All randomness goes through the seeded `Rng`. Same seed, same world.
- Tile = 1 metre.

## Workflow
- `npm test` must pass and `npm run build` must succeed before each commit.
- One commit per feature. Update `docs/CHANGELOG.md` with each change.
- `npm run build` produces a single self-contained `dist/index.html`, which is published as the playable build.
