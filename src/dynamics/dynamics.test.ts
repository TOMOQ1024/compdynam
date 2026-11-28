import { defaults, readSettings, writeSettings } from "./settings";
import { compileDynamics } from "./shader";
import { moveViewport } from "./viewport";

test("旧共有リンクを復元して再生成できる", () => {
  const query = new URLSearchParams(
    "function=%255Cfrac%257Bz%257D%257B2%257D%252Bc&initialValue=0&iter=83&origin=-0.5%2C0&radius=1.5&renderMode=1",
  );
  const settings = readSettings(query);
  expect(settings).toEqual({
    functionLatex: "\\frac{z}{2}+c",
    initialValueLatex: "0",
    iterations: 83,
    renderMode: 1,
    viewport: { origin: { x: -0.5, y: 0 }, radius: 1.5 },
  });
  expect(readSettings(new URLSearchParams(writeSettings(settings)))).toEqual(settings);
  expect(writeSettings(defaults)).toBe("");
});

test("不正な共有リンクは壊れずに処理する", () => {
  const settings = readSettings(new URLSearchParams("function=x%25ZZ&iter=NaN&origin=Infinity%2C3&radius=0&renderMode=7"));
  expect(settings).toEqual({
    ...defaults,
    functionLatex: "x%ZZ",
    viewport: { origin: { x: 0, y: 3 }, radius: 2 },
  });
  expect(readSettings(new URLSearchParams("iter=99999999999")).iterations).toBe(1000);
  expect(readSettings(new URLSearchParams("iter=0")).iterations).toBe(0);
});

test("移動とズームで指していた複素座標を保つ", () => {
  const current = { origin: { x: -2, y: 4 }, radius: 6 };
  expect(moveViewport(current, { x: 1, y: -1 }, { x: 2, y: 3 }, 0.5)).toEqual({
    origin: { x: -2, y: -11 },
    radius: 3,
  });
  const anchor = { x: 1, y: 0 };
  expect(moveViewport({ origin: { x: 0, y: 0 }, radius: 1e9 }, anchor, anchor, 2)).toEqual({
    origin: { x: 0, y: 0 },
    radius: 1e9,
  });
});

test("関数または初期値が時間を参照するときだけ連続描画する", () => {
  expect(compileDynamics("z^2+c", "0").usesTime).toBe(false);
  expect(compileDynamics("\\tan(z)+c", "0").usesTime).toBe(false);
  expect(compileDynamics("z+t", "0").usesTime).toBe(true);
  expect(compileDynamics("z", "t").usesTime).toBe(true);
  expect(() => compileDynamics("z", "z")).toThrow("Unsupported symbol: z");
});
