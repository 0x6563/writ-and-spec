import type { AST } from '../../types/ast.js';
import type { Runtime } from '../../types/runtime.js';
import { RunBlock, IsTruthy, Value } from '../shared.ts';
import { ResolveExpression } from './expressions.ts';

export const Blocks = {
    'script': async function (context: Runtime.Context, block: AST.Block.Script, state?: any) {
        throw new Error('Not implemented: script');
    },
    'test-suite': async function (context: Runtime.Context, block: AST.Block.TestSuite, state?: any) {
        throw new Error('Not implemented: test-suite');
    },
    'try': async function (context: Runtime.Context, block: AST.Block.Try, state?: any) {
        throw new Error('Not implemented: try');
    },
    'within': async function (context: Runtime.Context, block: AST.Block.Within, state?: any) {
        throw new Error('Not implemented: within');
    },
    'within-every': async function (context: Runtime.Context, block: AST.Block.WithinEvery, state?: any) {
        throw new Error('Not implemented: within-every');
    },
    'if': async function (context: Runtime.Context, block: AST.Block.If, state?: any) {
        if (await IsTruthy(context, block.data.condition))
            await RunBlock(context, block.data.statements);
        else if (block.data.else)
            await RunBlock(context, block.data.else);
    },
    'while': async function (context: Runtime.Context, block: AST.Block.While, state?: any) {
        while (await IsTruthy(context, block.data.condition))
            await RunBlock(context, block.data.statements);
    },
    'until': async function (context: Runtime.Context, block: AST.Block.Until, state?: any) {
        while (!(await IsTruthy(context, block.data.condition)))
            await RunBlock(context, block.data.statements);
    },
    'for': async function (context: Runtime.Context, block: AST.Block.For, state?: any) {
        if (block.data.iterable.type == 'expression' && block.data.iterable.kind == 'range') {
            const { from, to, step } = (await ResolveExpression(context, block.data.iterable)).value as { from: number; to: number; step: number };
            for (let i = from; step > 0 ? i <= to : i >= to; i += step)
                await RunBlock(context, block.data.statements, { [block.data.value]: Value(i) });
            return;
        }

        const iterable = (await ResolveExpression(context, block.data.iterable)).value;
        if (Array.isArray(iterable)) {
            for (let index = 0; index < iterable.length; index++) {
                const variables: Record<string, ReturnType<typeof Value>> = { [block.data.value]: Value(iterable[index]) };
                if (block.data.key)
                    variables[block.data.key] = Value(index);
                await RunBlock(context, block.data.statements, variables);
            }
            return;
        }
        if (typeof iterable == 'object' && iterable !== null) {
            for (const key in iterable) {
                const variables: Record<string, ReturnType<typeof Value>> = { [block.data.value]: Value(iterable[key]) };
                if (block.data.key)
                    variables[block.data.key] = Value(key);
                await RunBlock(context, block.data.statements, variables);
            }
            return;
        }
        throw new Error('Cannot iterate this value');
    },
};

export function ExecuteBlock(context: Runtime.Context, block: AST.Block.Node, state?: any) {
    const handler = (Blocks as Record<string, Function>)[block.kind];
    if (!handler)
        throw new Error(`Unknown block kind: ${block.kind}`);
    return handler(context, block, state);
}
