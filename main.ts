// PINNED BY MANAGEMENT — an oversleep excuse, presented as evidence.
// Authored entrypoint: a dependency-free rasterizer (node:zlib only) that
// draws three deterministic PNG exhibits of one very specific morning:
// nine alarms, one phone, and an 11-pound cat who answered every alarm
// with her butt and promoted herself to manager.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

export const EXCUSE =
  "My 11-pound cat sat on my phone, butt-snoozed all 9 alarms, and promoted herself to manager. I wasn't oversleeping — I was pinned by management.";
export const TITLE = EXCUSE;

type RGB = [number, number, number];
const W = 1200;
const H = 800;
const INK: RGB = [24, 22, 48];
const PAPER: RGB = [255, 243, 214];
const CORAL: RGB = [255, 92, 84];
const TEAL: RGB = [28, 178, 166];
const GOLD: RGB = [255, 184, 64];
const PLUM: RGB = [74, 52, 120];
const CREAM: RGB = [255, 250, 235];
const CAT: RGB = [38, 34, 64];
const PINK: RGB = [255, 150, 165];

// ---- tiny 5x7 bitmap font (uppercase; lowercase is folded up) ----
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "#.#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
};

class Canvas {
  px = new Uint8Array(W * H * 3);
  set(x: number, y: number, c: RGB): void {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2];
  }
  fill(c: RGB): void {
    for (let i = 0; i < W * H; i++) {
      this.px[i * 3] = c[0]; this.px[i * 3 + 1] = c[1]; this.px[i * 3 + 2] = c[2];
    }
  }
  gradient(top: RGB, bottom: RGB): void {
    for (let y = 0; y < H; y++) {
      const t = y / (H - 1);
      const c: RGB = [
        Math.round(top[0] + (bottom[0] - top[0]) * t),
        Math.round(top[1] + (bottom[1] - top[1]) * t),
        Math.round(top[2] + (bottom[2] - top[2]) * t),
      ];
      for (let x = 0; x < W; x++) this.set(x, y, c);
    }
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let j = Math.round(y); j < y + h; j++)
      for (let i = Math.round(x); i < x + w; i++) this.set(i, j, c);
  }
  rrect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
    for (let j = Math.round(y); j < y + h; j++)
      for (let i = Math.round(x); i < x + w; i++) {
        const dx = Math.max(x + r - i, i - (x + w - r - 1), 0);
        const dy = Math.max(y + r - j, j - (y + h - r - 1), 0);
        if (dx * dx + dy * dy <= r * r) this.set(i, j, c);
      }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }
  ring(cx: number, cy: number, r: number, thick: number, c: RGB): void {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r && d >= r - thick) this.set(x, y, c);
      }
  }
  line(x1: number, y1: number, x2: number, y2: number, thick: number, c: RGB): void {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(len * 2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      this.ellipse(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, thick / 2, thick / 2, c);
    }
  }
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
    const minX = Math.floor(Math.min(ax, bx, cx)), maxX = Math.ceil(Math.max(ax, bx, cx));
    const minY = Math.floor(Math.min(ay, by, cy)), maxY = Math.ceil(Math.max(ay, by, cy));
    const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area;
        const b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area;
        const g = 1 - a - b;
        if (a >= 0 && b >= 0 && g >= 0) this.set(x, y, c);
      }
  }
  text(str: string, x: number, y: number, scale: number, c: RGB, align: "l" | "c" = "l"): number {
    const s = str.toUpperCase().replace(/—/g, "-");
    const width = s.length * 6 * scale - scale;
    let cx = align === "c" ? x - width / 2 : x;
    for (const ch of s) {
      const g = GLYPHS[ch] ?? GLYPHS["?"];
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 5; col++)
          if (g[row][col] === "#")
            this.rect(cx + col * scale, y + row * scale, scale, scale, c);
      cx += 6 * scale;
    }
    return width;
  }
  wrap(str: string, x: number, y: number, scale: number, maxW: number, c: RGB, lh = 1.45): number {
    const words = str.split(" ");
    let line = "";
    let cy = y;
    const fits = (t: string) => t.length * 6 * scale - scale <= maxW;
    for (const word of words) {
      const next = line ? line + " " + word : word;
      if (!fits(next) && line) {
        this.text(line, x, cy, scale, c);
        cy += 7 * scale * lh;
        line = word;
      } else line = next;
    }
    if (line) { this.text(line, x, cy, scale, c); cy += 7 * scale * lh; }
    return cy;
  }
}

