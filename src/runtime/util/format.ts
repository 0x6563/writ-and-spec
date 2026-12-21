import type { Runtime } from "../../types/runtime.js";

export function FormatBinaryExpressionError(operator: string, a: Runtime.Value, b: Runtime.Value) {
    return `Unable to ${operator} ${JSON.stringify(a.value)} and ${JSON.stringify(b.value)}`;
}

export function FormatTernaryExpressionError(operator: string, a: Runtime.Value, b: Runtime.Value, c: Runtime.Value) {
    return `Unable to ${operator} ${JSON.stringify(a.value)} and ${JSON.stringify(b.value)} and ${JSON.stringify(c.value)}`;
}
