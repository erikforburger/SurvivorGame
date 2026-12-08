// Every renderer implements this interface. The simulation never knows
// which one is drawing it, so the ASCII renderer can later be swapped
// for a sprite renderer without touching game logic.
import type { Simulation } from "../sim/simulation";

export interface Renderer {
  resize(widthPx: number, heightPx: number): void;
  render(sim: Simulation): void;
}
