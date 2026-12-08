// Side panel: time, infrastructure, needs, controls and message log.
import { SPEEDS } from "./sim/clock";
import type { Stage } from "./sim/character";
import type { Simulation } from "./sim/simulation";

const LEVEL_COLORS = ["#6fbf73", "#d8c25a", "#e0893a", "#d9483b"];
const SPEED_LABELS: Record<number, string> = { 1: "1x (real time)", 10: "10x", 60: "60x (1 min/s)", 360: "360x (6 min/s)", 1440: "1440x (24 min/s)" };

export function renderHud(el: HTMLElement, sim: Simulation): void {
  const { clock, player: p, infra } = sim;
  const hours = clock.totalHours;
  const water = infra.waterPressure(hours);
  const speed = clock.paused ? "Paused" : SPEED_LABELS[SPEEDS[clock.speedIndex]];
  const activity = p.alive ? p.activity : "dead";

  el.innerHTML = `
    <div style="font-size:15px">${clock.formatTime()}</div>
    <div class="muted">${speed} &middot; ${activity}</div>

    <h2>Town</h2>
    <div class="row"><span>Grid power</span><span>${infra.powerOn(hours) ? "On" : '<span style="color:#d9483b">Out</span>'}</span></div>
    <div class="row"><span>Water pressure</span><span>${Math.round(water * 100)}%</span></div>

    <h2>${p.name}</h2>
    ${need("Hunger", p.hunger, Math.min(1, p.kcalDeficit / 6000))}
    ${need("Thirst", p.thirst, Math.min(1, p.waterDeficit / 7))}
    ${need("Fatigue", p.fatigue, Math.min(1, p.sleepDebt / 30))}

    <h2>Controls</h2>
    <div class="muted">
      WASD / arrows: move (Shift: run)<br>
      E: use sink, fridge, cupboard<br>
      Z: sleep / wake<br>
      Space: pause &middot; 1-5: speed<br>
      Moving drops back to real time.
    </div>

    <h2>Log</h2>
    <div id="log">${sim.log.slice(0, 12).map((l) => `<div><span class="muted">${l.time.split(", ")[1]}</span> ${l.text}</div>`).join("")}</div>
  `;
}

function need(name: string, s: Stage, frac: number): string {
  const color = LEVEL_COLORS[s.level];
  return `<div class="row"><span>${name}</span><span style="color:${color}">${s.label}</span></div>
    <div class="bar"><div style="width:${Math.max(2, frac * 100)}%;background:${color}"></div></div>`;
}
