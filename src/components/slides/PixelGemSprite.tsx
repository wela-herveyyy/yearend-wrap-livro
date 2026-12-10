"use client";

import { useEffect, useRef } from "react";

interface PixelGemSpriteProps {
  src: string;
  size?: number;
  paused?: boolean;
  className?: string;
}

const FRAME_SIZE = 48;
const FRAME_COUNT = 16;

export function PixelGemSprite({
  src,
  size = 112,
  paused = false,
  className = "",
}: PixelGemSpriteProps) {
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

    const img = new Image();
    img.src = src;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let frame = 0;
    let last = 0;

    const drawFrame = (idx: number) => {
      ctx.clearRect(0, 0, FRAME_SIZE, FRAME_SIZE);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        idx * FRAME_SIZE,
        0,
        FRAME_SIZE,
        FRAME_SIZE,
        0,
        0,
        FRAME_SIZE,
        FRAME_SIZE
      );
    };

    img.onload = () => {
      drawFrame(0);
      if (reduceMotion) return;

      const tick = (now: number) => {
        rafId = requestAnimationFrame(tick);
        if (pausedRef.current) return;
        if (now - last < 85) return;
        last = now;
        frame = (frame + 1) % FRAME_COUNT;
        drawFrame(frame);
      };
      rafId = requestAnimationFrame(tick);
    };

    return () => cancelAnimationFrame(rafId);
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      width={FRAME_SIZE}
      height={FRAME_SIZE}
      style={{ width: size, height: size }}
      aria-hidden="true"
      className={`pixelated drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)] ${className}`}
    />
  );
}
