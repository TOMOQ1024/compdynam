import { useState } from "react";
import type { MathFieldConfig } from "react-mathquill";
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
  const [iterationsEmpty, setIterationsEmpty] = useState(false);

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
          <input
            aria-label="反復回数"
            type="text"
            inputMode="numeric"
            title={`0–${maxIterations}`}
            value={iterationsEmpty ? "" : iterations}
            onChange={(event) => {
              const input = event.currentTarget.value;
              setIterationsEmpty(input === "");
              const value = parseIterations(input);
              if (value !== undefined) onIterationsChange(value);
            }}
            onBlur={() => setIterationsEmpty(false)}
            onFocus={(event) => event.currentTarget.select()}
            className="w-[4.5ch] self-start text-center text-sm"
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
