import type { Runtime } from "../../../types/runtime.ts";
import { RUNTIME_ACCESSOR, Types } from "../../util/const.ts";
import { FrameStack, Signal } from "../../util/framestack.ts";
import { IsType } from "../../util/typechecks.ts";
import { Value } from "../../shared.ts";
import type { HandlerMap } from "../types.ts";

export const Call: HandlerMap = {
    'call': async (context, node, [callee, ...args], state, signal, output) => {
        if (signal)
            return FrameStack.Command.Yield(context, signal.state.detail.value ?? Value(null), output);

        if (state.entered)
            return FrameStack.Command.Yield(context, Value(null), output);

        if (!IsType(callee, Types.Function))
            return FrameStack.Command.Signal(context, Signal.Error,`${JSON.stringify(callee.value)} is not a function`);

        const fn = (callee.value as Runtime.FunctionInterface)[RUNTIME_ACCESSOR];
        if (!('statements' in fn.node.data))
            throw new Error('TODO: call js function');

        const parameters = fn.node.data.args;
        if (args.length > parameters.length)
            return FrameStack.Command.Signal(context, Signal.Error,`Expected ${parameters.length} arguments, received ${args.length}`);

        const scope = fn.context.fork();
        for (let i = 0; i < parameters.length; i++)
            scope.variables.define(parameters[i], args[i] ?? Value(null));

        state.entered = true;
        return FrameStack.Command.Run(scope, fn.node.data.statements);
    },
};
