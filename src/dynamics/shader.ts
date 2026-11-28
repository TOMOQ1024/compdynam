import { complexFunctionShader } from "./complexFunctions.glsl";
import { latexToComplexGLSL } from "./parser/latexToComplexGLSL";

export type DynamicsProgram = { fragmentShader: string; usesTime: boolean };

export const vertexShader = /* glsl */ `
varying vec2 vPosition;

void main() {
  vPosition = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export function compileDynamics(functionLatex: string, initialValueLatex: string): DynamicsProgram {
  const initialValue = latexToComplexGLSL(initialValueLatex, undefined, ["c", "t"]);
  const expression = latexToComplexGLSL(functionLatex);

  return {
    usesTime: /\bt\b/.test(initialValue) || /\bt\b/.test(expression),
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uOrigin;
uniform float uRadius;
uniform int uRenderMode;
uniform int uIterations;
varying vec2 vPosition;

${complexFunctionShader}

vec3 hsv2rgb(float h, float s, float v) {
  return ((clamp(abs(fract(h + vec3(0, 2, 1) / 3.) * 6. - 3.) - 1., 0., 1.) - 1.) * s + 1.) * v;
}

void main() {
  vec2 t = vec2(uTime, 0.);
  vec2 c = vPosition * (uResolution / min(uResolution.x, uResolution.y)) * uRadius + uOrigin;
  vec2 z = ${initialValue};
  for (int i = 0; i < uIterations; i++) {
    z = ${expression};
  }

  float angle = z.x != 0. ? atan(z.y, z.x) : z.y < 0. ? -PI / 2. : PI / 2.;
  float value = pow(1. / (1. + length(z)), .1);
  if (uRenderMode == 1) {
    gl_FragColor = vec4(vec3(value * (1. + sin(angle * 2.)) / 2.), 1.);
  } else {
    gl_FragColor = vec4(hsv2rgb(angle / (2. * PI) + 1., 1., value), 1.);
  }
}
`,
  };
}
