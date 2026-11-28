import { ASTToComplexGLSL, knownComplexFunctions } from "./ASTToComplexGLSL";
import { parseLatex } from "./parseLatex";

export function latexToComplexGLSL(
  latex: string,
  knownFuncs = knownComplexFunctions,
  knownVars = ["z", "c", "t"],
): string {
  return ASTToComplexGLSL(parseLatex(latex, knownFuncs), knownVars, knownFuncs);
}
