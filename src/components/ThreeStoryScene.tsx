"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { ArchetypeId } from "@/lib/wrapped-types";
import { getArtEra, type ArtEra, type StorySlideKind } from "@/components/PixelBackdrop";

interface ThreeStorySceneProps {
  kind: StorySlideKind;
  archetypeId?: ArchetypeId;
  paused?: boolean;
  pointerOffset?: { x: number; y: number };
}

const ARCHETYPE_VEC: Record<
  ArchetypeId,
  { main: [number, number, number]; rim: [number, number, number] }
> = {
  "ruby-slayer": { main: [0.88, 0.25, 0.24], rim: [1.0, 0.72, 0.56] },
  "emerald-shipper": { main: [0.22, 0.78, 0.58], rim: [0.76, 0.96, 0.82] },
  "sapphire-owl": { main: [0.28, 0.62, 0.95], rim: [0.78, 0.88, 1.0] },
  "gold-legend": { main: [0.95, 0.68, 0.22], rim: [1.0, 0.92, 0.68] },
};

const SILK_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// I · Antiquity — Animated Voronoi Mosaic Tesserae with Gold-Leaf Glint
const MOSAIC_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  float hash12(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec2 hash22(vec2 p) {
    return vec2(
      fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453),
      fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453)
    );
  }

  void main() {
    vec2 uv = (vUv - 0.5) * vec2(1.0, 1.65) + uPointer * 0.06;
    vec2 st = uv * 11.0;
    vec2 iSt = floor(st);
    vec2 fSt = fract(st);

    float d1 = 8.0;
    float d2 = 8.0;
    vec2 bestCell = iSt;

    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 neighbor = vec2(float(x), float(y));
        vec2 cell = iSt + neighbor;
        vec2 rnd = hash22(cell);
        vec2 pt = neighbor + 0.5 + 0.34 * sin(uTime * 0.32 + 6.2831 * rnd) - fSt;
        float d = length(pt);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          bestCell = cell;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }

    float grout = smoothstep(0.035, 0.11, d2 - d1);
    float tileHash = hash12(bestCell);
    float sweep = 0.5 + 0.5 * sin(uv.x * 2.5 + uv.y * 1.9 - uTime * 0.55 + tileHash * 2.4);

    vec3 stone = mix(uColorA * 0.65, uColorB * 0.9, tileHash * 0.72 + sweep * 0.28);
    float goldMask = step(0.68, tileHash) * smoothstep(0.72, 0.98, sweep);
    stone = mix(stone, uColorC, goldMask * 0.78);

    vec3 mortar = vec3(0.022, 0.018, 0.028);
    vec3 col = mix(mortar, stone * (0.48 + 0.52 * sweep), grout);

    float vig = smoothstep(1.32, 0.22, length(vUv - 0.5));
    col *= 0.52 + 0.48 * vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// II · Print & Ink — Layered Animated Cut-Paper Kirigami Strata
const PAPER_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  void main() {
    vec2 uv = vUv + uPointer * 0.035;
    vec3 col = vec3(0.032, 0.028, 0.042);

    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float baseLine = 0.86 - fi * 0.135;
      float wave = 0.055 * sin(uv.x * (3.2 + fi * 0.55) + uTime * (0.28 + fi * 0.06) + fi * 1.7)
                 + 0.024 * cos(uv.x * (7.2 - fi * 0.5) - uTime * 0.22 + fi * 2.3);
      float edge = baseLine + wave;
      float dist = uv.y - edge;

      // Soft drop shadow cast above the cut edge onto earlier paper strata
      float shadow = 1.0 - 0.46 * smoothstep(0.085, 0.0, dist) * step(0.0, dist);
      col *= shadow;

      float mask = smoothstep(0.004, -0.004, dist);
      float rim = smoothstep(0.014, 0.0, abs(dist));
      float tNorm = fi / 5.0;

      vec3 sheet = mix(uColorA * 0.48, uColorB * 0.82, tNorm);
      sheet = mix(sheet, uColorC, rim * 0.5 + tNorm * 0.16);
      col = mix(col, sheet, mask);
    }

    float fiber = fract(sin(dot(vUv * 420.0, vec2(12.9898, 78.233))) * 43758.5453);
    col += (fiber - 0.5) * 0.032;

    float vig = smoothstep(1.38, 0.22, length(vUv - 0.5));
    col *= 0.6 + 0.44 * vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// III · 16-Bit Era — Bayer-Dithered Quantized Pixel Wave Field
