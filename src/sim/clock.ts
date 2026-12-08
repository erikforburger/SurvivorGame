// The single simulation clock. Everything in the game advances per tick,
// in every mode. "Task mode" is just this clock running faster.

export const TICKS_PER_SECOND = 10;
export const SECONDS_PER_TICK = 1 / TICKS_PER_SECOND;
export const TICKS_PER_HOUR = TICKS_PER_SECOND * 3600;
export const TICKS_PER_DAY = TICKS_PER_HOUR * 24;

/** Available time-scale settings (game seconds per real second). */
export const SPEEDS = [1, 10, 60, 360, 1440] as const;

export class Clock {
  tick = 0;
  /** Index into SPEEDS. */
  speedIndex = 0;
  paused = false;

  constructor(readonly startHour = 8) {}

  get speed(): number {
    return SPEEDS[this.speedIndex];
  }

  /** Game time in seconds since midnight of day 1. */
  get totalSeconds(): number {
    return this.startHour * 3600 + this.tick * SECONDS_PER_TICK;
  }
  get totalHours(): number {
    return this.totalSeconds / 3600;
  }
  /** Day number, starting at 1. */
  get day(): number {
    return Math.floor(this.totalHours / 24) + 1;
  }
  /** Hour of day as a fraction, 0 to 24. */
  get hourOfDay(): number {
    return this.totalHours % 24;
  }

  /** Daylight level 0 (dark) to 1 (full day). Dawn 5-7, dusk 19-21. */
  get daylight(): number {
    const h = this.hourOfDay;
    if (h >= 7 && h < 19) return 1;
    if (h >= 21 || h < 5) return 0;
    if (h >= 5 && h < 7) return (h - 5) / 2;
    return 1 - (h - 19) / 2;
  }

  formatTime(): string {
    const h = Math.floor(this.hourOfDay);
    const m = Math.floor((this.hourOfDay - h) * 60);
    return `Day ${this.day}, ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
}
