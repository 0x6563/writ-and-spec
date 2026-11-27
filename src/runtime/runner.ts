import type { AST } from "../types/ast.js";
import type { Runtime } from "../types/runtime.js";


export class FrameStack {
    private stack: StackFrameBlock[] = [];

    get top() {
        return this.stack[this.stack.length - 1];
    }
    get length() {
        return this.stack[this.stack.length - 1];
    }

    push(...items: StackFrameBlock[]) {
        this.stack.push(...items);
    }

    replace(...items: StackFrameBlock[]) {
        this.stack.pop();
        this.stack.push(...items);
    }

    pop() {
        return this.stack.pop();
    }
    static CreateFrame(context: Runtime.Context, node: StackFrameBlock['node']) {
        return { context, node, state: { inputs: [], progress: 0, custom: {} } }
    }

}

interface StackFrameBlock {
    context: Runtime.Context;
    node: AST.Block.Node | AST.Action.Node | AST.Statement.Node | AST.Expression.Node;
    state: {
        inputs: any[];
        progress: number;
        custom: any;
    };
}


export async function RunScript(context: Runtime.Context, node: AST.Block.Script, variables?: Record<string, Runtime.Value>) {
    const stack = new FrameStack();

    stack.push(FrameStack.CreateFrame(context, node));

    if (variables)
        for (const name in variables)
            context.variables.define(name, variables[name]);

    stackloop: while (stack.length) {
        const { context, state, node } = stack.top;

        if (node.data.inputs?.length) {
            if (state.inputs.length < node.data.inputs.length) {
                stack.push(FrameStack.CreateFrame(context, node.data.inputs[state.inputs.length]));
                continue stackloop;
            } 
        }



        if (node.type == 'block') {

            const statements = node.data.statements;

            while (state.progress < statements.length) {

                const statement = statements[state.progress];

                if (statement.type == 'block') {
                    throw new Error('TODO: Implement Block Setup');
                    continue stackloop;
                } else {
                    await ExecuteStatement(context, statement);
                }
                state.progress++;
            }
        }
    }
}