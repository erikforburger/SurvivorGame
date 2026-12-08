// The world grid. One tile = 1 metre. Tiles are stored in a typed array
// so the map can grow large without slowing the simulation down.
import { Rng } from "./rng";

export enum Tile {
  Grass,
  Road,
  Wall,
  Floor,
  Door,
  Tree,
  Sink,
  Fridge,
  Cupboard,
  Bed,
}

const BLOCKING = new Set<Tile>([Tile.Wall, Tile.Tree, Tile.Sink, Tile.Fridge, Tile.Cupboard]);

/** Food stored in a fixture. Perishable food spoils once refrigeration stops. */
export interface FoodStore {
  servings: number;
  kcalPerServing: number;
  perishable: boolean;
}

export class World {
  readonly tiles: Uint8Array;
  /** Food containers, keyed by tile index. */
  readonly food = new Map<number, FoodStore>();
  /** Spawn point inside a house. */
  spawn = { x: 0, y: 0 };

  constructor(readonly width: number, readonly height: number) {
    this.tiles = new Uint8Array(width * height);
  }

  index(x: number, y: number): number {
    return y * this.width + x;
  }
  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }
  get(x: number, y: number): Tile {
    return this.inBounds(x, y) ? (this.tiles[this.index(x, y)] as Tile) : Tile.Wall;
  }
  set(x: number, y: number, t: Tile): void {
    if (this.inBounds(x, y)) this.tiles[this.index(x, y)] = t;
  }
  passable(x: number, y: number): boolean {
    return this.inBounds(x, y) && !BLOCKING.has(this.get(x, y));
  }
}

// ---------------------------------------------------------------------------
// Town generation: a grid of streets with houses on the lots.
// Deliberately simple for now; it only needs to give the systems a place to run.

const BLOCK = 32; // distance between road centrelines
const ROAD_W = 3;

export function generateTown(seed: number, blocksX = 5, blocksY = 5): World {
  const rng = new Rng(seed);
  const w = blocksX * BLOCK + ROAD_W;
  const h = blocksY * BLOCK + ROAD_W;
  const world = new World(w, h);

  // Roads
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x % BLOCK < ROAD_W || y % BLOCK < ROAD_W) world.set(x, y, Tile.Road);
    }
  }

  const houses: { x: number; y: number }[] = [];
  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      const ox = bx * BLOCK + ROAD_W;
      const oy = by * BLOCK + ROAD_W;
      const inner = BLOCK - ROAD_W; // 29
      // Four lots per block, each facing the nearest road.
      for (let ly = 0; ly < 2; ly++) {
        for (let lx = 0; lx < 2; lx++) {
          const lotX = ox + lx * Math.floor(inner / 2);
          const lotY = oy + ly * Math.floor(inner / 2);
          const lotSize = Math.floor(inner / 2);
          if (rng.chance(0.8)) {
            const c = placeHouse(world, rng, lotX, lotY, lotSize, lx === 0 ? -1 : 1, ly === 0 ? -1 : 1);
            houses.push(c);
          } else {
            scatterTrees(world, rng, lotX, lotY, lotSize);
          }
        }
      }
    }
  }

  const start = houses[Math.floor(rng.next() * houses.length)] ?? { x: 5, y: 5 };
  world.spawn = start;
  return world;
}

function placeHouse(world: World, rng: Rng, lotX: number, lotY: number, lot: number, faceX: number, faceY: number) {
  const hw = rng.int(8, 11);
  const hh = rng.int(7, 10);
  // Push the house toward the road it faces, leaving a front yard of 2 tiles.
  const x0 = faceX < 0 ? lotX + 2 : lotX + lot - hw - 2;
  const y0 = faceY < 0 ? lotY + 2 : lotY + lot - hh - 2;
  const x1 = x0 + hw - 1;
  const y1 = y0 + hh - 1;

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || y === y0 || y === y1;
      world.set(x, y, edge ? Tile.Wall : Tile.Floor);
    }
  }
  // Front door on the wall facing the road.
  const doorX = rng.int(x0 + 2, x1 - 2);
  world.set(doorX, faceY < 0 ? y0 : y1, Tile.Door);

  // Kitchen along the back wall, bedroom corner on the other side.
  const backY = faceY < 0 ? y1 - 1 : y0 + 1;
  const kx = faceX < 0 ? x1 - 1 : x0 + 1;
  const dir = faceX < 0 ? -1 : 1;
  world.set(kx, backY, Tile.Sink);
  world.set(kx + dir, backY, Tile.Fridge);
  world.set(kx + dir * 2, backY, Tile.Cupboard);
  world.food.set(world.index(kx + dir, backY), { servings: rng.int(1, 6), kcalPerServing: 400, perishable: true });
  world.food.set(world.index(kx + dir * 2, backY), { servings: rng.int(0, 5), kcalPerServing: 300, perishable: false });
  const bedX = faceX < 0 ? x0 + 1 : x1 - 1;
  world.set(bedX, backY, Tile.Bed);

  return { x: Math.floor((x0 + x1) / 2), y: Math.floor((y0 + y1) / 2) };
}

function scatterTrees(world: World, rng: Rng, lotX: number, lotY: number, lot: number) {
  for (let i = 0; i < 12; i++) {
    world.set(lotX + rng.int(1, lot - 2), lotY + rng.int(1, lot - 2), Tile.Tree);
  }
}
