import type { AST } from '../types/ast.d.ts';
import type { Runtime } from '../types/runtime.ts';
import { ExecuteStatement } from './nodes/statements.ts';
import { ResolveExpression } from './nodes/expressions.ts';

export function Value(value: Runtime.NativeValue): Runtime.Value {
    return { type: 'value', value };
}

export async function RunBlock(context: Runtime.Context, statements: AST.Fragment.Statements, variables?: Record<string, Runtime.Value>) {
    const scope = context.fork();
    if (variables)
        for (const name in variables)
            scope.variables.define(name, variables[name]);
    for (const statement of statements)
        await ExecuteStatement(scope, statement);

    await scope.destroy();
}

export async function IsTruthy(context: Runtime.Context, condition: AST.Expression.Node | AST.Statement.Verify): Promise<boolean> {
    if (condition.type === 'verify')
        throw new Error('A verify condition is not implemented yet');
    return !!(await ResolveExpression(context, condition));
}
interface StackFrameBlock {
    context: Runtime.Context;
    node: AST.Block.Node;
    state: {
        hoisted: number;
        statements: number;
        state: any;
    };
}
interface StackFrameStatement {
    context: Runtime.Context;
    node: AST.Block.Node;
    state: {
        values: Runtime.Value[]
    }
}

interface StackFrameExpression {
    context: Runtime.Context;
    node: Runtime.Expression.Node;
    state: {
        values: Runtime.Value[]
    }
}

export async function RunScript(context: Runtime.Context, node: AST.Block.Script, variables?: Record<string, Runtime.Value>) {
    const stack: StackFrameBlock[] = [{ context, node, state: { hoisted: 0, statements: 0, state: {} } }];
    if (variables)
        for (const name in variables)
            context.variables.define(name, variables[name]);

    stackloop: while (stack.length) {
        const { context, state, node } = stack[stack.length - 1];
        if (node.type == 'block') {
            for (const mode of ['hoisted', 'statements'] as ['hoisted', 'statements']) {

                const statements = node.data.statements.data[mode];

                while (state[mode] < statements.length) {

                    const statement = statements[state[mode]];

                    if (statement.type == 'block') {
                        throw new Error('TODO: Implement Block Setup');
                        continue stackloop;
                    } else {
                        await ExecuteStatement(context, statement);
                    }

                    state[mode]++;
                }
            }
        }
    }

    //     await ExecuteStatement(scope, statement);
    // for (const statement of block.data.statements)
    //     await ExecuteStatement(scope, statement);

}