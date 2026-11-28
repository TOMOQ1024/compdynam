import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DynamicsRenderer } from "@/dynamics/renderer";
import { readSettings, writeSettings } from "@/dynamics/settings";
import { compileDynamics } from "@/dynamics/shader";
import ControlButtons from "./ControlButtons";
import ControlPanel from "./ControlPanel";

export default function Main() {
  const searchParams = useSearchParams();
  const [settings, setSettings] = useState(() => readSettings(searchParams));
  const [rendererError, setRendererError] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const canvas = useRef<HTMLDivElement>(null);
  const renderer = useRef<DynamicsRenderer | null>(null);
  const { functionLatex, initialValueLatex, iterations, renderMode, viewport } = settings;

  const { program, formulaError } = useMemo(() => {
    try {
      return { program: compileDynamics(functionLatex, initialValueLatex), formulaError: "" };
    } catch (error) {
      return { program: null, formulaError: error instanceof Error ? error.message : String(error) };
    }
  }, [functionLatex, initialValueLatex]);

  useEffect(() => {
    if (!canvas.current) return;
    let instance: DynamicsRenderer;
    try {
      instance = new DynamicsRenderer(canvas.current, viewport);
    } catch {
      setRendererError(true);
      return;
    }
    renderer.current = instance;
    return () => {
      renderer.current = null;
      instance.dispose();
    };
  }, [viewport]);

  useEffect(() => {
    renderer.current?.update(program, iterations, renderMode);
  }, [program, iterations, renderMode]);

  async function share() {
    const url = new URL(window.location.href);
    try {
      url.search = writeSettings({ ...settings, viewport: renderer.current?.getViewport() ?? viewport });
      window.history.replaceState(null, "", url);
      await navigator.clipboard.writeText(url.href);
      setShareStatus("リンクをコピーしました。");
    } catch {
      setShareStatus("リンクをコピーできませんでした。");
    }
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <h1 className="sr-only">
        CompDynam — 複素関数の反復計算を可視化するWebアプリケーション
      </h1>
      <div ref={canvas} className="size-full touch-none select-none" />
      {rendererError && (
        <p role="alert" className="absolute inset-x-4 top-4 max-w-fit bg-[var(--background-color)] p-2">
          描画を開始できませんでした。WebGL 2 を利用できるブラウザーで開いてください。
        </p>
      )}
      <ControlPanel
        onIterationsChange={(value) => setSettings((current) => ({ ...current, iterations: value }))}
        onFunctionLatexChange={(value) => setSettings((current) => ({ ...current, functionLatex: value }))}
        onInitialValueLatexChange={(value) => setSettings((current) => ({ ...current, initialValueLatex: value }))}
        functionLatex={functionLatex}
        initialValueLatex={initialValueLatex}
        iterations={iterations}
        error={formulaError}
      />
      <ControlButtons
        onResetGraph={() => renderer.current?.resetViewport()}
        onRenderModeChange={() => setSettings((current) => ({ ...current, renderMode: current.renderMode === 0 ? 1 : 0 }))}
        onShareLink={share}
      />
      <p role="status" className="absolute right-16 top-4 max-w-[calc(100%-5rem)] bg-[var(--background-color)] text-sm empty:hidden">
        {shareStatus}
      </p>
    </main>
  );
}
