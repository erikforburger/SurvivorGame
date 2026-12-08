# Changelog

## 0.1.0 (2026-12-08): Build stage 1, core
- Simulation clock: 10 ticks/s, pause, speeds 1x / 10x / 60x / 360x / 1440x.
- Procedural town: street grid, houses with kitchen (sink, fridge, cupboard) and bed. Seeded (`?seed=` in URL).
- Character needs in real units: calories, water (litres), sleep debt. Death from dehydration (~3 days) and starvation.
- Infrastructure collapse: grid power fails on day 2-5; water pressure fails 12-60 h later; fridge food unsafe 4 h after power loss.
- Sleep as the first "task": fast-forwards at 1440x, interrupted by thirst, hunger or waking rested. Exhaustion forces collapse.
- Interrupts drop the game to real time with an on-screen banner.
- ASCII renderer on a square tile grid behind a swappable `Renderer` interface; day/night lighting.
- Tests for clock, needs, world generation and sleep.
