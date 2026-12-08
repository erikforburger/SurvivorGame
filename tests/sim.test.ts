import { describe, expect, it } from "vitest";
import { Clock, TICKS_PER_DAY, TICKS_PER_HOUR } from "../src/sim/clock";
import { Character } from "../src/sim/character";
import { Simulation } from "../src/sim/simulation";
import { Tile, generateTown } from "../src/sim/world";

describe("clock", () => {
  it("starts at 08:00 on day 1 and rolls over days", () => {
    const c = new Clock(8);
    expect(c.formatTime()).toBe("Day 1, 08:00");
    c.tick = TICKS_PER_HOUR * 16;
    expect(c.formatTime()).toBe("Day 2, 00:00");
    expect(c.daylight).toBe(0);
    c.tick = TICKS_PER_HOUR * 28; // 12:00 day 2
    expect(c.daylight).toBe(1);
  });
});

describe("needs", () => {
  it("an idle day costs about 2000 kcal and 2.5 L of water", () => {
    const ch = new Character("t");
    ch.updateNeeds(24, false);
    expect(ch.kcalDeficit).toBeCloseTo(2000, 0);
    expect(ch.waterDeficit).toBeCloseTo(2.5, 5);
  });
  it("about three days without water is fatal", () => {
    const ch = new Character("t");
    for (let h = 0; h < 72 && ch.alive; h++) ch.updateNeeds(1, false);
    expect(ch.alive).toBe(false);
    expect(ch.causeOfDeath).toBe("dehydration");
  });
});

describe("world", () => {
  it("is deterministic for a seed", () => {
    const a = generateTown(42);
    const b = generateTown(42);
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
    expect(a.spawn).toEqual(b.spawn);
  });
  it("spawns the player on a walkable floor tile", () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const w = generateTown(seed);
      expect(w.get(w.spawn.x, w.spawn.y)).toBe(Tile.Floor);
    }
  });
});

describe("simulation", () => {
  it("sleep fast-forwards and wakes the player when rested", () => {
    const sim = new Simulation(7);
    sim.player.sleepDebt = 16;
    sim.toggleSleep();
    expect(sim.clock.speedIndex).toBeGreaterThan(0);
    let ticks = 0;
    while (sim.player.activity === "sleeping" && ticks < TICKS_PER_DAY) { sim.step(); ticks++; }
    expect(sim.player.activity).toBe("idle");
    expect(sim.clock.speedIndex).toBe(0);
  });
  it("power fails within the first few days and fridge food then spoils", () => {
    const sim = new Simulation(3);
    expect(sim.infra.powerOn(0)).toBe(true);
    expect(sim.infra.powerOn(24 * 6)).toBe(false);
    expect(sim.infra.fridgeSafe(sim.infra.powerFailsAt + 5)).toBe(false);
  });
});
