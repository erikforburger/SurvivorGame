// Municipal services that fail after the collapse. Failure times are
// seeded per world, so every playthrough is a little different.
import { Rng } from "./rng";

export class Infrastructure {
  /** Game hour (since start of day 1) when grid power goes out. */
  readonly powerFailsAt: number;
  /** Water pressure starts dropping at this hour... */
  readonly waterDeclineStart: number;
  /** ...and is gone after this many hours (towers drain without pumps). */
  readonly waterDeclineHours = 18;

  constructor(seed: number) {
    const rng = new Rng(seed ^ 0x5eed);
    // Grid power: unattended plants trip within days.
    this.powerFailsAt = 24 * (1 + rng.next() * 3) + 8; // day 2-5
    // Water: gravity-fed towers keep pressure for a while after pumps lose power.
    this.waterDeclineStart = this.powerFailsAt + 12 + rng.next() * 48;
  }

  powerOn(hours: number): boolean {
    return hours < this.powerFailsAt;
  }

  /** 1 = full pressure, 0 = taps dry. */
  waterPressure(hours: number): number {
    const t = (hours - this.waterDeclineStart) / this.waterDeclineHours;
    return Math.max(0, Math.min(1, 1 - t));
  }

  /** Refrigerated food is unsafe ~4 h after power loss (USDA guidance for a closed fridge). */
  fridgeSafe(hours: number): boolean {
    return hours < this.powerFailsAt + 4;
  }
}
