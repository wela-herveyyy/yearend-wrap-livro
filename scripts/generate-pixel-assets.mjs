import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const P = require("../src/lib/pixel-core.js");

const OUT_DIR = path.resolve(process.cwd(), "public", "pixel");

function rgbRampFromHue(hue, sat = 0.72, light = [0.08, 0.88], n = 12) {
  return P.hueRamp(n, { hue, sat, light, shift: 45, satDrop: 0.25 }).map(
    (c) => P.unpack(c)
  );
}

// 1. Generate 4 spinning archetype gems (16 frames each, 48x48 per frame)
const gemConfigs = [
  {
    file: "gem-ruby.png",
    label: "RUBY SLAYER",
    sigma: [0.32, 5.5, 4.2],
    cols: [
      [14, 2, 10],
      [38, 4, 18],
      [72, 8, 28],
      [112, 12, 36],
      [158, 18, 46],
      [204, 30, 62],
      [238, 56, 86],
      [255, 102, 126],
      [255, 158, 174],
      [255, 212, 220],
      [255, 248, 250],
    ],
  },
  {
    file: "gem-emerald.png",
    label: "EMERALD SHIP",
    sigma: [4.8, 0.35, 3.6],
    cols: [
      [4, 18, 16],
      [8, 42, 34],
      [12, 74, 54],
      [16, 114, 78],
      [22, 158, 104],
      [34, 202, 132],
      [68, 232, 164],
      [122, 248, 196],
      [178, 255, 224],
      [224, 255, 244],
      [246, 255, 252],
    ],
  },
  {
    file: "gem-sapphire.png",
    label: "SAPPHIRE OWL",
    sigma: [5.0, 2.2, 0.3],
    cols: [
      [6, 10, 28],
      [12, 24, 62],
      [18, 44, 104],
      [26, 74, 150],
      [36, 112, 198],
      [56, 156, 236],
      [92, 194, 252],
      [142, 222, 255],
      [190, 240, 255],
      [228, 250, 255],
      [248, 254, 255],
    ],
  },
  {
    file: "gem-gold.png",
    label: "GOLD LEGEND",
    sigma: [0.3, 1.4, 5.5],
    cols: [
      [22, 10, 4],
      [54, 26, 6],
      [96, 48, 10],
      [146, 80, 14],
      [194, 118, 20],
      [234, 160, 34],
      [252, 198, 62],
      [255, 224, 112],
      [255, 240, 170],
      [255, 250, 218],
      [255, 254, 246],
    ],
  },
];

const previewItems = [];

for (const cfg of gemConfigs) {
  const gem = new P.Gem({
    size: 48,
    ior: 1.78,
    sigma: cfg.sigma,
    cols: cfg.cols,
    exposure: 1.32,
    ss: 3,
  });
  const frames = gem.frames(16);
  const packed = P.pack(frames, { cols: 16 });
  P.save(packed, path.join(OUT_DIR, cfg.file));
  previewItems.push({ buf: frames[0], label: cfg.label, scale: 3 });
}

// 2. Generate crisp pixel badges (24x24 -> outlined 26x26)
function makeTrophyBadge() {
  const ramp = rgbRampFromHue(42, 0.78, [0.18, 0.85], 6);
  const b = new P.Buf(24, 24);
  // Cup bowl
  for (let y = 3; y <= 13; y++) {
    const hw = Math.round(7 - ((y - 3) / 10) * 3.5);
    for (let x = 12 - hw; x <= 12 + hw; x++) {
      const u = P.clamp((1 - (x - (12 - hw)) / Math.max(1, hw * 2)) * 0.7 + (1 - (y - 3) / 10) * 0.3);
      b.pset(x, y, ramp[P.band(u, ramp.length, x, y, 0.25)]);
    }
  }
  // Handles
  b.ring(5, 7, 1.5, 1.2, ramp[3]);
  b.ring(19, 7, 1.5, 1.2, ramp[2]);
  // Stem + base
  b.rect(11, 14, 14, 18, ramp[3]);
  b.rect(7, 18, 18, 21, ramp[2]);
  b.rect(8, 18, 15, 19, ramp[4]);
  const clean = P.smoothEdge(b);
  const lit = P.rimLight(clean, ramp.map(P.col));
  return P.selout(lit, ramp[4], ramp[0]);
}

function makeFlameBadge() {
  const b = new P.Buf(24, 24);
  const flame = new P.Flame({ height: 15, width: 6, swayAmp: 2, bits: 0.25 });
  flame.draw(b, 12, 21, 1.2);
  const clean = P.smoothEdge(b);
  return P.selout(clean, [255, 212, 96], [110, 22, 8]);
}

function makeChatBadge() {
  const ramp = rgbRampFromHue(196, 0.72, [0.18, 0.82], 6);
  const b = new P.Buf(24, 24);
  b.poly(
    [
      [4, 4],
      [20, 4],
      [20, 16],
      [11, 16],
      [6, 20],
      [7, 16],
      [4, 16],
    ],
    ramp[3]
  );
  for (let y = 5; y <= 15; y++) {
    for (let x = 5; x <= 19; x++) {
      if (b.get(x, y)) {
        const v = P.clamp(1 - (x - 5) / 18 - (y - 5) / 22);
        b.pset(x, y, ramp[P.band(v, ramp.length, x, y, 0.25)]);
      }
    }
  }
  // 3 typing dots
  b.rect(8, 9, 10, 11, ramp[5]);
  b.rect(11, 9, 13, 11, ramp[5]);
  b.rect(14, 9, 16, 11, ramp[5]);
  const clean = P.smoothEdge(b);
  return P.selout(P.rimLight(clean, ramp.map(P.col)), ramp[4], ramp[0]);
}

const trophy = makeTrophyBadge();
const flameBadge = makeFlameBadge();
const chatBadge = makeChatBadge();

P.save(trophy, path.join(OUT_DIR, "badge-trophy.png"));
P.save(flameBadge, path.join(OUT_DIR, "badge-flame.png"));
P.save(chatBadge, path.join(OUT_DIR, "badge-chat.png"));

previewItems.push(
  { buf: trophy, label: "TROPHY", scale: 4 },
  { buf: flameBadge, label: "FLAME", scale: 4 },
  { buf: chatBadge, label: "CHAT", scale: 4 }
);

const sheet = P.sheet(previewItems, { cols: 4, gap: 10 });
P.save(sheet, path.join(OUT_DIR, "preview-sheet.png"));

console.log("Generated Codixel pixel assets in", OUT_DIR);
