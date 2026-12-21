import type { AST } from "../../../types/ast.d.ts";
import type { Runtime } from "../../../types/runtime.ts";
import { Value } from "../../shared.ts";
import { RUNTIME_ACCESSOR } from "../../util/const.ts";
import { FrameStack } from "../../util/framestack.ts";
import type { HandlerMap } from "../types.ts";

export const Defines: HandlerMap = {
    'function': async (context, node: AST.Statement.Define.NativeFunction | AST.Statement.Define.JavaScriptFunction, input, state, signal, output) => {
        if (node.data.behavior)
            throw new Error('TODO: define behavior function');
        if (node.data.name.namespace)
            throw new Error('TODO: define namespaced function');
        if (node.data.browser && 'statements' in node.data)
            throw new Error('TODO: browser script function');

        const fn: Runtime.FunctionInterface = Object.create({ [RUNTIME_ACCESSOR]: { type: 'function', node, context } });
        context.variables.define(node.data.name.name, Value(fn));
        return FrameStack.Command.Void();
    },
    'behavior': async () => {
        throw new Error('TODO: define behavior');
    },
};
