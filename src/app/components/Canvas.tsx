import { useEffect, useRef } from "react";
import * as THREE from "three";
import { vertexShader } from "../Shaders/VertexShader";
import GraphMgr from "@/src/GraphMgr";
import { CanvasManager } from "@/src/CanvasManager";

interface CanvasProps {
  shader: string;
  graph: GraphMgr;
  onGraphChange: (graph: GraphMgr) => void;
  iterations: number;
  renderMode: number;
}

export default function Canvas({
  shader,
  graph,
  onGraphChange,
  iterations,
  renderMode,
}: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasManagerRef = useRef<CanvasManager | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  // シーンの初期化
  useEffect(() => {
    if (!containerRef.current) return;

    // 既存のキャンバスをクリーンアップ
    const resolution = new THREE.Vector2(
      containerRef.current.clientWidth,
      containerRef.current.clientHeight
    );
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uResolution: {
          value: resolution,
        },
        uGraph: {
          value: {
            origin: new THREE.Vector2(0, 0),
            radius: 2,
          },
        },
        uIterations: { value: iterations },
        uRenderMode: { value: renderMode },
      },
      vertexShader: vertexShader,
      fragmentShader: shader,
    });
    materialRef.current = material;

    // The shared shader reads plane coordinates in pixels, before mesh scaling.
    const mesh = new THREE.Mesh(geometry, material);
    const resizePlane = (size: THREE.Vector2) => {
      const positions = geometry.getAttribute("position");
      positions.setXY(0, -size.x, size.y);
      positions.setXY(1, size.x, size.y);
      positions.setXY(2, -size.x, -size.y);
      positions.setXY(3, size.x, -size.y);
      positions.needsUpdate = true;
    };
    mesh.frustumCulled = false;
    resizePlane(resolution);
    const canvasManager = new CanvasManager({
      container: containerRef.current,
      resolution,
      resizeSource: "container",
      onGraphChange,
      graphManager: graph,
      onResolutionChange: (newResolution) => {
        resolution.copy(newResolution);
        resizePlane(resolution);
      },
    });
    canvasManagerRef.current = canvasManager;
    canvasManager.getScene().add(mesh);

    canvasManager.startAnimation((time) => {
      if (materialRef.current) {
        materialRef.current.uniforms.uTime.value = time * 0.001;
        const graph = canvasManager.getGraphManager();
        materialRef.current.uniforms.uGraph.value.origin.set(
          graph!.origin.x,
          graph!.origin.y
        );
        materialRef.current.uniforms.uGraph.value.radius = graph!.radius;
      }
    });

    return () => {
      canvasManager.dispose();
      material.dispose();
      geometry.dispose();
    };
  }, [shader, iterations, renderMode, graph, onGraphChange]);

  // graphの変更を監視
  useEffect(() => {
    if (canvasManagerRef.current) {
      canvasManagerRef.current.updateGraph(graph);
    }
  }, [graph]);

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uIterations.value = iterations;
      materialRef.current.uniforms.uRenderMode.value = renderMode;
    }
  }, [iterations, renderMode]);

  return (
    <div
      ref={containerRef}
      className="left-0 w-full h-full z-0 touch-none select-none"
    />
  );
}
