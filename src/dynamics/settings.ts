import { defaultViewport, normalizeViewport } from "./viewport";
import type { Viewport } from "./viewport";

export type RenderMode = 0 | 1;

export type Settings = {
  functionLatex: string;
  initialValueLatex: string;
  iterations: number;
  renderMode: RenderMode;
  viewport: Viewport;
};

export const defaults: Settings = {
  functionLatex: "z^2+c",
  initialValueLatex: "0",
  iterations: 50,
  renderMode: 0,
  viewport: defaultViewport,
};
export const maxIterations = 1000;

export function parseIterations(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) return;
  return Math.min(Number(value), maxIterations);
}

function decodeLatex(value: string | null, fallback: string): string {
  if (value === null) return fallback;
  // Older shares encode LaTeX before URLSearchParams encodes it again.
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function readSettings(params: Pick<URLSearchParams, "get">): Settings {
  const coordinates = (params.get("origin") ?? "").split(",");
  const origin = coordinates.length === 2
    ? { x: Number(coordinates[0]), y: Number(coordinates[1]) }
    : defaultViewport.origin;

  return {
    functionLatex: decodeLatex(params.get("function"), defaults.functionLatex),
    initialValueLatex: decodeLatex(params.get("initialValue"), defaults.initialValueLatex),
    iterations: parseIterations(params.get("iter")) ?? defaults.iterations,
    renderMode: params.get("renderMode") === "1" ? 1 : 0,
    viewport: normalizeViewport({
      origin,
      radius: Number(params.get("radius") ?? defaultViewport.radius),
    }),
  };
}

export function writeSettings(settings: Settings): string {
  const { functionLatex, initialValueLatex, iterations, renderMode, viewport } = settings;
  const { origin, radius } = viewport;
  const params = new URLSearchParams();
  if (functionLatex !== defaults.functionLatex) params.set("function", encodeURIComponent(functionLatex));
  if (initialValueLatex !== defaults.initialValueLatex) params.set("initialValue", encodeURIComponent(initialValueLatex));
  if (iterations !== defaults.iterations) params.set("iter", String(iterations));
  if (renderMode !== defaults.renderMode) params.set("renderMode", String(renderMode));
  if (origin.x !== 0 || origin.y !== 0) params.set("origin", `${origin.x},${origin.y}`);
  if (radius !== defaultViewport.radius) params.set("radius", String(radius));
  return params.toString();
}
