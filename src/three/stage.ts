import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildScene, disposeGroup } from "./figures";
import type { SceneSpec } from "./spec";

export interface StageOptions {
  /** Tlačová hlava a rast po vrstvách pri prvom zobrazení */
  printIntro?: boolean;
  interactive?: boolean;
  preserve?: boolean;
  yaw?: number;
}

function contactShadow() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 40, 128, 128, 126);
  g.addColorStop(0, "rgba(15,23,41,.42)");
  g.addColorStop(0.62, "rgba(15,23,41,.3)");
  g.addColorStop(0.8, "rgba(15,23,41,.14)");
  g.addColorStop(1, "rgba(15,23,41,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(cv);
}

/** Jedna scéna s figúrkou. Kreslí len vtedy, keď sa niečo mení. */
export class FigureStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  private pivot = new THREE.Group();
  private model?: THREE.Group;
  private clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
  private nozzle = new THREE.Group();
  private floor!: THREE.Mesh;
  private height = 2.2;
  private width = 1.6;
  private print = 1;
  private yaw: number;
  private spin = 0;
  private raf = 0;
  private last = 0;
  private visible = true;
  private cleanups: (() => void)[] = [];
  onPrinted?: () => void;

  constructor(private canvas: HTMLCanvasElement, opt: StageOptions = {}) {
    this.yaw = opt.yaw ?? -0.32;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: opt.preserve });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.localClippingEnabled = true;

    const pm = new THREE.PMREMGenerator(this.renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = env.texture;
    this.scene.environmentIntensity = 0.5;
    pm.dispose();
    this.cleanups.push(() => env.dispose());

    const key = new THREE.DirectionalLight("#fff6ea", 2.3);
    key.position.set(-2.2, 5.4, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.8, bottom: -1.2, near: 1, far: 12 });
    const rim = new THREE.DirectionalLight("#dfeaff", 1.1);
    rim.position.set(3, 3, -3.4);
    this.scene.add(key, rim);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 2.05), new THREE.MeshBasicMaterial({ map: contactShadow(), transparent: true, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    this.floor = floor;
    this.scene.add(floor, this.pivot);
    this.buildNozzle();
    if (opt.interactive) this.bindDrag();
  }

  private buildNozzle() {
    const brass = new THREE.MeshStandardMaterial({ color: "#c79a4a", roughness: 0.3, metalness: 0.75 });
    const steel = new THREE.MeshStandardMaterial({ color: "#c9cecd", roughness: 0.4, metalness: 0.5 });
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.018, 0.11, 32), brass);
    tip.position.y = 0.055;
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 6), brass);
    hex.position.y = 0.145;
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.26), steel);
    block.position.y = 0.265;
    this.nozzle.add(tip, hex, block);
    this.nozzle.visible = false;
    this.scene.add(this.nozzle);
  }

  private ticket = 0;
  private glb?: { url: string; scene: THREE.Group };

  /** Model z generátora sa najprv stiahne, vlastné figúrky sa postavia hneď */
  async setSpec(spec: SceneSpec, print = false) {
    const mine = ++this.ticket;
    if (!spec.glb) return this.show(spec, print);
    if (this.glb?.url !== spec.glb) {
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const scene = (await new GLTFLoader().loadAsync(spec.glb)).scene;
      if (mine !== this.ticket) return;
      this.glb = { url: spec.glb, scene };
    }
    const copy = this.glb.scene.clone(true);
    copy.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    this.show(spec, print, copy);
  }

  private show(spec: SceneSpec, print: boolean, glb?: THREE.Object3D) {
    if (this.model) {
      this.pivot.remove(this.model);
      disposeGroup(this.model);
    }
    this.model = buildScene(spec, glb);
    const box = new THREE.Box3().setFromObject(this.model);
    this.height = box.max.y;
    this.width = Math.max(box.max.x, -box.min.x, box.max.z * 0.9, -box.min.z * 0.9) * 2;
    const [R, sx] = this.model.userData.base as [number, number];
    this.floor.scale.set((R * sx) / 0.74, R / 0.74, 1);
    this.floor.visible = spec.baseText !== undefined;
    this.model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) for (const mat of [m.material].flat()) mat.clippingPlanes = [this.clip];
    });
    this.pivot.add(this.model);
    this.frame();
    this.setPrint(print ? 0 : 1);
    this.request();
  }

  /** 0 = prázdna platňa, 1 = hotová figúrka */
  setPrint(p: number) {
    this.print = THREE.MathUtils.clamp(p, 0, 1);
    this.clip.constant = this.print >= 1 ? 100 : this.print * (this.height + 0.02);
    this.request();
  }

  private frame() {
    const h = Math.max(this.height, 1.9);
    const aspect = this.camera.aspect || 1;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const byH = (h * 1.13) / (2 * half);
    const byW = (Math.max(this.width, 1.3) * 1.12) / (2 * half * aspect);
    const d = Math.max(byH, byW) + 0.55;
    this.camera.position.set(0, h * 0.5 + d * 0.13, d);
    this.camera.lookAt(0, h * 0.485, 0);
  }

  resize(w: number, h: number, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
    if (!w || !h) return;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.frame();
    this.request();
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.request();
  }

  setYaw(y: number) {
    this.yaw = y;
    this.request();
  }

  private bindDrag() {
    let x0: number | null = null;
    const down = (e: PointerEvent) => { x0 = e.clientX; this.spin = 0; this.canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (x0 === null) return;
      const d = (e.clientX - x0) * 0.011;
      x0 = e.clientX;
      this.yaw += d;
      this.spin = d;
      this.request();
    };
    const up = () => { x0 = null; this.request(); };
    const keyd = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") this.yaw -= 0.2;
      else if (e.key === "ArrowRight") this.yaw += 0.2;
      else return;
      e.preventDefault();
      this.request();
    };
    const c = this.canvas;
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("keydown", keyd);
    this.cleanups.push(() => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("keydown", keyd);
    });
  }

  request() {
    if (!this.raf && this.visible) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (t: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    if (this.print < 1) {
      const p = this.print + dt / 5.2;
      this.setPrint(p);
      if (p >= 1) this.onPrinted?.();
    }
    if (Math.abs(this.spin) > 0.0004) {
      this.yaw += this.spin;
      this.spin *= 0.93;
      this.request();
    }
    this.draw(t);
  };

  draw(t = 0) {
    this.pivot.rotation.y = this.yaw;
    const printing = this.print < 1;
    this.nozzle.visible = printing;
    if (printing) {
      const y = this.clip.constant;
      const a = t * 0.0062;
      const r = 0.24 + 0.12 * Math.sin(t * 0.0021);
      this.nozzle.position.set(Math.cos(a) * r * 1.35, y + 0.005, Math.sin(a) * r);
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** Obrázok aktuálneho pohľadu */
  snapshot(type = "image/webp") {
    this.draw(0);
    return this.canvas.toDataURL(type, 0.9);
  }

  dispose() {
    this.ticket++;
    this.visible = false;
    cancelAnimationFrame(this.raf);
    this.cleanups.forEach((f) => f());
    if (this.model) disposeGroup(this.model);
    this.renderer.dispose();
  }
}
