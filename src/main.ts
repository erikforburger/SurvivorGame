// Entry point: game loop, keyboard input, and wiring sim -> renderer.
import { TICKS_PER_SECOND } from "./sim/clock";
import { Simulation } from "./sim/simulation";
import { AsciiRenderer } from "./render/ascii";
import type { Renderer } from "./render/renderer";
import { renderHud } from "./hud";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
const sim = new Simulation(seed);

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const view = document.getElementById("view") as HTMLElement;
const hud = document.getElementById("hud") as HTMLElement;
const banner = document.getElementById("banner") as HTMLElement;
const renderer: Renderer = new AsciiRenderer(canvas);

function resize() {
  renderer.resize(view.clientWidth, view.clientHeight);
}
window.addEventListener("resize", resize);
resize();

// ---- Input -----------------------------------------------------------------
const held = new Set<string>();
const DIRS: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

function updateMove() {
  let dx = 0;
  let dy = 0;
  for (const k of held) {
    const d = DIRS[k];
    if (d) { dx += d[0]; dy += d[1]; }
  }
  dx = Math.sign(dx);
  dy = Math.sign(dy);
  const run = held.has("ShiftLeft") || held.has("ShiftRight");
  if ((dx || dy) && sim.clock.speedIndex > 0) sim.setSpeed(0);
  sim.setMove(dx, dy, run);
}

window.addEventListener("keydown", (e) => {
  if (DIRS[e.code] || e.code.startsWith("Shift")) {
    held.add(e.code);
    updateMove();
    e.preventDefault();
    return;
  }
  if (e.repeat) return;
  if (e.code === "Space") sim.togglePause();
  else if (e.code === "KeyE") sim.interact();
  else if (e.code === "KeyZ") sim.toggleSleep();
  else if (/^Digit[1-5]$/.test(e.code)) sim.setSpeed(Number(e.code.slice(5)) - 1);
  else return;
  e.preventDefault();
});
window.addEventListener("keyup", (e) => {
  held.delete(e.code);
  updateMove();
});
window.addEventListener("blur", () => { held.clear(); updateMove(); });

// ---- Loop (fixed timestep) -------------------------------------------------
const MAX_TICKS_PER_FRAME = 4000;
let last = performance.now();
let acc = 0;
let hudTimer = 0;
let bannerTimer = 0;

function frame(now: number) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!sim.clock.paused) {
    acc += dt * sim.clock.speed * TICKS_PER_SECOND;
    let n = 0;
    while (acc >= 1 && n < MAX_TICKS_PER_FRAME) {
      sim.step();
      acc -= 1;
      n++;
      if (sim.clock.speedIndex === 0 && acc > 2) acc = 1; // an interrupt fired: don't overshoot
    }
    if (n === MAX_TICKS_PER_FRAME) acc = 0;
  }

  if (sim.banner) {
    banner.textContent = sim.banner;
    banner.style.display = "block";
    bannerTimer = 5;
    sim.banner = "";
  }
  if (bannerTimer > 0 && (bannerTimer -= dt) <= 0) banner.style.display = "none";

  renderer.render(sim);
  if ((hudTimer -= dt) <= 0) {
    renderHud(hud, sim);
    hudTimer = 0.2;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

console.info(`SurvivorGame seed ${seed}. Add ?seed=${seed} to the URL to replay this world.`);
