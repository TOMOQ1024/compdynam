import type { ASTNode } from "./ASTNode";

const functionNames: Readonly<Record<string, string>> = {
  sin: "csin", cos: "ccos", tan: "ctan", cot: "ccot", sec: "csec", csc: "ccsc",
  sinh: "csinh", cosh: "ccosh", tanh: "ctanh", coth: "ccoth", sech: "csech", csch: "ccsch",
  exp: "cexp", abs: "cabs", Log: "clog", Re: "cre", Im: "cim", conj: "cconj", Arg: "carg",
};

const suggestedNames: Readonly<Record<string, string>> = {
  re: "Re",
  im: "Im",
  arg: "Arg",
  log: "Log",
};

export const knownComplexFunctions = [...Object.keys(functionNames), ...Object.keys(suggestedNames)];

export function ASTToComplexGLSL(
  node: ASTNode,
  knownVars: string[],
  knownFuncs: string[],
): string {
  const compile = (child: ASTNode): string => ASTToComplexGLSL(child, knownVars, knownFuncs);

  function compileFunction(name: string, args: ASTNode[]): string {
    if (Object.hasOwn(suggestedNames, name)) {
      throw new Error(`${name} is not supported. Use ${suggestedNames[name]} instead.`);
    }
    if (!Object.hasOwn(functionNames, name)) throw new Error(`Unsupported function: ${name}`);
    if (args.length !== 1) throw new Error(`Function ${name} requires one argument`);
    return `${functionNames[name]}(${compile(args[0])})`;
  }

  switch (node.type) {
    case "number": {
      if (!Number.isFinite(Math.fround(node.value))) throw new Error("Number is out of range");
      const literal = String(node.value);
      return `vec2(${/[.e]/.test(literal) ? literal : literal + ".0"}, 0.0)`;
    }
    case "symbol":
      if (node.name === "i") return "vec2(0.0, 1.0)";
      if (node.name === "pi") return "vec2(PI, 0.0)";
      if (node.name === "e") return "vec2(E, 0.0)";
      if (knownVars.includes(node.name)) return node.name;
      throw new Error(`Unsupported symbol: ${node.name}`);
    case "function":
      return compileFunction(node.name, node.args);
    case "operator": {
      const { op, left, right } = node;
      if (op === "*" && left.type === "symbol" && knownFuncs.includes(left.name)) {
        return compileFunction(left.name, [right]);
      }
      const lhs = compile(left);
      const rhs = compile(right);
      switch (op) {
        case "+":
        case "-": {
          const unary = op === "-" && left.type === "number" && left.value === 0;
          const grouped = right.type === "operator" && (right.op === "+" || right.op === "-");
          const operand = grouped ? `(${rhs})` : rhs;
          return unary ? `-${operand}` : `${lhs} ${op} ${operand}`;
        }
        case "*": return `cprod(${lhs}, ${rhs})`;
        case "/": return `cdiv(${lhs}, ${rhs})`;
        case "^": return `cpow(${lhs}, ${rhs})`;
        default: throw new Error(`Unsupported operator: ${op}`);
      }
    }
  }
}
