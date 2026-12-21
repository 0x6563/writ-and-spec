import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import type { StackFrameSignal } from "../../util/framestack.ts";
import { Value } from "../../shared.ts";
import { Types } from "../../util/const.ts";
import { IsType } from "../../util/typechecks.ts";
import { FrameStack, Signal } from "../../util/framestack.ts";
import type { HandlerMap } from "../types.ts";

async function Literal(context: Runtime.Context, node: AST.Literal.Node, input: Runtime.Value[], state: any, signal: StackFrameSignal | undefined, output: Runtime.Value[] | undefined) {
    return FrameStack.Command.Yield(context, Value(node.data.value), output);
}

export const Literals: HandlerMap = {
    'string': Literal,
    'number': Literal,
    'boolean': Literal,
    'null': Literal,
    'css-selector': Literal,
    'array': async (context, node, input, state, signal, output) => FrameStack.Command.Yield(context, Value(input.map(v => v.value)), output),
    'object': async (context, node: AST.Expression.Object, input, state, signal, output) => {
        const { properties } = node.data;
        const values: Runtime.Value[] = state.values ??= [];
        if (values.length < properties.length) {
            const property = properties[values.length];
            return FrameStack.Command.Awaiting(context, property.kind == 'spread' ? property.data : property.data.value, values);
        }

        const result: Record<string, Runtime.NativeValue> = {};
        for (let i = 0; i < properties.length; i++) {
            const property = properties[i];
            if (property.kind == 'spread') {
                if (!IsType(values[i], Types.Object))
                    return FrameStack.Command.Signal(context, Signal.Error,`Unable to spread ${JSON.stringify(values[i].value)}`);
                Object.assign(result, values[i].value);
            } else {
                result[property.data.key] = values[i].value;
            }
        }
        return FrameStack.Command.Yield(context, Value(result), output);
    },
};