const PIXEL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  float bayer4x4(vec2 cell) {
    float x = mod(floor(cell.x), 4.0);
    float y = mod(floor(cell.y), 4.0);
    float x0 = mod(x, 2.0);
    float x1 = floor(x * 0.5);
    float y0 = mod(y, 2.0);
    float y1 = floor(y * 0.5);
    float xor0 = abs(x0 - y0);
    float xor1 = abs(x1 - y1);
    return ((xor0 * 2.0 + y0) * 4.0 + (xor1 * 2.0 + y1)) / 16.0;
  }

  void main() {
    vec2 grid = vec2(68.0, 120.0);
    vec2 cell = floor(vUv * grid);
    vec2 puv = (cell / grid - 0.5) * vec2(1.0, 1.65) + uPointer * 0.05;

    float t = uTime * 0.45;
    float field = 0.5 + 0.5 * sin(puv.x * 4.2 + sin(puv.y * 3.1 + t) * 1.4 - t * 0.8);
    float ridge = 0.5 + 0.5 * cos(puv.y * 5.0 - puv.x * 2.4 + t * 0.7);
    float val = clamp(field * 0.62 + ridge * 0.38, 0.0, 1.0);

    float bayer = bayer4x4(cell);
    float dithered = clamp(val + (bayer - 0.5) * 0.18, 0.0, 1.0);
    float q = floor(dithered * 5.999) / 5.0;

    vec3 base = vec3(0.025, 0.022, 0.036);
    vec3 col = mix(base, uColorA, smoothstep(0.0, 0.45, q));
    col = mix(col, uColorB, smoothstep(0.35, 0.85, q));
    col = mix(col, uColorC, smoothstep(0.75, 1.0, q) * 0.72);

    vec2 fCell = fract(vUv * grid);
    float bevel = smoothstep(0.0, 0.14, min(fCell.x, fCell.y));
    col *= 0.88 + 0.14 * bevel;

    float vig = smoothstep(1.38, 0.22, length(vUv - 0.5));
    col *= 0.58 + 0.45 * vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// IV · Modern 3D — Flowing domain-warped liquid silk abstraction
const SILK_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  void main() {
    vec2 uv = (vUv - 0.5) * vec2(1.0, 1.65);
    uv += uPointer * 0.08;
    float t = uTime * 0.26;

    vec2 p = uv;
    for (int i = 1; i <= 4; i++) {
      float fi = float(i);
      p.x += (0.34 / fi) * sin(fi * 2.4 * p.y + t * (1.0 + fi * 0.15) + cos(t * 0.7 + fi));
      p.y += (0.34 / fi) * cos(fi * 2.1 * p.x - t * (0.9 + fi * 0.12) + sin(t * 0.5));
    }

    float wave1 = 0.5 + 0.5 * sin(p.x * 3.1 + p.y * 2.2 - t);
    float wave2 = 0.5 + 0.5 * cos(p.y * 4.0 - p.x * 1.9 + t * 1.3);
    float ridge = pow(wave1 * wave2, 2.2);
    float ribbon = smoothstep(0.32, 0.86, wave1) * 0.65;

    vec3 base = vec3(0.032, 0.028, 0.042);
    vec3 col = mix(base, uColorA, ribbon);
    col = mix(col, uColorB, ridge * 0.88);
    col += uColorC * pow(ridge, 3.2) * 0.65;

    // Vignette so center & upper copy keep rich contrast
    float vig = smoothstep(1.35, 0.25, length(vUv - 0.5));
    col *= 0.65 + 0.45 * vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// IV · Finale — Abstract Pixelated Mosaic Poster Shader
const PIXEL_MOSAIC_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  float hash12(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 tiles = vec2(26.0, 46.0);
    vec2 tileId = floor(vUv * tiles);
    vec2 fTile = fract(vUv * tiles);

    float grout = step(0.09, fTile.x) * step(0.09, fTile.y)
                * step(fTile.x, 0.91) * step(fTile.y, 0.91);

    vec2 tileUv = ((tileId + 0.5) / tiles - 0.5) * vec2(1.0, 1.65) + uPointer * 0.05;
    float t = uTime * 0.35;

    float w1 = 0.5 + 0.5 * sin(tileUv.x * 3.4 + sin(tileUv.y * 2.8 + t) * 1.3 - t * 0.7);
    float w2 = 0.5 + 0.5 * cos(tileUv.y * 4.1 - tileUv.x * 2.2 + t * 0.55);
    float field = clamp(w1 * 0.58 + w2 * 0.42, 0.0, 1.0);

    float tileHash = hash12(tileId);
    float mixAmt = clamp(field * 0.72 + tileHash * 0.28, 0.0, 1.0);

    vec3 base = vec3(0.028, 0.024, 0.038);
    vec3 tileCol = mix(base, uColorA * 0.85, smoothstep(0.15, 0.65, mixAmt));
    tileCol = mix(tileCol, uColorB * 0.95, smoothstep(0.55, 0.95, mixAmt));

    float sparkle = step(0.84, tileHash) * (0.45 + 0.55 * sin(uTime * 1.9 + tileHash * 24.0));
    tileCol = mix(tileCol, uColorC, clamp(sparkle * 0.85, 0.0, 0.85));

    float topBevel = step(0.72, fTile.y) * 0.14;
    float botShade = step(fTile.y, 0.25) * 0.16;
    tileCol = clamp(tileCol + topBevel - botShade, 0.0, 1.0);

    vec3 mortar = vec3(0.02, 0.018, 0.028);
    vec3 col = mix(mortar, tileCol, grout);

    float vig = smoothstep(1.38, 0.22, length(vUv - 0.5));
    col *= 0.54 + 0.48 * vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const FRESNEL_VERTEX = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRESNEL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform vec3 uMain;
  uniform vec3 uRim;

  void main() {
    float fresnel = pow(1.0 - max(0.0, dot(normalize(vNormalW), normalize(vViewDir))), 2.6);
    float iridesce = 0.5 + 0.5 * sin(vNormalW.y * 4.0 + vNormalW.x * 3.0 + uTime * 1.4);
    vec3 core = mix(uMain * 0.35, uMain, iridesce);
    vec3 col = mix(core, uRim, fresnel * 0.92);
    gl_FragColor = vec4(col, 0.88);
  }
`;

export function ThreeStoryScene({
  kind,
  archetypeId = "emerald-shipper",
  paused = false,
  pointerOffset = { x: 0, y: 0 },
}: ThreeStorySceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const pointerRef = useRef(pointerOffset);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    pointerRef.current = pointerOffset;
  }, [pointerOffset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 640;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.z = 7.6;

    const root = new THREE.Group();
    scene.add(root);

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.0);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const archVec = ARCHETYPE_VEC[archetypeId];
    const accentLight = new THREE.PointLight(
      new THREE.Color(...archVec.main),
      3.0,
      18
    );
    accentLight.position.set(-2.5, 1.5, 4);
    scene.add(accentLight);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const updaters: ((t: number, dt: number) => void)[] = [];
    const pointerUniform = { value: new THREE.Vector2(0, 0) };

    const era: ArtEra = getArtEra(kind);
    const eraFragment =
      kind === "summary"
        ? PIXEL_MOSAIC_FRAGMENT
        : era === "mosaic"
          ? MOSAIC_FRAGMENT
          : era === "paper"
            ? PAPER_FRAGMENT
            : era === "pixel"
              ? PIXEL_FRAGMENT
              : SILK_FRAGMENT;

    const addEraBackdrop = (
      colA: [number, number, number],
      colB: [number, number, number],
      colC: [number, number, number],
      zPos = -4.5
    ) => {
      const geo = track(new THREE.PlaneGeometry(14, 22));
      const timeU = { value: 0 };
      const mat = track(
        new THREE.ShaderMaterial({
          vertexShader: SILK_VERTEX,
          fragmentShader: eraFragment,
          depthWrite: false,
          uniforms: {
            uTime: timeU,
            uPointer: pointerUniform,
            uColorA: { value: new THREE.Vector3(...colA) },
            uColorB: { value: new THREE.Vector3(...colB) },
            uColorC: { value: new THREE.Vector3(...colC) },
          },
        })
      );
      const plane = new THREE.Mesh(geo, mat);
      plane.position.z = zPos;
      scene.add(plane);
      updaters.push((t) => {
        timeU.value = t;
      });
    };

    const addStarDust = (count: number, tint: number, opacity: number) => {
      const geo = track(new THREE.BufferGeometry());
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 6.5;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1;
      }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = track(
        new THREE.PointsMaterial({
          color: tint,
          size: 0.048,
          transparent: true,
          opacity,
        })
      );
      const pts = new THREE.Points(geo, mat);
      root.add(pts);
      updaters.push((_t, dt) => {
        const attr = geo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < count; i++) {
          let y = attr.getY(i) + dt * 0.18;
          if (y > 5) y = -5;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      });
    };

    if (kind === "intro") {
      // I · Antiquity — Voronoi Mosaic Tesserae + Drifting Gold Dust
      addEraBackdrop(
        [0.14, 0.12, 0.28],
        [0.85, 0.31, 0.22],
        [0.98, 0.78, 0.45]
      );
      addStarDust(48, 0xfde68a, 0.45);
    } else if (kind === "summary") {
      // IV · Modern 3D — Liquid Silk Shader + Floating Iridescent Glass Shards
      addEraBackdrop(archVec.main, [0.16, 0.18, 0.34], archVec.rim);
      addStarDust(42, 0xf7f3ec, 0.42);

      const shardGeo = track(new THREE.OctahedronGeometry(0.16, 0));
      const shardTimeU = { value: 0 };
      const shardMat = track(
        new THREE.ShaderMaterial({
          vertexShader: FRESNEL_VERTEX,
          fragmentShader: FRESNEL_FRAGMENT,
          transparent: true,
          uniforms: {
            uTime: shardTimeU,
            uMain: { value: new THREE.Vector3(...archVec.main) },
            uRim: { value: new THREE.Vector3(...archVec.rim) },
          },
        })
      );
      const shards: {
        mesh: THREE.Mesh;
        bx: number;
        by: number;
        bz: number;
        phase: number;
        speed: number;
      }[] = [];
      for (let i = 0; i < 6; i++) {
        const mesh = new THREE.Mesh(shardGeo, shardMat);
        const bx = (Math.random() - 0.5) * 4.0;
        const by = (Math.random() - 0.5) * 6.2;
        const bz = -0.8 - i * 0.35;
        mesh.position.set(bx, by, bz);
        mesh.scale.set(0.85, 1.35, 0.85);
        root.add(mesh);
        shards.push({
          mesh,
          bx,
          by,
          bz,
          phase: i * 1.15,
          speed: 0.35 + (i % 3) * 0.15,
        });
      }
      updaters.push((t, dt) => {
        shardTimeU.value = t;
        for (const s of shards) {
          s.mesh.position.y = s.by + Math.sin(t * 0.8 + s.phase) * 0.32;
          s.mesh.position.x = s.bx + Math.cos(t * 0.55 + s.phase) * 0.18;
          s.mesh.position.z = s.bz;
          s.mesh.rotation.x += dt * s.speed;
          s.mesh.rotation.y += dt * (s.speed * 1.25);
        }
      });
    } else if (kind === "tickets") {
      // Kinetic 3D Momentum Wave (144 Instanced Mosaic Stone Relief Bars)
      addEraBackdrop(
        [0.16, 0.08, 0.09],
        [0.72, 0.24, 0.16],
        [0.95, 0.65, 0.32]
      );
      const cols = 12;
      const rows = 12;
      const total = cols * rows;
      const barGeo = track(new THREE.BoxGeometry(0.18, 1.0, 0.18));
      const barMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xe86b4a,
          emissive: 0x5c1a12,
          emissiveIntensity: 0.65,
          roughness: 0.25,
          metalness: 0.45,
          flatShading: true,
          transparent: true,
          opacity: 0.72,
        })
      );
      const inst = new THREE.InstancedMesh(barGeo, barMat, total);
      inst.position.set(0, -1.8, -1.5);
      inst.rotation.x = 0.45;
      root.add(inst);

      const dummy = new THREE.Object3D();
      updaters.push((t) => {
        let idx = 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = (c - cols / 2 + 0.5) * 0.38;
            const z = (r - rows / 2 + 0.5) * 0.38;
            const dist = Math.hypot(x, z);
            const h =
              0.35 +
              Math.max(0, Math.sin(dist * 1.4 - t * 2.2) * 0.9 + 0.55);
            dummy.position.set(x, h * 0.5 - 0.6, z);
            dummy.scale.set(1, h, 1);
            dummy.updateMatrix();
            inst.setMatrixAt(idx++, dummy.matrix);
          }
        }
        inst.instanceMatrix.needsUpdate = true;
      });
    } else if (kind === "projects") {
      // II · Paper — Floating Layered Blueprint & Origami Sheets
      addEraBackdrop(
        [0.06, 0.12, 0.24],
        [0.16, 0.38, 0.64],
        [0.56, 0.82, 0.98]
      );
      const sheetGeo = track(new THREE.PlaneGeometry(1.6, 2.2));
      const sheetColors = [0x3b82f6, 0x64748b, 0xf7f3ec, 0x7dd3fc];
      const sheets: {
        mesh: THREE.Mesh;
        baseRx: number;
        baseRy: number;
        baseRz: number;
        by: number;
        phase: number;
      }[] = [];
      for (let i = 0; i < 7; i++) {
        const mat = track(
          new THREE.MeshStandardMaterial({
            color: sheetColors[i % sheetColors.length],
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.14,
            roughness: 0.9,
            metalness: 0.05,
          })
        );
        const mesh = new THREE.Mesh(sheetGeo, mat);
        const by = (i - 3) * 0.95;
        const baseRx = -0.35 + (i % 3) * 0.22;
        const baseRy = ((i % 2 === 0 ? 1 : -1) * (0.28 + i * 0.08));
        const baseRz = (i - 3) * 0.16;
        mesh.position.set(
          (i % 2 === 0 ? -0.9 : 0.95) + Math.sin(i) * 0.35,
          by,
          -1.4 - i * 0.3
        );
        mesh.rotation.set(baseRx, baseRy, baseRz);
        root.add(mesh);
        sheets.push({ mesh, baseRx, baseRy, baseRz, by, phase: i * 0.95 });
      }
      addStarDust(28, 0xbae6fd, 0.3);
      updaters.push((t) => {
        for (const sh of sheets) {
          sh.mesh.position.y = sh.by + Math.sin(t * 0.55 + sh.phase) * 0.22;
          sh.mesh.rotation.x = sh.baseRx + Math.sin(t * 0.4 + sh.phase) * 0.09;
          sh.mesh.rotation.y = sh.baseRy + Math.cos(t * 0.35 + sh.phase) * 0.12;
          sh.mesh.rotation.z = sh.baseRz + Math.sin(t * 0.3 + sh.phase) * 0.06;
        }
      });
    } else if (kind === "comments") {
      // II · Paper — Floating Parchment & Ink-Wash Paper Strips
      addEraBackdrop(
        [0.14, 0.08, 0.18],
        [0.44, 0.18, 0.42],
        [0.92, 0.56, 0.68]
      );
      const stripGeo = track(new THREE.PlaneGeometry(0.28, 2.6));
      const strips: {
        mesh: THREE.Mesh;
        bx: number;
        speed: number;
        phase: number;
        baseRz: number;
      }[] = [];
      for (let i = 0; i < 8; i++) {
        const mat = track(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xf4c2d7 : 0xf7f3ec,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.12 + (i % 4) * 0.025,
          })
        );
        const mesh = new THREE.Mesh(stripGeo, mat);
        const bx = -2.0 + i * 0.58 + (Math.random() - 0.5) * 0.25;
        const baseRz = (Math.random() - 0.5) * 0.38;
        mesh.position.set(bx, (Math.random() - 0.5) * 8.0, -1.0 - (i % 4) * 0.45);
        mesh.rotation.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.4, baseRz);
        root.add(mesh);
        strips.push({
          mesh,
          bx,
          speed: 0.24 + (i % 3) * 0.09,
          phase: i * 0.9,
          baseRz,
        });
      }
      updaters.push((t, dt) => {
        for (const st of strips) {
          st.mesh.position.y += dt * st.speed;
          st.mesh.position.x = st.bx + Math.sin(t * 0.55 + st.phase) * 0.24;
          st.mesh.rotation.z = st.baseRz + Math.sin(t * 0.45 + st.phase) * 0.08;
          if (st.mesh.position.y > 5.2) st.mesh.position.y = -5.2;
        }
      });
    } else if (kind === "people") {
      // Gravity Filament Constellation (Dynamic nodes + connecting lines)
      addEraBackdrop(
        [0.12, 0.11, 0.16],
        [0.36, 0.26, 0.22],
        [0.95, 0.72, 0.54]
      );
      const nodeCount = 26;
      const nodes: { p: THREE.Vector3; v: THREE.Vector3 }[] = [];
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          p: new THREE.Vector3(
            (Math.random() - 0.5) * 4.5,
            (Math.random() - 0.5) * 7.5,
            (Math.random() - 0.5) * 2.5 - 1
          ),
          v: new THREE.Vector3(
            (Math.random() - 0.5) * 0.45,
            (Math.random() - 0.5) * 0.45,
            (Math.random() - 0.5) * 0.25
          ),
        });
      }
      const ptsGeo = track(new THREE.BufferGeometry());
      const ptsArr = new Float32Array(nodeCount * 3);
      ptsGeo.setAttribute("position", new THREE.BufferAttribute(ptsArr, 3));
      const ptsMat = track(
        new THREE.PointsMaterial({
          color: 0xf7f3ec,
          size: 0.085,
          transparent: true,
          opacity: 0.78,
        })
      );
      root.add(new THREE.Points(ptsGeo, ptsMat));

      const maxLines = nodeCount * nodeCount;
      const lineGeo = track(new THREE.BufferGeometry());
      const lineArr = new Float32Array(maxLines * 6);
      lineGeo.setAttribute("position", new THREE.BufferAttribute(lineArr, 3));
      const lineMat = track(
        new THREE.LineBasicMaterial({
          color: 0xf09d7c,
          transparent: true,
          opacity: 0.24,
        })
      );
      const lines = new THREE.LineSegments(lineGeo, lineMat);
      root.add(lines);

      updaters.push((_t, dt) => {
        const pAttr = ptsGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < nodeCount; i++) {
          const n = nodes[i];
          n.p.addScaledVector(n.v, dt);
          if (Math.abs(n.p.x) > 2.4) n.v.x *= -1;
          if (Math.abs(n.p.y) > 4.0) n.v.y *= -1;
          if (n.p.z > 0.5 || n.p.z < -2.6) n.v.z *= -1;
          pAttr.setXYZ(i, n.p.x, n.p.y, n.p.z);
        }
        pAttr.needsUpdate = true;

        let lineIdx = 0;
        const lAttr = lineGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < nodeCount; i++) {
          for (let j = i + 1; j < nodeCount; j++) {
            const d = nodes[i].p.distanceTo(nodes[j].p);
            if (d < 1.65) {
              lAttr.setXYZ(
                lineIdx++,
                nodes[i].p.x,
                nodes[i].p.y,
                nodes[i].p.z
              );
              lAttr.setXYZ(
                lineIdx++,
                nodes[j].p.x,
                nodes[j].p.y,
                nodes[j].p.z
              );
            }
          }
        }
        lineGeo.setDrawRange(0, lineIdx);
        lAttr.needsUpdate = true;
      });
    } else if (kind === "pulong") {
      // Morphing Fresnel Torus Knot
      addEraBackdrop(
        [0.05, 0.14, 0.11],
        [0.14, 0.42, 0.3],
        [0.85, 0.78, 0.42]
      );
      const knotGeo = track(new THREE.TorusKnotGeometry(1.1, 0.28, 128, 24));
      const timeU = { value: 0 };
      const knotMat = track(
        new THREE.ShaderMaterial({
          vertexShader: FRESNEL_VERTEX,
          fragmentShader: FRESNEL_FRAGMENT,
          transparent: true,
          uniforms: {
            uTime: timeU,
            uMain: { value: new THREE.Vector3(0.24, 0.68, 0.48) },
            uRim: { value: new THREE.Vector3(0.95, 0.88, 0.58) },
          },
        })
      );
      const knot = new THREE.Mesh(knotGeo, knotMat);
      knot.position.set(0.9, 1.1, -1.8);
      knot.scale.setScalar(0.85);
      root.add(knot);
      updaters.push((t, dt) => {
        timeU.value = t;
        knot.rotation.x += dt * 0.28;
        knot.rotation.y += dt * 0.42;
      });
    } else if (kind === "attendance") {
      // III · Pixel — Voxel Sun-Core & Floating Pixel Cubes
      addEraBackdrop(
        [0.14, 0.1, 0.05],
        [0.45, 0.3, 0.14],
        [0.98, 0.8, 0.44]
      );
      const sunCoreGeo = track(new THREE.BoxGeometry(0.95, 0.95, 0.95));
      const sunCoreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x16110b,
          emissive: 0x6b4518,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          metalness: 0.4,
          flatShading: true,
        })
      );
      const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
      sunCore.position.set(0.85, 1.35, -1.6);
      sunCore.rotation.set(0.55, 0.65, 0.3);
      root.add(sunCore);

      const cubeGeo = track(new THREE.BoxGeometry(0.14, 0.14, 0.14));
      const cubeMatGold = track(
        new THREE.MeshStandardMaterial({
          color: 0xf5b963,
          emissive: 0x7c4a12,
          emissiveIntensity: 0.6,
          roughness: 0.3,
          flatShading: true,
          transparent: true,
          opacity: 0.88,
        })
      );
      const cubeMatCream = track(
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: 0x6e5519,
          emissiveIntensity: 0.45,
          roughness: 0.35,
          flatShading: true,
          transparent: true,
          opacity: 0.82,
        })
      );
      const cubes: {
        mesh: THREE.Mesh;
        radius: number;
        speed: number;
        phase: number;
        yAmp: number;
      }[] = [];
      for (let i = 0; i < 10; i++) {
        const mesh = new THREE.Mesh(
          cubeGeo,
          i % 2 === 0 ? cubeMatGold : cubeMatCream
        );
        root.add(mesh);
        cubes.push({
          mesh,
          radius: 1.05 + (i % 4) * 0.28,
          speed: 0.35 + (i % 3) * 0.14,
          phase: (i / 10) * Math.PI * 2,
          yAmp: 0.45 + (i % 3) * 0.25,
        });
      }

      addStarDust(28, 0xfde68a, 0.35);
      updaters.push((t, dt) => {
        sunCore.rotation.y += dt * 0.3;
        sunCore.rotation.x += dt * 0.18;
        for (const c of cubes) {
          const ang = t * c.speed + c.phase;
          c.mesh.position.set(
            sunCore.position.x + Math.cos(ang) * c.radius,
            sunCore.position.y + Math.sin(ang * 1.3) * c.yAmp,
            sunCore.position.z + Math.sin(ang) * (c.radius * 0.7)
          );
          c.mesh.rotation.x += dt * 0.9;
          c.mesh.rotation.y += dt * 0.7;
        }
      });
    } else if (kind === "compare") {
      // Double-Helix Time Stream (2025 -> 2026)
      addEraBackdrop(
        [0.09, 0.09, 0.12],
        [0.26, 0.22, 0.28],
        [0.88, 0.42, 0.3]
      );
      const count = 48;
      const geoA = track(new THREE.SphereGeometry(0.055, 8, 8));
      const matA = track(
        new THREE.MeshBasicMaterial({
          color: 0x9ca3af,
          transparent: true,
          opacity: 0.65,
        })
      );
      const matB = track(
        new THREE.MeshBasicMaterial({
          color: 0xe66445,
          transparent: true,
          opacity: 0.85,
        })
      );
      const strandA: THREE.Mesh[] = [];
      const strandB: THREE.Mesh[] = [];
      for (let i = 0; i < count; i++) {
        const a = new THREE.Mesh(geoA, matA);
        const b = new THREE.Mesh(geoA, matB);
        root.add(a, b);
        strandA.push(a);
        strandB.push(b);
      }
      updaters.push((t) => {
        for (let i = 0; i < count; i++) {
          const u = i / count;
          const y = (u - 0.5) * 7.5;
          const ang = u * Math.PI * 3.5 + t * 1.1;
          const rad = 1.25;
          strandA[i].position.set(
            Math.cos(ang) * rad,
            y,
            Math.sin(ang) * rad - 1.8
          );
          strandB[i].position.set(
            Math.cos(ang + Math.PI) * rad,
            y,
            Math.sin(ang + Math.PI) * rad - 1.8
          );
        }
      });
    } else if (kind === "gratitude") {
      // Rising Candlelit Hearth Lanterns
      addEraBackdrop(
        [0.16, 0.07, 0.07],
        [0.48, 0.16, 0.13],
        [0.98, 0.72, 0.36]
      );
      const orbGeo = track(new THREE.SphereGeometry(0.16, 16, 16));
      const lanterns: {
        mesh: THREE.Mesh;
        speed: number;
        phase: number;
        bx: number;
      }[] = [];
      for (let i = 0; i < 20; i++) {
        const mat = track(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xfbbf24 : 0xf97316,
            transparent: true,
            opacity: 0.25 + Math.random() * 0.35,
          })
        );
        const mesh = new THREE.Mesh(orbGeo, mat);
        const s = 0.35 + Math.random() * 0.9;
        mesh.scale.setScalar(s);
        const bx = (Math.random() - 0.5) * 4.8;
        mesh.position.set(bx, (Math.random() - 0.5) * 9, -1 - Math.random() * 2);
        root.add(mesh);
        lanterns.push({
          mesh,
          speed: 0.3 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          bx,
        });
      }
      updaters.push((t, dt) => {
        for (const l of lanterns) {
          l.mesh.position.y += dt * l.speed;
          l.mesh.position.x = l.bx + Math.sin(t * 0.8 + l.phase) * 0.35;
          if (l.mesh.position.y > 4.8) l.mesh.position.y = -4.8;
        }
      });
    } else if (kind === "archetype") {
      // IV · Modern 3D — Iridescent Dispersion Prism + Orbiting Crystal Shards
      addEraBackdrop(
        archVec.main.map((v) => v * 0.25) as [number, number, number],
        archVec.main,
        archVec.rim
      );
      const gemGeo = track(new THREE.OctahedronGeometry(1.05, 0));
      const timeU = { value: 0 };
      const gemMat = track(
        new THREE.ShaderMaterial({
          vertexShader: FRESNEL_VERTEX,
          fragmentShader: FRESNEL_FRAGMENT,
          transparent: true,
          uniforms: {
            uTime: timeU,
            uMain: { value: new THREE.Vector3(...archVec.main) },
            uRim: { value: new THREE.Vector3(...archVec.rim) },
          },
        })
      );
      const prism = new THREE.Mesh(gemGeo, gemMat);
      prism.position.set(0, 1.15, 0.2);
      prism.scale.set(0.9, 1.28, 0.9);
      root.add(prism);

      const shardGeo = track(new THREE.OctahedronGeometry(0.14, 0));
      const shards: {
        mesh: THREE.Mesh;
        radius: number;
        speed: number;
        phase: number;
        incline: number;
      }[] = [];
      for (let i = 0; i < 8; i++) {
        const mesh = new THREE.Mesh(shardGeo, gemMat);
        mesh.scale.set(0.8, 1.4, 0.8);
        root.add(mesh);
        shards.push({
          mesh,
          radius: 1.5 + (i % 3) * 0.28,
          speed: 0.42 + (i % 4) * 0.11,
          phase: (i / 8) * Math.PI * 2,
          incline: -0.65 + (i % 5) * 0.34,
        });
      }

      addStarDust(38, 0xf7f3ec, 0.45);
      updaters.push((t, dt) => {
        timeU.value = t;
        prism.rotation.y += dt * 0.55;
        prism.rotation.x = Math.sin(t * 0.7) * 0.16;
        prism.position.y = 1.15 + Math.sin(t * 1.4) * 0.08;

        for (const s of shards) {
          const ang = t * s.speed + s.phase;
          const ox = Math.cos(ang) * s.radius;
          const oz = Math.sin(ang) * s.radius;
          const oy = Math.sin(ang + s.phase) * s.incline + Math.sin(t * 1.2 + s.phase) * 0.18;
          s.mesh.position.set(
            prism.position.x + ox,
            prism.position.y + oy,
            prism.position.z + oz
          );
          s.mesh.rotation.y += dt * 1.1;
          s.mesh.rotation.x += dt * 0.75;
        }
      });
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    for (const u of updaters) u(1.2, 0.016);
    renderer.render(scene, camera);

    if (reduceMotion) {
      return () => {
        for (const d of disposables) d.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }

    let rafId = 0;
    let last = performance.now();
    const start = last;

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      pointerUniform.value.x +=
        (pointerRef.current.x - pointerUniform.value.x) * 0.06;
      pointerUniform.value.y +=
        (pointerRef.current.y - pointerUniform.value.y) * 0.06;

      root.rotation.x +=
        (pointerRef.current.y * 0.12 - root.rotation.x) * 0.06;
      root.rotation.y +=
        (pointerRef.current.x * 0.16 - root.rotation.y) * 0.06;

      if (!pausedRef.current) {
        const elapsed = (now - start) / 1000;
        for (const u of updaters) u(elapsed, dt);
      }

      renderer?.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      for (const d of disposables) d.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [kind, archetypeId]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
