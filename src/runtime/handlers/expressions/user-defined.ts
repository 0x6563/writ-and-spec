import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import { Value } from "../../shared.ts";
import { FrameStack, Signal } from "../../util/framestack.ts";
import type { Handler, HandlerMap } from "../types.ts";

type StateResult = { error: string } | { value: boolean };

async function CallState(context: Runtime.Context, namespace: 'is' | 'has', name: string, target: Runtime.NativeValue, args: Runtime.NativeValue[] = []): Promise<StateResult> {
    const states = context.variables.get(namespace)!.value as unknown as { [key: string]: Function };
    const fn = states[name];
    if (typeof fn !== 'function')
        return { error: `Unknown state "${name}" in ${namespace} namespace` };
    return { value: !!(await fn.call(target, ...args)) };
}

function State(namespace: 'is' | 'has', negate: boolean): Handler<AST.Expression.Is | AST.Expression.Has> {
    return async (context, node, [target, ...args], state, signal, output) => {
        const result = await CallState(context, namespace, node.data.function, target.value, args.map(a => a.value));
        if ('error' in result)
            return FrameStack.Command.Signal(context, Signal.Error,result.error);
        return FrameStack.Command.Yield(context, Value(result.value !== negate), output);
    };
}

export const UserDefined: HandlerMap = {
    'is': State('is', false),
    'isnt': State('is', true),
    'has': State('has', false),
    'hasnt': State('has', true),
};
