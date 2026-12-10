declare module "@/lib/pixel-core.js" {
  export class Buf {
    w: number;
    h: number;
    ox: number;
    oy: number;
    px: Uint32Array;
    constructor(w: number, h: number);
    clear(c?: number | number[]): void;
    pset(x: number, y: number, c: number | number[]): void;
    get(x: number, y: number): number;
    rect(x0: number, y0: number, x1: number, y1: number, c: number | number[]): void;
    blob(cx: number, cy: number, r: number, color: number | number[], dens?: number, edge?: number, sy?: number): void;
    ring(cx: number, cy: number, r: number, width: number, color: number | number[], dens?: number, sy?: number): void;
    line(x0: number, y0: number, x1: number, y1: number, color: number | number[], width?: number): void;
    sprite(s: Buf, x: number, y: number, flip?: boolean): void;
    field(fn: (x: number, y: number) => number | null | undefined, pal: number[], width?: number): void;
    dither(k: number, color: number | number[]): void;
    scaled(n: number): Buf;
    rgba(): Uint8Array;
  }

  export class Flame {
    constructor(opt?: Record<string, unknown>);
    draw(buf: Buf, x: number, ground: number, t: number): void;
  }

  export class Smoke {
    constructor(opt?: Record<string, unknown>);
    draw(buf: Buf, x: number, ground: number, t: number): void;
  }

  export class Gem {
    constructor(opt?: Record<string, unknown>);
    frames(n: number): Buf[];
    render(phi: number): Buf;
  }

  export function col(c: number | number[]): number;
  export function rgb(r: number, g: number, b: number): number;
  export function mix(a: number[], b: number[], u: number): number[];
  export function hueRamp(n: number, opt?: Record<string, unknown>): number[];
  export function band(v: number, n: number, x: number, y: number, strip?: number): number;
  export function bt(x: number, y: number): number;
  export function clamp(v: number, a?: number, b?: number): number;
  export function hash(a: number, b: number, s?: number): number;
  export function fbm(x: number, y: number, oct?: number, s?: number): number;
  export function loopNoise(x: number, y: number, t: number, T: number, sp: number, oct?: number, s?: number): number;
  export function sky(buf: Buf, opt: Record<string, unknown>): void;
  export function clouds(buf: Buf, opt: Record<string, unknown>): void;
  export function volley(t0: number, n: number, opt?: Record<string, unknown>): unknown[];
  export function beams(buf: Buf, list: unknown[], t: number, cols?: number[][]): number;
  export function novaSmoke(buf: Buf, x: number, te: number, t: number, opt?: Record<string, unknown>): void;
  export function blit(buf: Buf, ctx: CanvasRenderingContext2D, x?: number, y?: number): void;
  export function unpack(c: number): [number, number, number];
}
