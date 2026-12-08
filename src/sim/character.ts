// A character's physical needs, tracked in real-world units so the
// numbers can be checked against reality and tuned honestly.

export type Activity = "idle" | "walking" | "running" | "sleeping";

// Daily turnover (approximate adult values).
const KCAL_PER_DAY: Record<Activity, number> = { idle: 2000, walking: 2600, running: 4500, sleeping: 1500 };
const WATER_L_PER_DAY: Record<Activity, number> = { idle: 2.5, walking: 3.0, running: 6.0, sleeping: 1.8 };

export interface Stage {
  label: string;
  level: 0 | 1 | 2 | 3; // 0 fine ... 3 critical
}

export class Character {
  x = 0;
  y = 0;
  activity: Activity = "idle";
  alive = true;
  causeOfDeath = "";

  /** Calories short of balance (kcal). Death from starvation at roughly 6-8 weeks. */
  kcalDeficit = 0;
  /** Water short of balance (litres). About 3 days without water is fatal. */
  waterDeficit = 0;
  /** Hours since adequate sleep (8 h sleep clears 16 h awake). */
  sleepDebt = 0;

  /** Ticks until the next step is allowed. */
  moveCooldown = 0;

  constructor(readonly name: string) {}

  /** Advance needs by dtHours of game time. */
  updateNeeds(dtHours: number, nearBed: boolean): void {
    if (!this.alive) return;
    const a = this.activity;
    this.kcalDeficit += (KCAL_PER_DAY[a] / 24) * dtHours;
    this.waterDeficit += (WATER_L_PER_DAY[a] / 24) * dtHours;
    if (a === "sleeping") {
      this.sleepDebt = Math.max(0, this.sleepDebt - dtHours * (nearBed ? 2 : 1.4));
    } else {
      this.sleepDebt += dtHours;
    }

    if (this.waterDeficit >= 7) this.die("dehydration");
    else if (this.kcalDeficit >= 80000) this.die("starvation");
  }

  eat(kcal: number): void {
    this.kcalDeficit = Math.max(-1500, this.kcalDeficit - kcal);
  }
  drink(litres: number): void {
    this.waterDeficit = Math.max(-0.5, this.waterDeficit - litres);
  }

  die(cause: string): void {
    this.alive = false;
    this.causeOfDeath = cause;
    this.activity = "idle";
  }

  get hunger(): Stage {
    const d = this.kcalDeficit;
    if (d < 600) return { label: "Fed", level: 0 };
    if (d < 1800) return { label: "Hungry", level: 1 };
    if (d < 6000) return { label: "Very hungry", level: 2 };
    return { label: "Starving", level: 3 };
  }
  get thirst(): Stage {
    const d = this.waterDeficit;
    if (d < 0.6) return { label: "Hydrated", level: 0 };
    if (d < 1.5) return { label: "Thirsty", level: 1 };
    if (d < 3.5) return { label: "Very thirsty", level: 2 };
    return { label: "Dehydrated", level: 3 };
  }
  get fatigue(): Stage {
    const d = this.sleepDebt;
    if (d < 14) return { label: "Rested", level: 0 };
    if (d < 18) return { label: "Tired", level: 1 };
    if (d < 30) return { label: "Exhausted", level: 2 };
    return { label: "Collapsing", level: 3 };
  }
}
