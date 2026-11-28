import { useRef } from "react";
import type { MathField, MathFieldConfig } from "react-mathquill";
import { EditableMathField, StaticMathField } from "@/components/MathFields";
import { maxIterations, parseIterations } from "@/dynamics/settings";

interface ControlPanelProps {
  onIterationsChange: (iterations: number) => void;
  onFunctionLatexChange: (latex: string) => void;
  onInitialValueLatexChange: (latex: string) => void;
  functionLatex: string;
  initialValueLatex: string;
  iterations: number;
  error: string;
}

const formulaConfig: MathFieldConfig = {
  restrictMismatchedBrackets: true,
  autoOperatorNames: "sin cos tan cot sec csc exp sinh cosh tanh coth sech csch Log Re Im conj Arg",
};

export default function ControlPanel({
  onIterationsChange, onFunctionLatexChange, onInitialValueLatexChange,
  functionLatex, initialValueLatex, iterations, error,
}: ControlPanelProps) {
  const iterationsField = useRef<MathField | null>(null);

  function updateIterations(field: MathField) {
    const latex = field.latex();
    if (latex === "") return;

    const value = parseIterations(latex) ?? iterations;
    const boundedLatex = String(value);
    if (latex !== boundedLatex) field.latex(boundedLatex);
    if (value !== iterations) onIterationsChange(value);
  }

  return (
    <div className="absolute inset-x-4 bottom-4 z-10 flex min-w-0 flex-col items-start gap-4">
      {error && (
        <p role="status" className="max-w-full break-words border-2 border-[var(--border-color)] bg-[var(--background-color)] p-2 text-sm font-medium text-[#dc3545]">
          {error}
        </p>
      )}
      <div className="flex max-w-full flex-wrap items-center gap-x-2 border-2 border-[var(--border-color)] bg-[var(--background-color)] p-3 text-[1.2rem] sm:p-4">
        <div className="flex max-w-full items-center overflow-x-auto">
          <StaticMathField>f</StaticMathField>
          <EditableMathField
            aria-label="反復回数"
            title={`0–${maxIterations}`}
            latex={String(iterations)}
            mathquillDidMount={(field) => { iterationsField.current = field; }}
            onChange={updateIterations}
            onBlur={() => {
              const field = iterationsField.current;
              if (field?.latex() === "") field.latex(String(iterations));
            }}
            className="-translate-y-2 scale-[0.7] font-medium select-none"
          />
          <StaticMathField>(</StaticMathField>
          <EditableMathField
            latex={initialValueLatex}
            onChange={(field) => onInitialValueLatexChange(field.latex())}
            config={formulaConfig}
            aria-label="初期値"
          />
          <StaticMathField>)</StaticMathField>
        </div>
        <div className="flex max-w-full items-center overflow-x-auto">
          <StaticMathField>\mid\quad f(z)=</StaticMathField>
          <EditableMathField
            latex={functionLatex}
            onChange={(field) => onFunctionLatexChange(field.latex())}
            config={formulaConfig}
            aria-label="関数"
          />
        </div>
      </div>
    </div>
  );
}
