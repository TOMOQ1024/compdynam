import {
  Camera, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from "three";
import { defaults } from "./settings";
import type { RenderMode } from "./settings";
import { compileDynamics, vertexShader } from "./shader";
import type { DynamicsProgram } from "./shader";
import { defaultViewport, moveViewport } from "./viewport";
import type { Point, Viewport } from "./viewport";

const defaultProgram = compileDynamics(defaults.functionLatex, defaults.initialValueLatex);

export class DynamicsRenderer {
  private readonly renderer = new WebGLRenderer();
  private readonly scene = new Scene();
  private readonly camera = new Camera();
  private readonly geometry = new PlaneGeometry(2, 2);
  private readonly listeners = new AbortController();
  private readonly resizeObserver: ResizeObserver;
  private readonly pointers = new Map<number, Point>();
  private readonly uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new Vector2() },
    uOrigin: { value: new Vector2() },
    uRadius: { value: defaultViewport.radius },
    uRenderMode: { value: defaults.renderMode },
    uIterations: { value: defaults.iterations },
  };
  private readonly material = new ShaderMaterial({
    uniforms: this.uniforms,
    vertexShader,
    fragmentShader: defaultProgram.fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  private frame: number | undefined;
  private usesTime = false;
  private viewport: Viewport;

  constructor(private readonly container: HTMLDivElement, viewport: Viewport) {
    this.viewport = viewport;
    const mesh = new Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);

    const canvas = this.renderer.domElement;
    canvas.className = "block size-full";
    container.append(canvas);
    const { signal } = this.listeners;
    canvas.addEventListener("pointerdown", this.pointerDown, { signal });
    canvas.addEventListener("pointermove", this.pointerMove, { signal });
    canvas.addEventListener("lostpointercapture", this.pointerEnd, { signal });
    canvas.addEventListener("pointerup", this.pointerEnd, { signal });
    canvas.addEventListener("pointercancel", this.pointerEnd, { signal });
    canvas.addEventListener("wheel", this.wheel, { passive: false, signal });
    canvas.addEventListener("webglcontextrestored", this.requestFrame, { signal });
    window.addEventListener("blur", this.clearPointers, { signal });

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(container);
    this.resize();
  }

  getViewport(): Viewport {
    return this.viewport;
  }

  resetViewport() {
    this.viewport = defaultViewport;
    this.requestFrame();
  }

  update(program: DynamicsProgram | null, iterations: number, renderMode: RenderMode) {
    if (program && program.fragmentShader !== this.material.fragmentShader) {
      this.material.fragmentShader = program.fragmentShader;
      this.material.needsUpdate = true;
      this.usesTime = program.usesTime;
    }
    this.uniforms.uIterations.value = iterations;
    this.uniforms.uRenderMode.value = renderMode;
    this.requestFrame();
  }

  private requestFrame = () => {
    if (this.frame === undefined) this.frame = requestAnimationFrame(this.draw);
  };

  private draw = (timestamp: number) => {
    this.frame = undefined;
    if (this.renderer.getContext().isContextLost()) return;
    const { origin, radius } = this.viewport;
    this.uniforms.uOrigin.value.set(origin.x, origin.y);
    this.uniforms.uRadius.value = radius;
    this.uniforms.uTime.value = timestamp * 0.001;
    this.renderer.render(this.scene, this.camera);
    if (this.usesTime) this.requestFrame();
  };

  private resize = () => {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const resolution = this.uniforms.uResolution.value;
    if (width === resolution.x && height === resolution.y) return;
    resolution.set(width, height);
    this.renderer.setSize(width, height, false);
    this.requestFrame();
  };

  private pointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || this.pointers.size >= 2) return;
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };

  private pointerEnd = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
  };

  private clearPointers = () => {
    const canvas = this.renderer.domElement;
    for (const id of this.pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    this.pointers.clear();
  };

  private pointerMove = (event: PointerEvent) => {
    const before = this.pointers.get(event.pointerId);
    if (!before) return;
    if (event.pointerType === "mouse" && !(event.buttons & 1)) {
      this.clearPointers();
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const after = { x: event.clientX, y: event.clientY };
    let from = toViewportPoint(before, rect);
    let to = toViewportPoint(after, rect);
    let zoom = 1;

    for (const [id, pointer] of this.pointers) {
      if (id === event.pointerId) continue;
      const other = toViewportPoint(pointer, rect);
      const beforeDistance = Math.hypot(from.x - other.x, from.y - other.y);
      const afterDistance = Math.hypot(to.x - other.x, to.y - other.y);
      if (beforeDistance > 1e-10 && afterDistance > 1e-10) zoom = beforeDistance / afterDistance;
      from = { x: (from.x + other.x) / 2, y: (from.y + other.y) / 2 };
      to = { x: (to.x + other.x) / 2, y: (to.y + other.y) / 2 };
      break;
    }
    this.pointers.set(event.pointerId, after);
    this.viewport = moveViewport(this.viewport, from, to, zoom);
    this.requestFrame();
  };

  private wheel = (event: WheelEvent) => {
    event.preventDefault();
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const anchor = toViewportPoint({ x: event.clientX, y: event.clientY }, rect);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
    const exponent = Math.max(-20, Math.min(20, (event.deltaY * unit) / 500));
    this.viewport = moveViewport(this.viewport, anchor, anchor, Math.exp(exponent));
    this.requestFrame();
  };

  dispose() {
    this.listeners.abort();
    this.clearPointers();
    this.resizeObserver.disconnect();
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.forceContextLoss();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function toViewportPoint({ x, y }: Point, rect: DOMRect): Point {
  const scale = 2 / Math.min(rect.width, rect.height);
  return {
    x: (x - rect.left - rect.width / 2) * scale,
    y: (rect.top + rect.height / 2 - y) * scale,
  };
}
