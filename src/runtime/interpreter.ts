import type { AST } from '../types/ast.d.ts';
import { Browser } from './browser.ts';
import { RunScript } from './runner.ts';
import { Context } from './context.ts';

export async function Evaluate(script: AST.Block.Script) {
    const browser = await new Browser();
    const context: Context = await Context.Root(browser);
    await RunScript(context, script);
    browser.close();
}