// ASCII renderer: glyphs drawn on a square tile grid. Each glyph sits
// exactly where a sprite will later, so swapping renderers is cheap.
import type { Renderer } from "./renderer";
import type { Simulation } from "../sim/simulation";
import { Tile } from "../sim/world";

type RGB = [number, number, number];
interface Glyph {
  ch: string;
  fg: RGB;
  bg: RGB;
}

const GLYPHS: Record<Tile, Glyph> = {
  [Tile.Grass]: { ch: ",", fg: [70, 110, 60], bg: [18, 28, 18] },
  [Tile.Road]: { ch: ".", fg: [80, 80, 80], bg: [30, 30, 32] },
  [Tile.Wall]: { ch: "#", fg: [170, 160, 140], bg: [60, 55, 48] },
  [Tile.Floor]: { ch: ".", fg: [120, 100, 80], bg: [40, 33, 27] },
  [Tile.Door]: { ch: "+", fg: [200, 150, 80], bg: [60, 40, 20] },
  [Tile.Tree]: { ch: "♣", fg: [60, 150, 60], bg: [18, 28, 18] },
  [Tile.Sink]: { ch: "~", fg: [110, 170, 230], bg: [40, 33, 27] },
  [Tile.Fridge]: { ch: "■", fg: [220, 220, 225], bg: [40, 33, 27] },
  [Tile.Cupboard]: { ch: "▤", fg: [190, 140, 90], bg: [40, 33, 27] },
  [Tile.Bed]: { ch: "Θ", fg: [160, 130, 200], bg: [40, 33, 27] },
};

const PLAYER: Glyph = { ch: "@", fg: [255, 240, 120], bg: [0, 0, 0] };

export class AsciiRenderer implements Renderer {
  private ctx: CanvasRenderingContext2D;
  private cols = 0;
  private rows = 0;
  private scale = 1;

  constructor(private canvas: HTMLCanvasElement, private tileSize = 18) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D not supported");
    this.ctx = ctx;
  }

  resize(widthPx: number, heightPx: number): void {
    this.scale = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(widthPx * this.scale);
    this.canvas.height = Math.floor(heightPx * this.scale);
    this.cols = Math.ceil(widthPx / this.tileSize);
    this.rows = Math.ceil(heightPx / this.tileSize);
  }

  render(sim: Simulation): void {
    const { ctx, tileSize: ts } = this;
    const { world, player, clock } = sim;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, this.cols * ts, this.rows * ts);
    ctx.font = `${Math.floor(ts * 0.9)}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Camera centred on the player.
    const camX = player.x - Math.floor(this.cols / 2);
    const camY = player.y - Math.floor(this.rows / 2);
    const ambient = 0.18 + 0.82 * clock.daylight;

    for (let sy = 0; sy < this.rows; sy++) {
      for (let sx = 0; sx < this.cols; sx++) {
        const wx = camX + sx;
        const wy = camY + sy;
        if (!world.inBounds(wx, wy)) continue;
        const g = GLYPHS[world.get(wx, wy)];
        // Night: the world dims except close around the player (eyes adjusting / a little moonlight).
        const d = Math.hypot(wx - player.x, wy - player.y);
        const near = Math.max(0, 1 - d / 6);
        const light = Math.min(1, ambient + near * 0.5);
        this.cell(sx, sy, g, light);
      }
    }
    const glyph = player.alive ? PLAYER : { ...PLAYER, ch: "%", fg: [180, 40, 40] as RGB };
    this.cell(player.x - camX, player.y - camY, glyph, 1, true);
  }

  private cell(sx: number, sy: number, g: Glyph, light: number, noBg = false): void {
    const { ctx, tileSize: ts } = this;
    if (!noBg) {
      ctx.fillStyle = rgb(g.bg, light);
      ctx.fillRect(sx * ts, sy * ts, ts, ts);
    }
    ctx.fillStyle = rgb(g.fg, light);
    ctx.fillText(g.ch, sx * ts + ts / 2, sy * ts + ts / 2 + 1);
  }
}

function rgb(c: RGB, k: number): string {
  return `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
}