// ---- PNG encoder (zlib + CRC32, no dependencies) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function toPng(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(cv.px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- shared scene pieces ----
function stars(cv: Canvas, n: number, seed: number): void {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = rnd() * 430, r = 2 + rnd() * 3;
    cv.ellipse(x, y, r, r, GOLD);
  }
}
function cat(cv: Canvas, cx: number, cy: number, s: number): void {
  // tail, body, head, ears — one smug manager, sitting on the evidence
  cv.line(cx + 120 * s, cy + 40 * s, cx + 210 * s, cy - 60 * s, 34 * s, CAT);
  cv.line(cx + 210 * s, cy - 60 * s, cx + 185 * s, cy - 150 * s, 30 * s, CAT);
  cv.ellipse(cx, cy, 150 * s, 105 * s, CAT); // body / butt
  cv.ellipse(cx - 95 * s, cy - 95 * s, 82 * s, 76 * s, CAT); // head
  cv.tri(cx - 160 * s, cy - 140 * s, cx - 145 * s, cy - 215 * s, cx - 95 * s, cy - 155 * s, CAT);
  cv.tri(cx - 70 * s, cy - 160 * s, cx - 35 * s, cy - 225 * s, cx - 18 * s, cy - 140 * s, CAT);
  cv.tri(cx - 148 * s, cy - 152 * s, cx - 140 * s, cy - 192 * s, cx - 112 * s, cy - 158 * s, PINK);
  cv.tri(cx - 58 * s, cy - 164 * s, cx - 38 * s, cy - 200 * s, cx - 30 * s, cy - 150 * s, PINK);
  // closed, satisfied eyes + tiny nose
  cv.line(cx - 140 * s, cy - 100 * s, cx - 105 * s, cy - 92 * s, 9 * s, GOLD);
  cv.line(cx - 75 * s, cy - 92 * s, cx - 40 * s, cy - 100 * s, 9 * s, GOLD);
  cv.tri(cx - 98 * s, cy - 72 * s, cx - 82 * s, cy - 72 * s, cx - 90 * s, cy - 58 * s, PINK);
  // paws draped over the phone, owning it
  cv.ellipse(cx - 60 * s, cy + 88 * s, 46 * s, 26 * s, CAT);
  cv.ellipse(cx + 55 * s, cy + 90 * s, 46 * s, 26 * s, CAT);
  // manager name tag
  cv.rrect(cx - 52 * s, cy - 28 * s, 104 * s, 40 * s, 8 * s, GOLD);
  cv.text("BOSS", cx, cy - 18 * s, Math.max(2, Math.round(3 * s)), INK, "c");
}
function alarmClock(cv: Canvas, cx: number, cy: number, r: number): void {
  cv.ellipse(cx - r * 0.72, cy - r * 0.86, r * 0.34, r * 0.24, GOLD); // bells
  cv.ellipse(cx + r * 0.72, cy - r * 0.86, r * 0.34, r * 0.24, GOLD);
  cv.line(cx - r * 0.55, cy + r * 0.82, cx - r * 0.78, cy + r * 1.18, 16, INK); // legs
  cv.line(cx + r * 0.55, cy + r * 0.82, cx + r * 0.78, cy + r * 1.18, 16, INK);
  cv.ellipse(cx, cy, r, r, CORAL);
  cv.ellipse(cx, cy, r * 0.84, r * 0.84, CREAM);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cv.ellipse(cx + Math.sin(a) * r * 0.7, cy - Math.cos(a) * r * 0.7, 7, 7, INK);
  }
  // hands at 9:47 — the negotiated wake-up time
  const hourA = ((9 + 47 / 60) / 12) * Math.PI * 2;
  const minA = (47 / 60) * Math.PI * 2;
  cv.line(cx, cy, cx + Math.sin(hourA) * r * 0.44, cy - Math.cos(hourA) * r * 0.44, 17, INK);
  cv.line(cx, cy, cx + Math.sin(minA) * r * 0.66, cy - Math.cos(minA) * r * 0.66, 12, CORAL);
  cv.ellipse(cx, cy, 15, 15, INK);
}
function zzz(cv: Canvas, x: number, y: number): void {
  cv.text("Z", x, y, 6, TEAL);
  cv.text("Z", x + 52, y - 52, 9, TEAL);
  cv.text("Z", x + 128, y - 128, 13, GOLD);
}

