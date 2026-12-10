import type { ArchetypeId, WrappedReport } from "@/lib/wrapped-types";

const IG_W = 1080;
const IG_H = 1920;

const ARCHETYPE_PALETTE: Record<
  ArchetypeId,
  { deep: string; mid: string; glow: string; rim: string }
> = {
  "ruby-slayer": {
    deep: "#3B1114",
    mid: "#8A2B26",
    glow: "#EE7A5E",
    rim: "#FBBF98",
  },
  "emerald-shipper": {
    deep: "#0F3126",
    mid: "#1E6F52",
    glow: "#46B88D",
    rim: "#A7F3D0",
  },
  "sapphire-owl": {
    deep: "#122446",
    mid: "#26539A",
    glow: "#589BF0",
    rim: "#BAE6FD",
  },
  "gold-legend": {
    deep: "#38250B",
    mid: "#8C5916",
    glow: "#E6A23C",
    rim: "#FDE68A",
  },
};

function tileHash(col: number, row: number): number {
  const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderStoryPngBlob(report: WrappedReport): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = IG_W;
  canvas.height = IG_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  // 1. Deep obsidian base + Abstract Pixelated Mosaic Poster Backdrop
  ctx.fillStyle = "#08070A";
  ctx.fillRect(0, 0, IG_W, IG_H);

  const palette = ARCHETYPE_PALETTE[report.archetype.id];
  const stride = 36;
  const tileSize = 32;
  const cols = Math.ceil(IG_W / stride);
  const rows = Math.ceil(IG_H / stride);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const nx = col / cols - 0.5;
      const ny = row / rows - 0.5;
      const waveA = 0.5 + 0.5 * Math.sin(nx * 4.4 + Math.sin(ny * 3.8) * 1.4);
      const waveB = 0.5 + 0.5 * Math.cos(ny * 5.2 - nx * 2.6);
      const h = tileHash(col, row);
      const field = waveA * 0.55 + waveB * 0.3 + h * 0.15;

      let fill = "#110F16";
      let isBright = false;
      if (h > 0.91 && field > 0.58) {
        fill = palette.rim;
        isBright = true;
      } else if (field > 0.72) {
        fill = palette.glow;
        isBright = true;
      } else if (field > 0.5) {
        fill = palette.mid;
      } else if (field > 0.28) {
        fill = palette.deep;
      }

      const tx = col * stride + 2;
      const ty = row * stride + 2;
      ctx.fillStyle = fill;
      ctx.fillRect(tx, ty, tileSize, tileSize);

      if (isBright) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
        ctx.fillRect(tx, ty, tileSize, 4);
      }
    }
  }

  // Soft center scrim so header, gem, and stats ledger stay crisp
  const scrim = ctx.createRadialGradient(
    IG_W / 2,
    IG_H * 0.48,
    140,
    IG_W / 2,
    IG_H * 0.48,
    980
  );
  scrim.addColorStop(0, "rgba(8, 7, 10, 0.78)");
  scrim.addColorStop(0.65, "rgba(8, 7, 10, 0.68)");
  scrim.addColorStop(1, "rgba(8, 7, 10, 0.88)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, IG_W, IG_H);

  // 2. Subtle hairline frame
  ctx.strokeStyle = "rgba(247, 243, 236, 0.15)";
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, IG_W - 104, IG_H - 104);

  // 3. Header
  ctx.fillStyle = "rgba(247, 243, 236, 0.65)";
  ctx.font = "400 26px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText(`Livro Wrapped · ${report.year}`, 108, 152);

  ctx.fillStyle = "#F7F3EC";
  ctx.font = "400 84px 'Instrument Serif', Georgia, serif";
  ctx.fillText(report.displayName, 108, 258);

  if (report.department) {
    ctx.fillStyle = "rgba(247, 243, 236, 0.65)";
    ctx.font = "400 30px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(report.department, 108, 314);
  }

  // 4. Codixel Archetype Gem sprite
  try {
    const gemImg = await loadImage(report.archetype.gemSprite);
    const drawSize = 220;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(gemImg, 0, 0, 48, 48, 108, 392, drawSize, drawSize);
  } catch {
    // Continue if sprite fails to load
  }

  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = "#EE7A5E";
  ctx.font = "italic 400 62px 'Instrument Serif', Georgia, serif";
  ctx.fillText(report.archetype.title, 368, 492);

  ctx.fillStyle = "rgba(247, 243, 236, 0.78)";
  ctx.font = "400 28px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(report.archetype.tagline.slice(0, 42), 368, 548);
  if (report.archetype.tagline.length > 42) {
    ctx.fillText(report.archetype.tagline.slice(42, 84), 368, 588);
  }

  // 5. Glassmorphic Abstract Ledger Card
  const cmp = report.comparison;
  const formatDelta = (d: number, unit = "") =>
    cmp?.hasPreviousData
      ? `${d > 0 ? "+" : ""}${d}${unit} vs ${cmp.previousYear}`
      : "";

  const cards = [
    {
      label: "Tickets touched",
      value: String(report.tickets.totalTickets),
      delta: formatDelta(cmp?.ticketsDelta ?? 0),
    },
    {
      label: "Completed",
      value: String(report.tickets.completedCount),
      delta: formatDelta(cmp?.completedDelta ?? 0),
    },
    {
      label: "Sprint points",
      value: String(report.tickets.totalSprintPoints),
      delta: formatDelta(cmp?.sprintPointsDelta ?? 0),
    },
    {
      label: "Grind hours",
      value: `${report.attendance?.totalWorkingHours ?? 0}h`,
      delta:
        cmp?.hasPreviousData && cmp.grindHoursPrev > 0
          ? formatDelta(cmp.grindHoursDelta, "h")
          : "",
    },
  ];

  const boxX = 108;
  const boxY = 720;
  const boxW = IG_W - 216;
  const boxH = 560;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
  ctx.fillStyle = "rgba(8, 7, 10, 0.84)";
  ctx.fill();
  ctx.strokeStyle = "rgba(247, 243, 236, 0.18)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pixelated mosaic swatch bar across top edge of the main card
  const stripColors = [
    palette.deep,
    palette.mid,
    palette.glow,
    palette.rim,
    palette.mid,
    palette.deep,
    palette.glow,
    "#F7F3EC",
  ];
  const swatchGap = 4;
  const swatchW = (boxW - 48 - swatchGap * 7) / 8;
  stripColors.forEach((hex, idx) => {
    ctx.fillStyle = hex;
    ctx.fillRect(boxX + 24 + idx * (swatchW + swatchGap), boxY + 14, swatchW, 10);
  });

  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = boxX + 56 + col * (boxW / 2 - 20);
    const y = boxY + 90 + row * 260;

    ctx.fillStyle = "rgba(247, 243, 236, 0.62)";
    ctx.font = "400 26px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(c.label, x, y);

    ctx.fillStyle = "#F7F3EC";
    ctx.font = "500 88px 'JetBrains Mono', monospace";
    ctx.fillText(c.value, x, y + 96);

    if (c.delta) {
      ctx.fillStyle = c.delta.startsWith("+")
        ? "#86C7A3"
        : "rgba(247, 243, 236, 0.65)";
      ctx.font = "400 24px 'JetBrains Mono', monospace";
      ctx.fillText(c.delta, x, y + 142);
    }
  });

  // 6. Highlights & Gratitude
  drawRoundedRect(ctx, boxX, 1336, boxW, 340, 28);
  ctx.fillStyle = "rgba(14, 12, 18, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(247, 243, 236, 0.16)";
  ctx.stroke();

  ctx.fillStyle = "rgba(247, 243, 236, 0.62)";
  ctx.font = "400 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("Lead arena", boxX + 56, 1412);
  ctx.fillStyle = "#F7F3EC";
  ctx.font = "500 38px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(report.projects.topProject.slice(0, 32), boxX + 56, 1464);

  const closest =
    report.collaborators[0]?.name ||
    report.comments.topCollaborator ||
    "Quiet solo streak";
  ctx.fillStyle = "rgba(247, 243, 236, 0.62)";
  ctx.font = "400 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("People alongside you", boxX + 56, 1536);
  ctx.fillStyle = "#F7F3EC";
  ctx.font = "500 32px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(
    `${closest} · ${report.comments.peakHourLabel}`,
    boxX + 56,
    1584
  );

  ctx.fillStyle = "#EE7A5E";
  ctx.font = "italic 400 32px 'Instrument Serif', Georgia, serif";
  ctx.fillText(
    `${report.tickets.urgentCompletedCount} urgent & high-priority calls seen through.`,
    boxX + 56,
    1642
  );

  // 7. Footer
  ctx.fillStyle = "rgba(247, 243, 236, 0.55)";
  ctx.font = "400 24px 'JetBrains Mono', monospace";
  ctx.fillText("erp.livro.systems", 108, 1796);
  ctx.textAlign = "right";
  ctx.fillText(`${report.year - 1} → ${report.year}`, IG_W - 108, 1796);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))),
      "image/png"
    );
  });
}

export async function downloadStoryPng(report: WrappedReport): Promise<void> {
  const blob = await renderStoryPngBlob(report);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `livro-wrapped-${report.year}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function shareStoryPng(report: WrappedReport): Promise<boolean> {
  const blob = await renderStoryPngBlob(report);
  const file = new File([blob], `livro-wrapped-${report.year}.png`, {
    type: "image/png",
  });

  if (
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title: `Livro Wrapped ${report.year}`,
      text: `${report.archetype.title} on erp.livro.systems`,
      files: [file],
    });
    return true;
  }

  await downloadStoryPng(report);
  return false;
}
