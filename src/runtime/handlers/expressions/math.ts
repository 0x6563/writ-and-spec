import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import { Value } from "../../shared.ts";
import { Types } from "../../util/const.ts";
import { FormatBinaryExpressionError } from "../../util/format.ts";
import { IsType } from "../../util/typechecks.ts";
import { FrameStack, Signal, type FrameHandler } from "../../util/framestack.ts";

function Numeric(operator: string, compute: (a: number, b: number) => Runtime.NativeValue): FrameHandler<AST.Expression.Binary> {
    return async (context, node, [a, b], state, signal, output) => {
        if (!IsType(a, Types.Number) || !IsType(b, Types.Number))
            return FrameStack.Command.Signal(context, Signal.Error,FormatBinaryExpressionError(operator, a, b));
        return FrameStack.Command.Yield(context, Value(compute(a.value as number, b.value as number)), output);
    };
}

export const MathOperators: Record<string, FrameHandler<any>> = {
    '<': Numeric('<', (a, b) => a < b),
    '>': Numeric('>', (a, b) => a > b),
    '<=': Numeric('<=', (a, b) => a <= b),
    '>=': Numeric('>=', (a, b) => a >= b),
    '+': Numeric('+', (a, b) => a + b),
    '-': Numeric('-', (a, b) => a - b),
    '*': Numeric('*', (a, b) => a * b),
    '/': Numeric('/', (a, b) => a / b),
    '%': Numeric('%', (a, b) => a % b),
    '^': Numeric('^', (a, b) => a ** b),
};
