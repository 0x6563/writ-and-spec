import { errors } from "playwright";
import type { AST } from "../../types/ast.d.ts";
import type { Runtime } from "../../types/runtime.ts";
import { Value } from "../shared.ts";
import { RUNTIME_ACCESSOR } from "../util/const.ts";
import { FrameStack, Signal, type FrameHandler } from "../util/framestack.ts";

export function GetBrowserInterface(context: Runtime.Context): Runtime.BrowserAccessor {
    return (context.variables.get('this')!.value as unknown as Runtime.BrowserInterface)[RUNTIME_ACCESSOR];
}

function SignalActionError(context: Runtime.Context, error: unknown) {
    if (error instanceof errors.TimeoutError)
        return FrameStack.Command.Signal(context, Signal.Unable, error.message);
    return FrameStack.Command.Signal(context, Signal.Error, (error as Error).message);
}

async function PerformAction(context: Runtime.Context, output: Runtime.Value[] | undefined, action: () => Promise<unknown>) {
    try {
        await action();
    } catch (error) {
        return SignalActionError(context, error);
    }
    return FrameStack.Command.Yield(context, Value(true), output);
}

export const Actions: Record<string, FrameHandler<any>> = {
    'clear': async (context, node, [target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).clear(target.value as string)),
    'press': async (context, node, [key], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).keyboard.press(key.value as string)),
    'focus': async (context, node, [target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).focus(target.value as string)),
    'blur': async (context, node, [target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).blur(target.value as string)),
    'unfocus': async (context, node, [target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).blur(target.value as string)),
    'restart': async () => {
        throw new Error('TODO: restart');
    },
    'navigate': async (context, node: AST.Action.NavigateTo | AST.Action.NavigateDirection, [destination], state, signal, output) => {
        const browser = GetBrowserInterface(context);
        if (!('direction' in node.data))
            return PerformAction(context, output, () => browser.goto(destination.value as string, { waitUntil: 'networkidle' }));
        if (node.data.direction == 'back')
            return PerformAction(context, output, () => browser.goBack());
        if (node.data.direction == 'forward')
            return PerformAction(context, output, () => browser.goForward());
        return PerformAction(context, output, () => browser.reload());
    },
    'click': async (context, node: AST.Action.Click, [target], state, signal, output) => {
        const browser = GetBrowserInterface(context);
        if (node.data.button == 'double')
            return PerformAction(context, output, () => browser.dblclick(target.value as string));
        return PerformAction(context, output, () => browser.click(target.value as string, { button: node.data.button as 'left' | 'right' | 'middle' }));
    },
    'type': async (context, node, [content, target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).fill(target.value as string, content.value as string)),
    'hover': async (context, node, [target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).hover(target.value as string)),
    'drag': async (context, node, [source, destination], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).dragAndDrop(source.value as string, destination.value as string)),
    'scroll': async (context, node: AST.Action.Scroll, [target], state, signal, output) => {
        const browser = GetBrowserInterface(context);
        if (node.data.inputs[0].kind != 'edge')
            return PerformAction(context, output, () => browser.scrollIntoView(target.value as string));
        return PerformAction(context, output, () => browser.evaluate((edge: AST.Tokens.Edge) => {
            if (edge == 'top')
                window.scrollTo({ top: 0 });
            else if (edge == 'bottom')
                window.scrollTo({ top: document.body.scrollHeight });
            else if (edge == 'left')
                window.scrollTo({ left: 0 });
            else
                window.scrollTo({ left: document.body.scrollWidth });
        }, target.value as AST.Tokens.Edge));
    },
    'find': async (context, node: AST.Action.Find, [target], state, signal, output) => {
        const browser = GetBrowserInterface(context);
        try {
            const found = node.data.every ? await browser.locatorAll(target.value as string) : browser.locator(target.value as string);
            return FrameStack.Command.Yield(context, Value(found as Runtime.NativeValue), output);
        } catch (error) {
            return SignalActionError(context, error);
        }
    },
    'close': async (context, node: AST.Action.Close, input, state, signal, output) => {
        if (node.data.target == 'popup')
            throw new Error('TODO: close popup');
        return PerformAction(context, output, () => GetBrowserInterface(context).close());
    },
    'resize': async (context, node, [width, height], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).setViewportSize({ width: width.value as number, height: height.value as number })),
    'upload': async (context, node, [file, target], state, signal, output) =>
        PerformAction(context, output, () => GetBrowserInterface(context).setInputFiles(target.value as string, file.value as string)),
};
