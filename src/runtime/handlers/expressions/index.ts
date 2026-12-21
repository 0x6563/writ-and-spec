import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import { Value } from "../../shared.ts";
import { RUNTIME_ACCESSOR, Types } from "../../util/const.ts";
import { FormatBinaryExpressionError, FormatTernaryExpressionError } from "../../util/format.ts";
import { CastAs, IsType } from "../../util/typechecks.ts";
import { FrameStack, Signal } from "../../util/framestack.ts";
import type { HandlerMap } from "../types.ts";
import { Call } from "./call.ts";
import { Connectors } from "./connectors.ts";
import { Events } from "./events.ts";
import { Literals } from "./literals.ts";
import { MathOperators } from "./math.ts";
import { Units } from "./units.ts";
import { UserDefined } from "./user-defined.ts";

export const Expressions: HandlerMap = {
    ...Literals,
    ...MathOperators,
    ...Connectors,
    ...Call,
    ...Units,
    ...Events,
    ...UserDefined,
    'reference': async (context, node: AST.Expression.Reference, input, state, signal, output) => {
        const variable = context.variables.get(node.data.name);
        if (!variable)
            return FrameStack.Command.Signal(context, Signal.Error,`Unknown variable "${node.data.name}"`);
        return FrameStack.Command.Yield(context, variable, output);
    },
    'group': async (context, node, [value], state, signal, output) => FrameStack.Command.Yield(context, value, output),
    'accessor': async (context, node: AST.Expression.Accessor, [root], state, signal, output) => {
        const keys: Runtime.Value[] = state.keys ??= [];
        if (!keys.length) {
            state.current = root;
        } else {
            const key = keys[keys.length - 1].value;
            if (!IsType(state.current, Types.Object))
                return FrameStack.Command.Signal(context, Signal.Error,`Unable to access ${JSON.stringify(key)} of ${JSON.stringify(state.current.value)}`);
            state.current = Value((state.current.value as Record<string, Runtime.NativeValue>)[key as string]);
        }
        if (keys.length < node.data.path.length)
            return FrameStack.Command.Awaiting(context, node.data.path[keys.length], keys);
        return FrameStack.Command.Yield(context, state.current, output);
    },
    '!=': async (context, node, [a, b], state, signal, output) => FrameStack.Command.Yield(context, Value(a.value !== b.value), output),
    '==': async (context, node, [a, b], state, signal, output) => FrameStack.Command.Yield(context, Value(a.value === b.value), output),
    '..': async (context, node, [a, b], state, signal, output) => {
        const left = CastAs(a, Types.String);
        const right = CastAs(b, Types.String);
        if (!left || !right)
            return FrameStack.Command.Signal(context, Signal.Error,FormatBinaryExpressionError('concatenate', a, b));
        return FrameStack.Command.Yield(context, Value((left.value as string) + (right.value as string)), output);
    },
    'between': async (context, node, [a, b, c], state, signal, output) => {
        if (!IsType(a, Types.Number) || !IsType(b, Types.Number) || !IsType(c, Types.Number))
            return FrameStack.Command.Signal(context, Signal.Error,FormatTernaryExpressionError('between', a, b, c));
        const value = a.value as number;
        return FrameStack.Command.Yield(context, Value(value > (b.value as number) && value < (c.value as number)), output);
    },
    '!': async (context, node, [value], state, signal, output) => {
        if (!IsType(value, Types.Boolean))
            return FrameStack.Command.Signal(context, Signal.Error,`Unable to negate ${JSON.stringify(value.value)}`);
        return FrameStack.Command.Yield(context, Value(!value.value), output);
    },
    'new': async (context, node: AST.Expression.New, input, state, signal, output) => {
        const browser = context.variables.get('this')!.value as unknown as Runtime.BrowserInterface;
        if (node.data.construct == 'tab')
            return FrameStack.Command.Yield(context, Value(await browser[RUNTIME_ACCESSOR].tab() as any), output);
        if (node.data.construct == 'incognito' || node.data.construct == 'session')
            return FrameStack.Command.Yield(context, Value(await browser[RUNTIME_ACCESSOR].session() as any), output);
        throw new Error(`TODO: new ${node.data.construct}`);
    },
    'range': async (context, node, [from, to, step], state, signal, output) => {
        if (!IsType(from, Types.Number) || !IsType(to, Types.Number))
            return FrameStack.Command.Signal(context, Signal.Error,FormatBinaryExpressionError('range', from, to));
        const start = from.value as number;
        const end = to.value as number;
        const increment = step ? step.value as number : (end >= start ? 1 : -1);
        if (increment == 0)
            return FrameStack.Command.Signal(context, Signal.Error,'Range step cannot be zero');
        return FrameStack.Command.Yield(context, Value({ from: start, to: end, step: increment }), output);
    },
    'step': async (context, node: AST.Expression.Fragment.Step, [value], state, signal, output) => {
        if (!IsType(value, Types.Number))
            return FrameStack.Command.Signal(context, Signal.Error,`Unable to increment with ${JSON.stringify(value.value)}`);
        return FrameStack.Command.Yield(context, Value((value.value as number) * (node.data.direction == '+' ? 1 : -1)), output);
    },
    'edge': async (context, node: AST.Expression.Fragment.Edge, input, state, signal, output) => FrameStack.Command.Yield(context, Value(node.data.edge), output),
};