// ---- exhibit 1: the hero scene ----
function scene1(): Canvas {
  const cv = new Canvas();
  cv.gradient([26, 24, 66], [86, 52, 120]);
  stars(cv, 70, 42);
  cv.ellipse(1118, 72, 44, 44, GOLD); // moon, clear of the title
  cv.ellipse(1096, 58, 38, 38, [32, 28, 78]);
  cv.rect(0, 640, W, 160, [18, 16, 44]); // floor / bed base
  cv.rrect(60, 612, 1080, 84, 30, PLUM); // mattress
  cv.rrect(84, 578, 280, 66, 26, CREAM); // pillow
  alarmClock(cv, 205, 452, 118);
  cv.rrect(118, 598, 174, 58, 14, INK); // wake-time tag, gold on ink
  cv.text("9:47", 205, 610, 6, GOLD, "c");
  // phone under the cat: only its lower screen strip escapes her
  cv.rrect(545, 588, 400, 152, 26, INK);
  cv.rrect(557, 600, 376, 128, 18, TEAL);
  cv.text("6:30 SNOOZED", 745, 682, 5, INK, "c");
  cat(cv, 750, 512, 0.98);
  zzz(cv, 945, 372);
  cv.text("PINNED BY", 600, 34, 13, CREAM, "c");
  cv.text("MANAGEMENT.", 600, 140, 13, GOLD, "c");
  cv.text("9 ALARMS. 1 CAT. 11 POUNDS.", 600, 252, 4, TEAL, "c");
  return cv;
}

// ---- exhibit 2: the nine-alarm audit ----
function scene2(): Canvas {
  const cv = new Canvas();
  cv.fill(PAPER);
  cv.rect(0, 0, W, 150, INK);
  cv.text("THE 9-ALARM AUDIT", 600, 26, 10, CREAM, "c");
  cv.text("EVERY ALARM ANSWERED. BY BUTT.", 600, 108, 4, GOLD, "c");
  const times = ["6:30", "6:35", "6:40", "6:50", "7:00", "7:10", "7:25", "7:45", "8:15"];
  times.forEach((t, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 70 + col * 370, y = 190 + row * 168;
    cv.rrect(x, y, 330, 140, 20, CREAM);
    cv.ring(x + 62, y + 70, 42, 10, CORAL);
    cv.line(x + 62, y + 70, x + 62, y + 40, 8, INK);
    cv.line(x + 62, y + 70, x + 86, y + 82, 8, INK);
    cv.text(t, x + 128, y + 30, 8, INK);
    cv.text("BUTT-SNOOZED", x + 128, y + 92, 3, CORAL);
    cv.ellipse(x + 20, y + 20, 19, 19, TEAL); // audit number badge
    cv.text(String(i + 1), x + 20, y + 10, 3, CREAM, "c");
  });
  cv.rrect(70, 706, 1060, 64, 16, TEAL);
  cv.text("RESULT: PROMOTION TO MANAGER, EFFECTIVE IMMEDIATELY", 600, 728, 3, INK, "c");
  return cv;
}

// ---- exhibit 3: the excuse, full size ----
function scene3(): Canvas {
  const cv = new Canvas();
  cv.gradient([255, 243, 214], [255, 214, 165]);
  cv.rrect(48, 48, 1104, 704, 28, CREAM);
  cv.rrect(48, 48, 1104, 14, 7, CORAL);
  cv.text("OFFICIAL EXCUSE - FILED 9:47 AM", 600, 92, 5, CORAL, "c");
  cv.wrap(
    "MY 11-POUND CAT SAT ON MY PHONE, BUTT-SNOOZED ALL 9 ALARMS, AND PROMOTED HERSELF TO MANAGER.",
    120, 162, 7, 960, INK, 1.35,
  );
  cv.rect(120, 502, 960, 8, GOLD);
  cv.text("I WASN'T OVERSLEEPING -", 600, 534, 6, PLUM, "c");
  cv.text("I WAS PINNED BY MANAGEMENT.", 600, 604, 6, CORAL, "c");
  // paw-print signature
  cv.ellipse(1010, 690, 30, 24, CAT);
  for (const [dx, dy] of [[-38, -26], [-13, -36], [13, -36], [38, -26]] as const)
    cv.ellipse(1010 + dx, 690 + dy, 11, 14, CAT);
  cv.text("SIGNED: THE CAT", 120, 688, 4, INK);
  return cv;
}

const SCENES: Array<[string, () => Canvas]> = [
  ["01-pinned-by-management.png", scene1],
  ["02-nine-alarm-audit.png", scene2],
  ["03-official-excuse.png", scene3],
];

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(process.cwd(), "screenshots");
  mkdirSync(outDir, { recursive: true });
  for (const [name, draw] of SCENES) {
    writeFileSync(join(outDir, name), toPng(draw()));
    console.log(`wrote ${name}`);
  }
  console.log(EXCUSE);
}

main();
