import type { AST } from "../../types/ast.d.ts";
import type { Runtime } from "../../types/runtime.ts";
import { Value } from "../shared.ts";
import { Types } from "../util/const.ts";
import { FrameStack, Signal, type FrameHandler } from "../util/framestack.ts";
import { CastAs, IsType } from "../util/typechecks.ts";

export const Blocks: Record<string, FrameHandler<any>> = {
    'script': async () => {
        throw new Error('TODO: script');
    },
    'test-suite': async () => {
        throw new Error('TODO: test-suite');
    },
    'if': async (context, node: AST.Block.If, [condition], state, signal, output) => {
        if (CastAs(condition, Types.Boolean)!.value)
            return FrameStack.Command.TailRun(context.fork(), node.data.statements);
        if (node.data.else)
            return FrameStack.Command.TailRun(context.fork(), node.data.else);
        return FrameStack.Command.Void();
    },
    'while': async (context, node: AST.Block.While, input, state, signal, output) => {
        if (signal?.signal == Signal.Break)
            return FrameStack.Command.Void();
        const results: Runtime.Value[] = state.condition ??= [];
        if (!results.length)
            return FrameStack.Command.Awaiting(context, node.data.condition, results);
        state.condition = undefined;
        if (!CastAs(results[0], Types.Boolean)!.value)
            return FrameStack.Command.Void();
        return FrameStack.Command.Run(context.fork(), node.data.statements);
    },
    'until': async (context, node: AST.Block.Until, input, state, signal, output) => {
        if (signal?.signal == Signal.Break)
            return FrameStack.Command.Void();
        const results: Runtime.Value[] = state.condition ??= [];
        if (!results.length)
            return FrameStack.Command.Awaiting(context, node.data.condition, results);
        state.condition = undefined;
        if (CastAs(results[0], Types.Boolean)!.value)
            return FrameStack.Command.Void();
        return FrameStack.Command.Run(context.fork(), node.data.statements);
    },
    'for': async (context, node: AST.Block.For, [iterable], state, signal, output) => {
        if (signal?.signal == Signal.Break)
            return FrameStack.Command.Void();

        if (state.index === undefined) {
            state.index = 0;
            if (node.data.inputs[0].kind == 'range')
                state.range = iterable.value;
            else if (IsType(iterable, Types.Array))
                state.keys = (iterable.value as Runtime.NativeValue[]).map((item, index) => index);
            else if (IsType(iterable, Types.Object))
                state.keys = Object.keys(iterable.value as object);
            else
                return FrameStack.Command.Signal(context, Signal.Error, `Unable to iterate ${JSON.stringify(iterable.value)}`);
        }

        if (state.range) {
            const { from, to, step } = state.range as { from: number; to: number; step: number };
            const current = from + step * state.index++;
            if (step > 0 ? current > to : current < to)
                return FrameStack.Command.Void();
            const scope = context.fork();
            scope.variables.define(node.data.value, Value(current));
            return FrameStack.Command.Run(scope, node.data.statements);
        }

        if (state.index >= state.keys.length)
            return FrameStack.Command.Void();
        const key = state.keys[state.index++];
        const scope = context.fork();
        scope.variables.define(node.data.value, Value((iterable.value as Record<string | number, Runtime.NativeValue>)[key]));
        if (node.data.key)
            scope.variables.define(node.data.key, Value(key));
        return FrameStack.Command.Run(scope, node.data.statements);
    },
    'try': async () => {
        throw new Error('TODO: try');
    },
    'within': async () => {
        throw new Error('TODO: within');
    },
    'within-every': async () => {
        throw new Error('TODO: within-every');
    },
};
