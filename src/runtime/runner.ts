import type { AST } from "../types/ast.ts";
import type { Runtime } from "../types/runtime.ts";
import { Actions } from "./handlers/actions.ts";
import { Blocks } from "./handlers/blocks.ts";
import { Expressions } from "./handlers/expressions/index.ts";
import { Statements } from "./handlers/statements/index.ts";
import { FrameStack, type FrameHandler, type StackFrameNode, type StackFrameSignal, type StackFrameValue } from "./util/framestack.ts";


export const Handlers: { [key: string]: FrameHandler } = {
    todo: () => { throw new Error('TODO: node handler'); },
    ...Expressions,
    ...Statements,
    ...Blocks,
    ...Actions
};

export async function RunScript(context: Runtime.Context, node: AST.Block.Script, variables?: Record<string, Runtime.Value>) {
    const stack = new FrameStack();

    stack.push(FrameStack.Create.FrameBlock(context, node.data.statements));

    if (variables)
        for (const name in variables)
            context.variables.define(name, variables[name]);

    stackloop: while (stack.length) {

        const current = stack.top!;
        if ('statements' in current) {
            const { context, state, statements } = current;

            if (state.progress < statements.length) {
                stack.push(FrameStack.Create.FrameNode(context, statements[state.progress++], undefined));
                continue;
            } else {
                stack.pop();
                continue;
            }
        } else if ('node' in current) {
            const { context, state, node, output } = current;

            // TODO Optimize Literals
            if (node.type != 'literal') {
                // Resolve PreReq
                if (state.input.length < node.data.inputs.length) {
                    stack.push(FrameStack.Create.FrameNode(context, node.data.inputs[state.input.length], state.input));
                    continue stackloop;
                }
            }

            // TODO: Node Handlers
            const command = await Handlers['todo'](context, node, state.input, state.custom, undefined, output);
            stack.command(command, output);

        } else if ('signal' in current) {
            const signal = current as StackFrameSignal;
            stack.unwind(current.signal);
            const top = stack.top! as StackFrameNode;
            const command = await Handlers[''](top.context, top.node, top.state.input, top.state.custom, signal, top.output);
            stack.command(command, top.output);

        }

        let top = stack.top;

        while (top && 'value' in top!) {
            const item = stack.pop() as StackFrameValue;
            if (item.output)
                item.output.push(item.value);
            top = stack.top;
        }
    }
}
