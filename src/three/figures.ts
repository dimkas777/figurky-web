import * as THREE from "three";
import type { FigureSpec, SceneSpec } from "./spec";

/**
 * Figúrky sú poskladané z jednoduchých telies priamo v kóde.
 * Slúžia ako ukážka a ako náhľad v skúšobnom režime, kým sa nepripojí generátor.
 */

/** Matný plast s jemnými vrstvami tlače. Vrstvy sú vodorovné, preto závisia len od výšky. */
function plastic(color: string, opts: { rough?: number; layers?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.rough ?? 0.58,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const strength = opts.layers ?? 0.16;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vLayerY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLayerY = (modelMatrix * vec4(transformed, 1.0)).y;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vLayerY;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float f = vLayerY * 62.0;
          float fade = 1.0 - smoothstep(0.25, 0.6, fwidth(f));
          vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          normal = normalize(normal + up * sin(f * 6.2831853) * ${strength.toFixed(3)} * fade);
        }`,
      );
  };
  m.customProgramCacheKey = () => `plastic-${strength}`;
  return m;
}

type V3 = [number, number, number];

class Kit {
  group = new THREE.Group();
  private mats = new Map<string, THREE.Material>();
  mat(c: string, rough?: number) {
    const k = c + (rough ?? "");
    if (!this.mats.has(k)) this.mats.set(k, plastic(c, { rough }));
    return this.mats.get(k)!;
  }
  add(geo: THREE.BufferGeometry, color: string, pos: V3, opt: { scale?: V3; rot?: V3; rough?: number; to?: THREE.Object3D } = {}) {
    const mesh = new THREE.Mesh(geo, this.mat(color, opt.rough));
    mesh.position.set(...pos);
    if (opt.scale) mesh.scale.set(...opt.scale);
    if (opt.rot) mesh.rotation.set(...opt.rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (opt.to ?? this.group).add(mesh);
    return mesh;
  }
  ball(color: string, r: number, pos: V3, scale: V3 = [1, 1, 1], opt: { rot?: V3; rough?: number; to?: THREE.Object3D } = {}) {
    return this.add(new THREE.SphereGeometry(r, 48, 36), color, pos, { scale, ...opt });
  }
  /** Zaoblený valec medzi dvoma bodmi */
  limb(color: string, a: V3, b: V3, r: number, to?: THREE.Object3D) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 12, 28), this.mat(color));
    mesh.position.copy(A).add(B).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    mesh.castShadow = mesh.receiveShadow = true;
    (to ?? this.group).add(mesh);
    return mesh;
  }
  lathe(color: string, pts: [number, number][], pos: V3, scale: V3 = [1, 1, 1]) {
    const curve = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p)));
    return this.add(new THREE.LatheGeometry(curve.getPoints(40), 56), color, pos, { scale });
  }
}

const INK = "#231f20";

function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, THREE.MathUtils.clamp(hsl.l + k, 0.03, 0.97));
  return "#" + c.getHexString();
}

/** Tvár na guli s polomerom r a stredom c */
function face(k: Kit, c: V3, r: number, skin: string, brow: string | null, mouth = true) {
  const on = (x: number, y: number, lift = 0): V3 => {
    const z = Math.sqrt(Math.max(0, r * r - x * x - y * y));
    return [c[0] + x, c[1] + y, c[2] + z * 0.96 + lift];
  };
  for (const s of [-1, 1]) {
    k.ball(INK, 0.056, on(s * 0.175, -0.03, -0.012), [0.82, 1.18, 0.5], { rough: 0.25 });
    k.ball("#ffffff", 0.017, on(s * 0.175 + 0.018, 0.0, 0.018), [1, 1, 0.6], { rough: 0.3 });
    k.ball("#" + new THREE.Color(skin).lerp(new THREE.Color("#d9566a"), 0.34).getHexString(), 0.062, on(s * 0.29, -0.15, -0.03), [1.1, 0.75, 0.4]);
    if (brow) k.add(new THREE.CapsuleGeometry(0.017, 0.085, 6, 12), brow, on(s * 0.18, 0.095, 0), { rot: [0, s * 0.35, Math.PI / 2 - s * 0.14] });
  }
  k.ball(shade(skin, -0.02), 0.042, on(0, -0.095, 0.01), [1, 0.85, 0.9]);
  if (mouth) k.add(new THREE.TorusGeometry(0.075, 0.014, 10, 28, Math.PI * 0.8), shade(skin, -0.34), on(0, -0.165, -0.004), { rot: [-0.32, 0, Math.PI * 1.1] });
}

function hairFor(k: Kit, f: FigureSpec, hy: number, R: number) {
  const h = f.hair!;
  const cap = (r = R * 1.07, dy = 0.075, dz = -0.085) => k.ball(h, r, [0, hy + dy, dz], [1.0, 0.99, 1.0]);
  switch (f.hairStyle) {
    case "bald":
      return;
    case "short":
      cap();
      k.ball(h, 0.2, [-0.14, hy + 0.4, 0.27], [1.35, 0.62, 0.85], { rot: [0.5, 0.2, 0.28] });
      k.ball(h, 0.17, [0.14, hy + 0.42, 0.25], [1.25, 0.6, 0.85], { rot: [0.5, -0.2, -0.22] });
      k.ball(h, 0.14, [0.02, hy + 0.53, 0.1], [1.5, 0.7, 1.2], { rot: [0, 0, 0.2] });
      return;
    case "long":
      cap();
      k.lathe(h, [[0.36, 0.42], [0.54, 0.2], [0.56, -0.1], [0.53, -0.36], [0.42, -0.5], [0.01, -0.52]], [0, hy - 0.06, -0.17], [1, 1, 0.72]);
      k.ball(h, 0.24, [-0.2, hy + 0.36, 0.23], [1.15, 0.6, 0.72], { rot: [0.5, 0.35, 0.62] });
      k.ball(h, 0.24, [0.2, hy + 0.36, 0.23], [1.15, 0.6, 0.72], { rot: [0.5, -0.35, -0.62] });
      return;
    case "bun":
      cap();
      k.ball(h, 0.23, [0, hy + 0.66, -0.12], [1, 0.88, 1]);
      k.add(new THREE.TorusGeometry(0.15, 0.035, 12, 32), f.top ?? "#fff", [0, hy + 0.53, -0.1], { rot: [Math.PI / 2 - 0.12, 0, 0] });
      k.ball(h, 0.25, [-0.17, hy + 0.38, 0.22], [1.15, 0.52, 0.72], { rot: [0.5, 0.3, 0.45] });
      k.ball(h, 0.25, [0.17, hy + 0.38, 0.22], [1.15, 0.52, 0.72], { rot: [0.5, -0.3, -0.45] });
      return;
    case "curly": {
      cap(R * 1.04);
      // Rovnomerne rozložené kučery po hornej a zadnej časti hlavy
      const n = 92;
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 1.55;
        const a = i * 2.39996;
        const rr = Math.sqrt(Math.max(0, 1 - y * y));
        const x = Math.cos(a) * rr;
        const z = Math.sin(a) * rr;
        if (z > 0.3 && y < 0.62) continue;
        k.ball(h, 0.118, [x * R * 1.08, hy + 0.06 + y * R * 1.04, z * R * 1.06 - 0.05]);
      }
      return;
    }
  }
}

function person(f0: FigureSpec): THREE.Group {
  const f: Required<Pick<FigureSpec, "skin" | "hair" | "top" | "bottom" | "shoes">> & FigureSpec = {
    ...f0,
    skin: f0.skin ?? "#e9b996",
    hair: f0.hair ?? "#5a3423",
    top: f0.top ?? "#b3264a",
    bottom: f0.bottom ?? "#2f4a5e",
    shoes: f0.shoes ?? "#f4f1ea",
  };
  const k = new Kit();
  const out = f.outfit ?? "tee";
  const skirt = out === "dress" || out === "wedding";
  const R = 0.5;
  const hy = 1.5;
  const suit = out === "suit";
  const armour = "#aeb6b8";
  const legC = out === "knight" ? armour : skirt ? f.skin : f.bottom;
  const topC = out === "knight" ? armour : f.top;

  for (const s of [-1, 1]) {
    k.limb(legC, [s * 0.145, 0.17, 0], [s * 0.135, 0.44, 0], 0.118);
    k.ball(suit ? "#2a2322" : f.shoes, 0.15, [s * 0.155, 0.1, 0.055], [0.92, 0.68, 1.34]);
    k.add(new THREE.CylinderGeometry(0.135, 0.14, 0.035, 32), suit ? "#1b1717" : shade(f.shoes, -0.22), [s * 0.155, 0.018, 0.055], { scale: [1, 1, 1.42] });
  }

  // Trup
  if (skirt) {
    const long = out === "wedding";
    k.lathe(f.top, long
      ? [[0.56, 0.02], [0.52, 0.16], [0.38, 0.42], [0.25, 0.64], [0.265, 0.82], [0.2, 0.98], [0.05, 1.03]]
      : [[0.43, 0.3], [0.4, 0.36], [0.31, 0.5], [0.24, 0.65], [0.265, 0.82], [0.2, 0.98], [0.05, 1.03]], [0, 0, 0], [1, 1, 0.88]);
    k.add(new THREE.TorusGeometry(0.248, 0.026, 12, 48), long ? shade(f.top, -0.1) : shade(f.top, -0.16), [0, 0.655, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 0.88, 1] });
  } else {
    k.lathe(f.bottom, [[0.02, 0.36], [0.2, 0.37], [0.275, 0.45], [0.285, 0.56], [0.27, 0.6]], [0, 0, 0], [1, 1, 0.84]);
    k.lathe(topC, [[0.285, 0.52], [0.305, 0.56], [0.295, 0.7], [0.285, 0.84], [0.215, 0.98], [0.05, 1.03]], [0, 0, 0], [1, 1, 0.84]);
  }
  k.limb(f.skin, [0, 0.95, 0], [0, 1.06, 0], 0.11);

  // Ruky
  const arm = (s: number, up: boolean, hip: boolean) => {
    const hold = out === "wedding";
    const sh: V3 = [s * 0.245, 0.88, 0];
    const el: V3 = up ? [s * 0.47, 0.86, 0.04] : hip ? [s * 0.48, 0.72, -0.02] : hold ? [s * 0.37, 0.7, 0.1] : [s * 0.36, 0.69, 0.05];
    const ha: V3 = up ? [s * 0.6, 1.1, 0.1] : hip ? [s * 0.3, 0.55, 0.14] : hold ? [s * 0.13, 0.55, 0.34] : [s * 0.385, 0.49, 0.13];
    const shortSleeve = out === "tee" || out === "dress";
    k.limb(topC, sh, el, 0.092);
    k.limb(shortSleeve ? f.skin : topC, el, ha, shortSleeve ? 0.072 : 0.085);
    const dir = new THREE.Vector3(...ha).sub(new THREE.Vector3(...el)).normalize().multiplyScalar(0.07);
    k.ball(out === "knight" ? shade(armour, -0.12) : f.skin, 0.098, [ha[0] + dir.x, ha[1] + dir.y, ha[2] + dir.z], [1, 1.05, 0.9]);
    return ha;
  };
  const pose = f.pose ?? "stand";
  arm(-1, false, pose === "hips");
  const right = arm(1, pose === "wave", pose === "hips");

  // Detaily oblečenia
  if (suit) {
    k.ball("#fbfaf6", 0.15, [0, 0.83, 0.2], [0.55, 1.05, 0.4], { rot: [-0.14, 0, 0] });
    k.ball("#b3264a", 0.05, [-0.055, 0.945, 0.24], [1.2, 0.8, 0.6], { rot: [0, 0, -0.3] });
    k.ball("#b3264a", 0.05, [0.055, 0.945, 0.24], [1.2, 0.8, 0.6], { rot: [0, 0, 0.3] });
    k.ball("#8d1c39", 0.026, [0, 0.945, 0.265]);
    for (const y of [0.64, 0.57]) k.ball(INK, 0.018, [0, y, 0.25]);
  } else if (out === "tee") {
    k.add(new THREE.TorusGeometry(0.128, 0.026, 12, 40), shade(f.top, -0.09), [0, 0.995, 0.005], { rot: [Math.PI / 2, 0, 0] });
  } else if (out === "wedding") {
    // Kytica
    const bx = 0, by = 0.66, bz = 0.43;
    k.add(new THREE.ConeGeometry(0.075, 0.22, 24), "#5f8b62", [bx, by - 0.09, bz], { rot: [Math.PI, 0, 0] });
    const cols = ["#b3264a", "#f2c9cf", "#ffffff", "#e58a9d", "#f2c9cf", "#b3264a", "#ffffff"];
    cols.forEach((c, i) => {
      const a = (i / 6) * Math.PI * 2;
      const r = i === 6 ? 0 : 0.085;
      k.ball(c, 0.062, [bx + Math.cos(a) * r, by + 0.05 + (i === 6 ? 0.05 : 0), bz + Math.sin(a) * r * 0.8]);
    });
  } else if (out === "knight") {
    const cape = f.accent ?? "#b3264a";
    k.lathe(cape, [[0.5, 0.05], [0.46, 0.3], [0.38, 0.65], [0.27, 0.96]], [0, 0, -0.1], [1, 1, 0.6]).geometry = new THREE.LatheGeometry(
      new THREE.SplineCurve([new THREE.Vector2(0.52, 0.05), new THREE.Vector2(0.47, 0.3), new THREE.Vector2(0.39, 0.65), new THREE.Vector2(0.26, 0.97)]).getPoints(30), 40, Math.PI * 0.55, Math.PI * 0.9);
    k.add(new THREE.TorusGeometry(0.29, 0.035, 12, 48), "#6b4a2f", [0, 0.56, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 0.84, 1] });
    k.add(new THREE.BoxGeometry(0.1, 0.085, 0.04), "#d9a441", [0, 0.56, 0.255]);
    for (const s of [-1, 1]) k.ball(shade(armour, 0.06), 0.135, [s * 0.275, 0.92, 0], [1.05, 0.8, 1]);
    // Meč v zdvihnutej ruke
    const g = new THREE.Group();
    g.position.set(right[0] + 0.03, right[1] + 0.06, right[2] + 0.04);
    g.rotation.set(0.12, 0, -0.2);
    k.group.add(g);
    k.add(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 16), "#6b4a2f", [0, 0, 0], { to: g });
    k.add(new THREE.CapsuleGeometry(0.028, 0.2, 8, 16), "#d9a441", [0, 0.12, 0], { rot: [0, 0, Math.PI / 2], to: g });
    k.add(new THREE.BoxGeometry(0.075, 0.62, 0.028), "#e4e8e8", [0, 0.44, 0], { to: g });
    k.add(new THREE.ConeGeometry(0.053, 0.1, 4), "#e4e8e8", [0, 0.8, 0], { rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.4], to: g });
    k.ball("#d9a441", 0.038, [0, -0.12, 0], [1, 1, 1], { to: g });
  }

  // Hlava
  k.ball(f.skin, R, [0, hy, 0], [1, 0.97, 0.96]);
  for (const s of [-1, 1]) k.ball(f.skin, 0.095, [s * 0.495, hy - 0.06, 0], [0.55, 1, 0.8]);
  hairFor(k, f, hy, R);
  face(k, [0, hy, 0], R, f.skin, f.hairStyle === "bald" && !f.beard ? shade(f.skin, -0.3) : shade(f.hair, -0.03), true);
  if (f.beard) {
    k.ball(f.hair, 0.4, [0, hy - 0.2, 0.09], [0.98, 0.78, 0.98]);
    k.ball(f.hair, 0.08, [-0.07, hy - 0.135, 0.475], [1.25, 0.5, 0.5], { rot: [0, 0, 0.2] });
    k.ball(f.hair, 0.08, [0.07, hy - 0.135, 0.475], [1.25, 0.5, 0.5], { rot: [0, 0, -0.2] });
  }
  if (f.glasses) {
    for (const s of [-1, 1]) {
      k.add(new THREE.TorusGeometry(0.115, 0.018, 12, 40), INK, [s * 0.178, hy - 0.025, 0.478], { rot: [0, s * 0.3, 0], rough: 0.35 });
      k.limb(INK, [s * 0.29, hy - 0.01, 0.43], [s * 0.48, hy - 0.02, 0.06], 0.014);
    }
    k.limb(INK, [-0.06, hy - 0.01, 0.505], [0.06, hy - 0.01, 0.505], 0.015);
  }
  if (out === "wedding") {
    const veil = k.add(new THREE.LatheGeometry(new THREE.SplineCurve([
      new THREE.Vector2(0.06, 0.62), new THREE.Vector2(0.4, 0.45), new THREE.Vector2(0.6, 0.05), new THREE.Vector2(0.66, -0.5), new THREE.Vector2(0.72, -0.85),
    ]).getPoints(30), 40, Math.PI * 0.62, Math.PI * 0.76), "#ffffff", [0, hy, -0.06], { scale: [0.98, 1, 0.92] });
    veil.receiveShadow = true;
    for (let i = -3; i <= 3; i++) k.ball(i % 2 ? "#f2c9cf" : "#ffffff", 0.052, [i * 0.095, hy + 0.55 - Math.abs(i) * 0.035, 0.1 - Math.abs(i) * 0.01]);
  }
  if (out === "knight") {
    k.add(new THREE.TorusGeometry(0.525, 0.034, 12, 64), "#d9a441", [0, hy + 0.27, -0.01], { rot: [Math.PI / 2 - 0.1, 0, 0], rough: 0.35 });
    k.ball("#b3264a", 0.055, [0, hy + 0.325, 0.53], [0.8, 1.1, 0.5], { rough: 0.25 });
  }
  return k.group;
}

function pet(f: FigureSpec): THREE.Group {
  const k = new Kit();
  const cat = f.kind === "cat";
  const c = f.top ?? "#c98a4b";
  const w = f.accent ?? "#fbf4e8";
  // Sediace telo
  k.lathe(c, [[0.02, 0.02], [0.34, 0.05], [0.4, 0.22], [0.33, 0.5], [0.25, 0.74], [0.16, 0.9], [0.02, 0.95]], [0, 0, -0.06], [1, 1, 1.02]);
  k.ball(w, 0.23, [0, 0.5, 0.13], [0.86, 1.35, 0.72]);
  for (const s of [-1, 1]) {
    k.ball(c, 0.21, [s * 0.28, 0.2, 0.02], [0.8, 0.95, 1.2]);
    k.ball(w, 0.1, [s * 0.3, 0.065, 0.29], [0.95, 0.62, 1.4]);
    k.limb(c, [s * 0.14, 0.5, 0.2], [s * 0.135, 0.14, 0.3], 0.085);
    k.ball(w, 0.1, [s * 0.135, 0.065, 0.35], [0.95, 0.65, 1.25]);
  }
  const tail = new THREE.CatmullRomCurve3((cat
    ? [[0.1, 0.12, -0.38], [0.42, 0.1, -0.36], [0.6, 0.22, -0.18], [0.62, 0.46, -0.1], [0.52, 0.6, -0.12]]
    : [[0, 0.16, -0.4], [0.12, 0.26, -0.58], [0.26, 0.48, -0.6], [0.3, 0.66, -0.5]]).map((p) => new THREE.Vector3(...(p as V3))));
  k.add(new THREE.TubeGeometry(tail, 40, cat ? 0.06 : 0.075, 16), c, [0, 0, 0]);
  const tip = tail.getPoint(1);
  k.ball(w, cat ? 0.066 : 0.085, [tip.x, tip.y, tip.z]);

  const hy = 1.17;
  const R = 0.42;
  k.ball(c, R, [0, hy, 0.06], [1.04, 0.94, 0.94]);
  if (!cat) k.ball(w, 0.2, [0, hy + 0.2, 0.32], [0.5, 1.1, 0.55]);
  // Papuľa
  const mz = 0.06 + R * 0.86;
  if (cat) {
    for (const s of [-1, 1]) k.ball(w, 0.105, [s * 0.07, hy - 0.14, mz + 0.015], [1, 0.78, 0.7]);
    k.ball("#e58a9d", 0.04, [0, hy - 0.075, mz + 0.085], [1.15, 0.75, 0.7]);
    for (const s of [-1, 1]) for (const d of [0, 1]) k.limb("#f6f3ec", [s * 0.14, hy - 0.13 - d * 0.045, mz + 0.05], [s * 0.36, hy - 0.1 - d * 0.075, mz - 0.03], 0.008);
  } else {
    k.ball(w, 0.2, [0, hy - 0.13, mz + 0.02], [1.02, 0.74, 0.95]);
    k.ball(INK, 0.07, [0, hy - 0.055, mz + 0.185], [1.25, 0.82, 0.8], { rough: 0.22 });
    k.ball("#e0647d", 0.07, [0, hy - 0.265, mz + 0.11], [0.85, 0.95, 0.42]);
    k.add(new THREE.TorusGeometry(0.255, 0.04, 14, 48), "#b3264a", [0, hy - 0.33, 0.02], { rot: [Math.PI / 2 + 0.14, 0, 0] });
    k.add(new THREE.CylinderGeometry(0.062, 0.062, 0.025, 28), "#d9a441", [0, hy - 0.44, 0.295], { rot: [Math.PI / 2 - 0.2, 0, 0], rough: 0.35 });
  }
  for (const s of [-1, 1]) {
    k.ball(cat ? "#7fae5f" : INK, cat ? 0.075 : 0.06, [s * 0.17, hy + 0.05, mz + 0.0], [0.95, 1.15, 0.55], { rough: 0.22 });
    if (cat) k.ball(INK, 0.045, [s * 0.168, hy + 0.05, mz + 0.027], [0.6, 1.35, 0.5], { rough: 0.22 });
    k.ball("#ffffff", 0.017, [s * 0.17 + 0.018, hy + 0.085, mz + 0.038]);
    if (cat) {
      k.add(new THREE.ConeGeometry(0.16, 0.3, 28), c, [s * 0.255, hy + 0.41, 0.03], { rot: [0, 0, -s * 0.34], scale: [1, 1, 0.55] });
      k.add(new THREE.ConeGeometry(0.095, 0.2, 28), "#e9a7b3", [s * 0.25, hy + 0.385, 0.085], { rot: [0, 0, -s * 0.34], scale: [1, 1, 0.4] });
    } else {
      k.ball(shade(c, -0.13), 0.17, [s * 0.415, hy + 0.03, 0.04], [0.5, 1.5, 0.85], { rot: [0.1, 0, s * 0.2] });
    }
  }
  if (cat) for (const x of [-0.09, 0, 0.09]) k.ball(shade(c, -0.16), 0.05, [x, hy + 0.3 - Math.abs(x) * 0.25, 0.31], [0.45, 1.5, 0.6], { rot: [-0.7, 0, 0] });
  return k.group;
}

/** Príšerka podľa detskej kresby: zámerne krivá a nerovnaká */
function monster(f: FigureSpec): THREE.Group {
  const k = new Kit();
  const c = f.top ?? "#4d9a8b";
  const a = f.accent ?? "#f0b63d";
  k.lathe(c, [[0.02, 0.3], [0.36, 0.33], [0.5, 0.62], [0.46, 1.02], [0.36, 1.36], [0.22, 1.56], [0.02, 1.62]], [0, 0, 0], [1.08, 1, 0.82]);
  k.ball(a, 0.3, [0.02, 0.7, 0.27], [0.98, 0.92, 0.6]);
  for (const [x, l] of [[-0.24, 0.02], [0.2, 0.0]] as const) {
    k.limb(c, [x, 0.42, 0], [x * 1.12, 0.14 + l, 0.02], 0.09);
    k.ball(a, 0.14, [x * 1.18, 0.08, 0.09], [1, 0.58, 1.4]);
  }
  // Nerovnaké ruky
  k.limb(c, [-0.46, 0.92, 0], [-0.78, 1.3, 0.06], 0.07);
  k.limb(c, [0.48, 0.86, 0], [0.74, 0.58, 0.1], 0.085);
  for (const [bx, by, bz, d] of [[-0.8, 1.35, 0.06, 1], [0.77, 0.53, 0.11, -1]] as const) for (const i of [-1, 0, 1]) k.limb(a, [bx, by, bz], [bx + i * 0.085, by + d * 0.11, bz + 0.02], 0.03);
  // Tri oči na stopkách rôznej dĺžky
  const eyes: [number, number, number][] = [[-0.25, 1.86, 0.13], [0.03, 2.04, 0.17], [0.31, 1.78, 0.11]];
  eyes.forEach(([x, y, r]) => {
    k.limb(c, [x * 0.6, 1.45, 0.02], [x, y - r * 0.6, 0.04], 0.042);
    k.ball("#ffffff", r, [x, y, 0.06], [1, 1, 0.95], { rough: 0.35 });
    k.ball(INK, r * 0.46, [x + 0.015, y - 0.01, 0.06 + r * 0.76], [1, 1, 0.55], { rough: 0.22 });
  });
  // Ústa so zubami
  k.ball("#7a1a35", 0.2, [0, 1.15, 0.33], [1.25, 0.6, 0.35], { rot: [-0.18, 0, 0] });
  for (const [x, h] of [[-0.15, 0.1], [-0.03, 0.075], [0.12, 0.11]] as const) k.add(new THREE.ConeGeometry(0.042, h, 4), "#fffdf6", [x, 1.2, 0.392], { rot: [Math.PI + 0.1, 0.7, 0] });
  for (const [x, y, z, r] of [[-0.34, 0.98, 0.27, 0.05], [0.35, 1.05, 0.25, 0.06], [-0.2, 1.4, 0.23, 0.04], [0.42, 0.72, 0.24, 0.045]] as const) k.ball(a, r, [x, y, z], [1, 1, 0.6]);
  return k.group;
}

/** Firemný maskot: domček */
function house(f: FigureSpec): THREE.Group {
  const k = new Kit();
  const wall = f.top ?? "#f4e6c8";
  const roof = f.accent ?? "#b3264a";
  const rounded = (w: number, h: number, d: number, r: number) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 8, curveSegments: 16 });
    g.translate(0, 0, -(d - 0.1) / 2);
    return g;
  };
  k.add(rounded(0.9, 0.86, 0.72, 0.1), wall, [0, 0.88, 0]);
  const tri = new THREE.Shape();
  tri.moveTo(-0.7, 0); tri.quadraticCurveTo(-0.74, 0.07, -0.66, 0.12); tri.lineTo(-0.08, 0.62); tri.quadraticCurveTo(0, 0.68, 0.08, 0.62); tri.lineTo(0.66, 0.12); tri.quadraticCurveTo(0.74, 0.07, 0.7, 0); tri.closePath();
  const rg = new THREE.ExtrudeGeometry(tri, { depth: 0.82, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 8, curveSegments: 16 });
  rg.translate(0, 0, -0.41);
  k.add(rg, roof, [0, 1.32, 0]);
  k.add(rounded(0.2, 0.42, 0.22, 0.03), wall, [0.36, 1.82, -0.08]);
  k.add(rounded(0.24, 0.05, 0.27, 0.02), roof, [0.36, 2.06, -0.08]);
  const z = 0.4;
  for (const s of [-1, 1]) {
    k.ball("#ffffff", 0.115, [s * 0.2, 1.03, z - 0.02], [1, 1.12, 0.42], { rough: 0.35 });
    k.ball(INK, 0.058, [s * 0.185, 1.02, z + 0.025], [1, 1.12, 0.5], { rough: 0.22 });
    k.ball("#ffffff", 0.018, [s * 0.185 + 0.02, 1.05, z + 0.05]);
    k.ball("#e9a59b", 0.065, [s * 0.34, 0.86, z - 0.015], [1.1, 0.75, 0.35]);
    k.limb("#3d5a52", [s * 0.2, 0.42, 0], [s * 0.2, 0.17, 0], 0.075);
    k.ball(roof, 0.14, [s * 0.21, 0.085, 0.06], [0.95, 0.62, 1.4]);
  }
  k.add(new THREE.TorusGeometry(0.13, 0.024, 12, 36, Math.PI), INK, [0, 0.84, z + 0.012], { rot: [0, 0, Math.PI] });
  k.limb("#3d5a52", [-0.48, 0.92, 0], [-0.7, 0.68, 0.1], 0.062);
  k.ball("#ffffff", 0.1, [-0.73, 0.63, 0.12]);
  k.limb("#3d5a52", [0.48, 0.94, 0], [0.72, 1.16, 0.08], 0.062);
  k.ball("#ffffff", 0.1, [0.75, 1.22, 0.09]);
  k.limb("#ffffff", [0.75, 1.24, 0.09], [0.75, 1.38, 0.09], 0.036); // palec hore
  return k.group;
}

export function buildFigure(f: FigureSpec): THREE.Group {
  switch (f.kind) {
    case "person": return person(f);
    case "dog":
    case "cat": return pet(f);
    case "monster": return monster(f);
    case "house": return house(f);
  }
}

function labelTexture(text: string, bg: string, ink: string, length = 1.12) {
  const W = Math.round((1024 * length) / 1.12);
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = 128;
  const c = cv.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, W, 128);
  c.fillStyle = ink;
  let size = 84;
  const font = () => (c.font = `800 ${size}px "Nunito Variable", sans-serif`);
  font();
  while (c.measureText(text).width > W * 0.92 && size > 30) { size -= 4; font(); }
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, W / 2, 70);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const BASE_H = 0.16;

export function buildScene(s: SceneSpec, model?: THREE.Object3D): THREE.Group {
  const root = new THREE.Group();
  const n = model ? 1 : s.figures.length;
  const gap = n > 1 ? 1.06 : 0;
  let R = n > 1 ? 0.98 : 0.74;
  let sx = n > 1 ? 1.22 : 1;
  if (model) {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const k = Math.min(2.05 / size.y, 1.9 / Math.max(size.x, size.z));
    const holder = new THREE.Group();
    // Podstavec sa riadi tým, čím sa figúrka dotýka zeme, nie zdvihnutou rukou
    model.updateMatrixWorld(true);
    const foot = new THREE.Box3();
    const v = new THREE.Vector3();
    model.traverse((o) => {
      const p = (o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry.getAttribute("position");
      if (p) for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y < box.min.y + size.y * 0.07) foot.expandByPoint(v);
    });
    const fs = foot.getSize(new THREE.Vector3()).multiplyScalar(k);
    const mid = foot.getCenter(new THREE.Vector3());
    R = THREE.MathUtils.clamp(Math.max(fs.z * 0.62, fs.x * 0.5) + 0.13, 0.46, 0.98);
    sx = THREE.MathUtils.clamp((fs.x * 0.56 + 0.13) / R, 1, 1.3);
    if (sx > 1.02) R = THREE.MathUtils.clamp(R, 0.46, (fs.x * 0.56 + 0.13) / sx);
    model.scale.multiplyScalar(k);
    model.position.set(-mid.x * k, -box.min.y * k, -mid.z * k);
    holder.add(model);
    root.add(holder);
  } else s.figures.forEach((f, i) => {
    const g = buildFigure(f);
    g.position.x = (i - (n - 1) / 2) * gap;
    if (n > 1) g.rotation.y = i === 0 ? 0.16 : -0.16;
    root.add(g);
  });
  if (s.baseText !== undefined) {
    root.children.forEach((c) => (c.position.y = BASE_H));
    const color = s.baseColor ?? "#16213a";
    const geo = new THREE.LatheGeometry([[0, 0], [R, 0], [R + 0.02, 0.02], [R + 0.02, BASE_H - 0.03], [R, BASE_H - 0.005], [R - 0.02, BASE_H], [0, BASE_H]].map((p) => new THREE.Vector2(...(p as [number, number]))), 96);
    const base = new THREE.Mesh(geo, plastic(color));
    base.scale.set(sx, 1, 1);
    base.receiveShadow = base.castShadow = true;
    root.add(base);
    if (s.baseText) {
      const arc = Math.min(1.12 / R, 2.3);
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(R + 0.026, R + 0.026, BASE_H - 0.045, 48, 1, true, -arc / 2, arc),
        new THREE.MeshStandardMaterial({ map: labelTexture(s.baseText, color, "#f7f3ea", arc * R), roughness: 0.6 }),
      );
      plate.position.y = BASE_H / 2 - 0.005;
      plate.scale.set(sx, 1, 1);
      root.add(plate);
    }
  }
  root.userData.base = [R, sx];
  return root;
}

export function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    for (const mat of [m.material].flat() as THREE.MeshStandardMaterial[]) {
      mat.map?.dispose();
      mat.dispose();
    }
  });
}
