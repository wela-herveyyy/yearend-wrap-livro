"use client";

import { useEffect, useRef } from "react";
import * as P from "@/lib/pixel-core.js";
import type { ArchetypeId } from "@/lib/wrapped-types";

export type StorySlideKind =
  | "intro"
  | "tickets"
  | "projects"
  | "comments"
  | "people"
  | "pulong"
  | "attendance"
  | "compare"
  | "gratitude"
  | "archetype"
  | "summary";

export type ArtEra = "mosaic" | "paper" | "pixel" | "3d";

export const ART_ERA_META: Record<ArtEra, { label: string; period: string }> = {
  mosaic: { label: "I · Mosaic", period: "Antiquity" },
  paper: { label: "II · Paper", period: "Print & Ink" },
  pixel: { label: "III · Pixel", period: "16-Bit Era" },
  "3d": { label: "IV · Modern 3D", period: "Generative" },
};

export function getArtEra(kind: StorySlideKind): ArtEra {
  switch (kind) {
    case "intro":
    case "tickets":
      return "mosaic";
    case "projects":
    case "comments":
    case "people":
      return "paper";
    case "pulong":
    case "attendance":
    case "compare":
    case "gratitude":
      return "pixel";
    case "archetype":
    case "summary":
      return "3d";
  }
}

interface PixelBackdropProps {
  kind: StorySlideKind;
  archetypeId?: ArchetypeId;
  paused?: boolean;
}

const W = 135;
const H = 240;

export function PixelBackdrop({
  kind,
  paused = false,
}: PixelBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const buf = new P.Buf(W, H);
    const hearthFlame = new P.Flame({
      height: 28,
      width: 10,
      speed: 2.0,
      rough: 0.95,
      swayAmp: 4,
      bits: 0.14,
      cols: [
        [96, 30, 22],
        [156, 52, 34],
        [214, 84, 52],
        [240, 140, 88],
        [252, 204, 148],
      ],
    });
    const smoke = new P.Smoke({
      height: 76,
      width: 3,
      swayAmp: 6,
      warp: 24,
      cols: [
        [135, 115, 92],
        [210, 185, 152],
      ],
    });

    const startTime = performance.now();
    let rafId = 0;
    let lastDraw = 0;

    // Transparent accent pixel layer tailored to each art era
    const renderFrame = (elapsedSec: number) => {
      buf.ox = 0;
      buf.oy = 0;
      buf.clear(0);

      const era = getArtEra(kind);

      if (era === "mosaic") {
        // Keep ancient mosaic unoccluded by pixel sprites
        P.blit(buf, ctx, 0, 0);
        return;
      }

      if (era === "3d") {
        for (let i = 0; i < 24; i++) {
          const sx = Math.floor(P.hash(i, 3, 17) * W);
          const sy = Math.floor(P.hash(i, 7, 31) * H);
          const tw = Math.sin(elapsedSec * 1.8 + i * 1.6);
          if (tw > 0.2) {
            buf.pset(sx, sy, [247, 243, 236]);
          }
        }
      } else if (era === "paper") {
        if (kind === "projects") {
          for (let y = 24; y < H; y += 24) {
            for (let x = 22; x < W; x += 22) {
              buf.pset(x, y, [125, 211, 252]);
            }
          }
        }
      } else if (era === "pixel") {
        if (kind === "pulong") {
          for (let i = 0; i < 36; i++) {
            const sx = Math.floor(P.hash(i, 5, 19) * W);
            const sy = Math.floor(P.hash(i, 11, 41) * H);
            if (Math.sin(elapsedSec * 2.4 + i * 1.3) > 0.1) {
              buf.pset(sx, sy, i % 3 === 0 ? [250, 204, 21] : [134, 239, 172]);
            }
          }
          // Subtle 8-bit corner bracket ticks
          for (let k = 0; k < 6; k++) {
            buf.pset(6 + k, 8, [167, 243, 208]);
            buf.pset(6, 8 + k, [167, 243, 208]);
            buf.pset(W - 7 - k, 8, [167, 243, 208]);
            buf.pset(W - 7, 8 + k, [167, 243, 208]);
            buf.pset(6 + k, H - 9, [167, 243, 208]);
            buf.pset(6, H - 9 - k, [167, 243, 208]);
            buf.pset(W - 7 - k, H - 9, [167, 243, 208]);
            buf.pset(W - 7, H - 9 - k, [167, 243, 208]);
          }
        } else if (kind === "attendance") {
          smoke.draw(buf, W - 26, H - 8, elapsedSec * 0.65);
          for (let i = 0; i < 20; i++) {
            const sx = Math.floor(P.hash(i, 9, 23) * W);
            const sy = Math.floor(P.hash(i, 13, 37) * (H * 0.65));
            if (Math.sin(elapsedSec * 1.9 + i * 2.1) > 0.25) {
              buf.pset(sx, sy, [253, 230, 138]);
            }
          }
        } else if (kind === "compare") {
          // Dual retro arcade meter bars along the bottom corners & floating sparkles
          for (let b = 0; b < 8; b++) {
            const hLeft = 3 + Math.floor((0.5 + 0.5 * Math.sin(elapsedSec * 2.8 + b * 0.7)) * 9);
            const hRight = 4 + Math.floor((0.5 + 0.5 * Math.cos(elapsedSec * 2.5 + b * 0.9)) * 12);
            for (let y = 0; y < hLeft; y++) {
              buf.pset(8 + b * 3, H - 10 - y, [156, 163, 175]);
            }
            for (let y = 0; y < hRight; y++) {
              buf.pset(W - 10 - b * 3, H - 10 - y, [234, 108, 72]);
            }
          }
          for (let i = 0; i < 22; i++) {
            const sx = Math.floor(P.hash(i, 2, 53) * W);
            const sy = Math.floor(P.hash(i, 8, 67) * H);
            if (Math.sin(elapsedSec * 3.1 + i) > 0.35) {
              buf.pset(sx, sy, i % 2 === 0 ? [247, 243, 236] : [251, 146, 60]);
            }
          }
        } else if (kind === "gratitude") {
          hearthFlame.draw(buf, W - 24, H + 4, elapsedSec);
          for (let i = 0; i < 18; i++) {
            const ex = Math.floor(P.hash(i, 4, 29) * W);
            const speed = 12 + P.hash(i, 6, 13) * 16;
            const ey = Math.floor(H - ((elapsedSec * speed + i * 19) % H));
            buf.pset(ex, ey, i % 2 === 0 ? [251, 191, 36] : [249, 115, 22]);
          }
        }
      }

      P.blit(buf, ctx, 0, 0);
    };

    renderFrame(reduceMotion ? 0.9 : 0.1);
    if (reduceMotion) return;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (pausedRef.current) return;
      if (now - lastDraw < 68) return;
      lastDraw = now;
      renderFrame((now - startTime) / 1000);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [kind]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      aria-hidden="true"
      className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
    />
  );
}
