import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import { Value } from "../../shared.ts";
import { FrameStack } from "../../util/framestack.ts";
import type { Handler, HandlerMap } from "../types.ts";

function Connector(shortCircuitOn: boolean): Handler<AST.Expression.LogicalConnector> {
    return async (context, node, input, state, signal, output) => {
        const results: Runtime.Value[] = state.results ??= [];
        if (results.length && !!results[results.length - 1].value === shortCircuitOn)
            return FrameStack.Command.Yield(context, Value(shortCircuitOn), output);
        if (results.length < node.data.conditions.length)
            return FrameStack.Command.Awaiting(context, node.data.conditions[results.length], results);
        return FrameStack.Command.Yield(context, Value(!shortCircuitOn), output);
    };
}

export const Connectors: HandlerMap = {
    'any': Connector(true),
    'all': Connector(false),
    'or': async (context, node, [a, b], state, signal, output) => FrameStack.Command.Yield(context, Value(!!a.value || !!b.value), output),
    'and': async (context, node, [a, b], state, signal, output) => FrameStack.Command.Yield(context, Value(!!a.value && !!b.value), output),
};
