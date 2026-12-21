import type { AST } from "../../../types/ast.d.ts";
import { Value } from "../../shared.ts";
import { DimensionToPx, TimeToMs } from "../../util/const.ts";
import { FrameStack } from "../../util/framestack.ts";
import type { HandlerMap } from "../types.ts";

export const Units: HandlerMap = {
    'duration-list': async (context, node, input, state, signal, output) =>
        FrameStack.Command.Yield(context, Value(input.reduce((total, ms) => total + (ms.value as number), 0)), output),
    'duration': async (context, node: AST.Expression.Duration, input, state, signal, output) =>
        FrameStack.Command.Yield(context, Value(node.data.value * TimeToMs[node.data.unit]), output),
    'dimension': async (context, node: AST.Expression.Dimension, input, state, signal, output) =>
        FrameStack.Command.Yield(context, Value(node.data.value * DimensionToPx[node.data.unit]), output),
};
