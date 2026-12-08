// The simulation: owns the clock, world and characters, and advances
// them one tick at a time. It knows nothing about how it is drawn.
import { Clock, SECONDS_PER_TICK, SPEEDS, TICKS_PER_SECOND } from "./clock";
import { Character } from "./character";
import { Infrastructure } from "./infrastructure";
import { Tile, World, generateTown } from "./world";

const WALK_SPEED = 1.4; // m/s
const RUN_SPEED = 3.5; // m/s
const SLEEP_SPEED_INDEX = SPEEDS.length - 1;

export interface LogEntry {
  time: string;
  text: string;
}

export class Simulation {
  readonly clock = new Clock(8);
  readonly world: World;
  readonly infra: Infrastructure;
  readonly player: Character;
  readonly log: LogEntry[] = [];
  /** Short message shown on screen, e.g. why the game dropped back to 1x. */
  banner = "";

  private moveDir = { dx: 0, dy: 0, run: false };
  private powerWasOn = true;
  private waterWasOn = true;

  constructor(readonly seed: number) {
    this.world = generateTown(seed);
    this.infra = new Infrastructure(seed);
    this.player = new Character("You");
    this.player.x = this.world.spawn.x;
    this.player.y = this.world.spawn.y;
    this.say("You wake up at home. The news has been bad for days.");
  }

  // ---- Input commands ------------------------------------------------------

  setMove(dx: number, dy: number, run: boolean): void {
    this.moveDir = { dx, dy, run };
    if ((dx || dy) && this.player.activity === "sleeping") this.wake("You get up.");
  }

  setSpeed(index: number): void {
    if (this.player.activity === "sleeping") return;
    this.clock.speedIndex = Math.max(0, Math.min(SPEEDS.length - 1, index));
  }

  togglePause(): void {
    this.clock.paused = !this.clock.paused;
  }

  toggleSleep(): void {
    const p = this.player;
    if (!p.alive) return;
    if (p.activity === "sleeping") return this.wake("You get up.");
    if (p.sleepDebt < 4) return this.say("You aren't tired enough to sleep.");
    p.activity = "sleeping";
    this.clock.speedIndex = SLEEP_SPEED_INDEX;
    this.say(this.nearBed() ? "You lie down in bed." : "You curl up on the floor. It won't be restful.");
  }

  /** Use whatever fixture is next to the player. */
  interact(): void {
    const p = this.player;
    if (!p.alive || p.activity === "sleeping") return;
    for (const [x, y] of this.neighbors(p.x, p.y)) {
      const t = this.world.get(x, y);
      if (t === Tile.Sink) return this.useSink();
      if (t === Tile.Fridge || t === Tile.Cupboard) return this.useFood(x, y, t);
    }
    this.say("There's nothing here to use.");
  }

  // ---- Simulation step -----------------------------------------------------

  step(): void {
    const c = this.clock;
    if (c.paused) return;
    c.tick++;
    const hours = c.totalHours;
    const p = this.player;

    this.checkInfrastructure(hours);
    if (!p.alive) return;

    // Movement (real-time). Activity is set from what the player is doing.
    if (p.activity !== "sleeping") {
      const { dx, dy, run } = this.moveDir;
      if (p.moveCooldown > 0) p.moveCooldown--;
      if ((dx || dy) && p.moveCooldown === 0) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (this.world.passable(nx, ny)) {
          p.x = nx;
          p.y = ny;
          const dist = dx && dy ? Math.SQRT2 : 1;
          const speed = run && p.fatigue.level < 2 ? RUN_SPEED : WALK_SPEED;
          p.moveCooldown = Math.max(1, Math.round((dist / speed) * TICKS_PER_SECOND));
        }
        p.activity = run ? "running" : "walking";
      } else if (!(dx || dy)) {
        p.activity = "idle";
      }
    }

    p.updateNeeds(SECONDS_PER_TICK / 3600, this.nearBed());

    if (!p.alive) {
      this.clock.speedIndex = 0;
      this.interrupt(`You died of ${p.causeOfDeath}.`);
      return;
    }

    // Interrupts: anything urgent drops the game back to real time.
    if (p.activity === "sleeping") {
      if (p.sleepDebt <= 0) this.wake("You wake up rested.");
      else if (p.thirst.level >= 2) this.wake("You wake up parched.");
      else if (p.hunger.level >= 2) this.wake("Hunger wakes you.");
    } else if (p.fatigue.level >= 3) {
      p.activity = "sleeping";
      this.clock.speedIndex = SLEEP_SPEED_INDEX;
      this.say("You collapse from exhaustion.");
    }
  }

  // ---- Helpers -------------------------------------------------------------

  private checkInfrastructure(hours: number): void {
    const power = this.infra.powerOn(hours);
    if (this.powerWasOn && !power) {
      this.powerWasOn = false;
      this.interrupt("The power goes out. It doesn't come back.");
    }
    const water = this.infra.waterPressure(hours) > 0.15;
    if (this.waterWasOn && !water) {
      this.waterWasOn = false;
      this.interrupt("The pipes shudder. Water pressure is failing.");
    }
  }

  private useSink(): void {
    const pressure = this.infra.waterPressure(this.clock.totalHours);
    if (pressure > 0.15) {
      this.player.drink(0.5);
      this.say(pressure < 0.6 ? "The tap sputters, but you get a drink." : "You drink from the tap.");
    } else {
      this.say("You turn the tap. Nothing comes out.");
    }
  }

  private useFood(x: number, y: number, t: Tile): void {
    const store = this.world.food.get(this.world.index(x, y));
    const name = t === Tile.Fridge ? "fridge" : "cupboard";
    if (!store || store.servings <= 0) return this.say(`The ${name} is empty.`);
    if (store.perishable && !this.infra.fridgeSafe(this.clock.totalHours)) {
      return this.say("The fridge is warm and the food smells off. Not worth the risk.");
    }
    store.servings--;
    this.player.eat(store.kcalPerServing);
    const what = store.perishable ? "leftovers from the fridge" : "a can from the cupboard";
    this.say(`You eat ${what}. (${store.servings} left)`);
  }

  nearBed(): boolean {
    return this.neighbors(this.player.x, this.player.y).some(([x, y]) => this.world.get(x, y) === Tile.Bed);
  }

  private neighbors(x: number, y: number): [number, number][] {
    const out: [number, number][] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([x + dx, y + dy]);
    return out;
  }

  private wake(text: string): void {
    this.player.activity = "idle";
    this.clock.speedIndex = 0;
    this.say(text);
  }

  /** Drop to real time and flag the reason on screen. */
  private interrupt(text: string): void {
    if (this.player.activity === "sleeping") this.player.activity = "idle";
    this.clock.speedIndex = 0;
    this.banner = text;
    this.say(text);
  }

  say(text: string): void {
    this.log.unshift({ time: this.clock.formatTime(), text });
    if (this.log.length > 30) this.log.pop();
  }
}
