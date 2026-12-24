import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import { Value } from "../../shared.ts";
import { Types } from "../../util/const.ts";
import { FrameStack, Signal, type FrameHandler } from "../../util/framestack.ts";
import { IsType } from "../../util/typechecks.ts";
import { Defines } from "./defines.ts";

export const Statements: Record<string, FrameHandler<any>> = {
    ...Defines,
    'block': async () => FrameStack.Command.Void(),
    'inline': async () => FrameStack.Command.Void(),
    'assignment': async (context, node: AST.Statement.Assignment, input, state, signal, output) => {
        const { target, value } = node.data;
        if (value.type == 'statement' || value.type == 'statement-expression' || value.type == 'event-listener' || value.type == 'action')
            throw new Error(`TODO: assignment ${value.type}`);

        const path = target.kind == 'accessor' ? [target.data.inputs[0], ...target.data.path] : [];
        const parts: Runtime.Value[] = state.parts ??= [];
        if (parts.length < path.length)
            return FrameStack.Command.Awaiting(context, path[parts.length], parts);

        const values: Runtime.Value[] = state.values ??= [];
        if (!values.length)
            return FrameStack.Command.Awaiting(context, value, values);

        if (target.kind == 'reference') {
            context.variables.set(target.data.name, values[0]);
            return FrameStack.Command.Void();
        }

        let container = parts[0];
        for (let i = 1; i < parts.length - 1; i++) {
            if (!IsType(container, Types.Object))
                return FrameStack.Command.Signal(context, Signal.Error,`Unable to access ${JSON.stringify(parts[i].value)} of ${JSON.stringify(container.value)}`);
            container = Value((container.value as Record<string, Runtime.NativeValue>)[parts[i].value as string]);
        }

        const key = parts[parts.length - 1].value;
        if (!IsType(container, Types.Object))
            return FrameStack.Command.Signal(context, Signal.Error,`Unable to assign ${JSON.stringify(key)} of ${JSON.stringify(container.value)}`);
        (container.value as Record<string, Runtime.NativeValue>)[key as string] = values[0].value;
        return FrameStack.Command.Void();
    },
    'run': async (context, node: AST.Statement.Run, input, state, signal, output) => {
        const { runnable } = node.data;
        if (Array.isArray(runnable)) {
            if (output)
                throw new Error('TODO: run block with output');
            return FrameStack.Command.TailRun(context.fork(), runnable);
        }

        if (runnable.type == 'expression') {
            const results: Runtime.Value[] = state.results ??= [];
            if (results.length)
                return FrameStack.Command.Void();
            return FrameStack.Command.Awaiting(context, runnable, results);
        }

        throw new Error('TODO: run js');
    },
    'load': async () => {
        throw new Error('TODO: load');
    },
    'wait': async (context, node, [duration], state, signal, output) => {
        await new Promise(resolve => setTimeout(resolve, duration.value as number));
        return FrameStack.Command.Void();
    },
    'wait-until': async () => {
        throw new Error('TODO: wait-until');
    },
    'log': async () => {
        throw new Error('TODO: log');
    },
    'delete': async () => {
        throw new Error('TODO: delete');
    },
    'dev': async () => {
        throw new Error('TODO: dev');
    },
    'stop': async (context, node: AST.Statement.FlowControl, input, state, signal, output) => {
        if (node.data.target == undefined)
            return FrameStack.Command.Signal(context, Signal.Break);
        if (node.data.target == 'event')
            return FrameStack.Command.Signal(context, Signal.StopEvent);
        if (node.data.target == 'suite')
            return FrameStack.Command.Signal(context, Signal.StopSuite);
        throw new Error('TODO: stop app');
    },
    'skip': async (context, node: AST.Statement.FlowControl, input, state, signal, output) => {
        if (node.data.target == undefined)
            return FrameStack.Command.Signal(context, Signal.Continue);
        throw new Error(`TODO: skip ${node.data.target}`);
    },
    'must': async () => {
        throw new Error('TODO: must');
    },
    'mustnt': async () => {
        throw new Error('TODO: mustnt');
    },
    'verify': async () => {
        throw new Error('TODO: verify');
    },
    'can': async () => {
        throw new Error('TODO: can');
    },
    'cant': async () => {
        throw new Error('TODO: cant');
    },
    'before': async () => {
        throw new Error('TODO: event-listener before');
    },
    'after': async () => {
        throw new Error('TODO: event-listener after');
    },
    'dom-subject': async () => {
        throw new Error('TODO: dom-subject');
    },
    'browser-event-capture': async () => {
        throw new Error('TODO: browser-event-capture');
    },
};
