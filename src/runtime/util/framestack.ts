
import type { Runtime } from "../../types/runtime.js";
import type { AST } from "../../types/ast.ts";

export const Signal = {
    None: 0,
    Return: 1 << 0,
    Break: 1 << 1,
    Continue: 1 << 2,
    Error: 1 << 3,
    StopEvent: 1 << 4,
    StopSuite: 1 << 5,
    Unable: 1 << 6,
} as const;
export type Signal = number;

export class FrameStack {
    private items: StackFrameItem[] = [];

    get top(): StackFrameItem | undefined {
        return this.items[this.items.length - 1];
    }
    get length() {
        return this.items.length;
    }

    push(...items: StackFrameItem[]) {
        this.items.push(...items);
    }

    replace(...items: StackFrameItem[]) {
        this.items.pop();
        this.items.push(...items);
    }

    pop() {
        return this.items.pop();
    }

    command(command: FrameStackCommand, output?: any[]) {
        if (command.command == 'pop') {
            if (output)
                throw new Error('TODO: Unhandled Exception');
            this.pop();
        } else if (command.command == 'push') {
            this.push(...command.frames);
        } else if (command.command == 'replace') {
            this.replace(...command.frames);
        }
    }

    unwind(signal: Signal) {
        let i = this.items.length;
        while (--i >= 0) {
            const item = this.items[i];
            if ('capture' in item && item.capture & signal) {
                this.items.length = i + 1;
                return;
            }
        }
        throw new Error('TODO: Unhandled Signal');
    }


    static Create = {
        FrameSignal: CreateFrameSignal,
        FrameValue(context: Runtime.Context, value: Runtime.Value, output: any[] | undefined): StackFrameValue {
            return { context, value, output };
        },
        FrameNode(context: Runtime.Context, node: StackFrameNode['node'], output: any[] | undefined): StackFrameNode {
            return { context, node, capture: NodeCaptures[node.kind] || 0, output, state: { input: [], custom: {} } };
        },
        FrameBlock(context: Runtime.Context, statements: StackFrameBlock['statements']): StackFrameBlock {
            return { context, statements, state: { progress: 0 } };
        }
    };

    static Command = {
        Yield(context: Runtime.Context, value: Runtime.Value, output: Runtime.Value[] | undefined): FrameStackCommand {
            return { command: 'replace', frames: [FrameStack.Create.FrameValue(context, value, output)] };
        },
        Signal(context: Runtime.Context, signal: Signal, message?: string): FrameStackCommand {
            const frame = message === undefined
                ? FrameStack.Create.FrameSignal(context, signal)
                : FrameStack.Create.FrameSignal(context, signal, undefined, message);
            return { command: 'push', frames: [frame] };
        },
        Awaiting(context: Runtime.Context, node: FrameNode, into: Runtime.Value[]): FrameStackCommand {
            return { command: 'push', frames: [FrameStack.Create.FrameNode(context, node, into)] };
        },
        Run(context: Runtime.Context, statements: StackFrameBlock['statements']): FrameStackCommand {
            return { command: 'push', frames: [FrameStack.Create.FrameBlock(context, statements)] };
        },
        TailRun(context: Runtime.Context, statements: StackFrameBlock['statements']): FrameStackCommand {
            return { command: 'replace', frames: [FrameStack.Create.FrameBlock(context, statements)] };
        },
        Void(): FrameStackCommand {
            return { command: 'pop' };
        }
    };

}



function CreateFrameSignal(context: Runtime.Context, signal: Signal): StackFrameSignal
function CreateFrameSignal(context: Runtime.Context, signal: Signal, value: Runtime.Value, error: undefined): StackFrameSignal
function CreateFrameSignal(context: Runtime.Context, signal: Signal, value: undefined, error: string): StackFrameSignal
function CreateFrameSignal(context: Runtime.Context, signal: Signal, value?: Runtime.Value, error?: string): StackFrameSignal {
    return { context, signal, state: { detail: { value, error } } };
}

// Signals a frame of this kind stops while unwinding. Unlisted kinds capture nothing; uncaught signals reach the root of their stack.
export const NodeCaptures: Partial<Record<StackFrameNode['node']['kind'], Signal>> = {
    'call': Signal.Return,
    'for': Signal.Break | Signal.Continue,
    'while': Signal.Break | Signal.Continue,
    'until': Signal.Break | Signal.Continue,
    'try': Signal.Error | Signal.Unable,
    'test-suite': Signal.StopSuite,
    'can': Signal.Unable,
    'cant': Signal.Unable,
    'must': Signal.Unable,
    'mustnt': Signal.Unable,
};

export interface StackFrameValue {
    context: Runtime.Context;
    value: Runtime.Value;
    output?: any[];
}

export interface StackFrameNode {
    context: Runtime.Context;
    node: AST.Block.Node | AST.Action.Node | AST.Statement.Node | Runtime.Expression.Node;
    capture: Signal;
    output?: any[];
    state: {
        input: any[];
        custom: any;
    };
}

export interface StackFrameBlock {
    context: Runtime.Context;
    statements: (AST.Block.Node | AST.Action.Node | AST.Statement.Node | Runtime.Expression.Node)[];
    state: {
        progress: number;
    };
}
export interface StackFrameSignal {
    context: Runtime.Context;
    signal: Signal;
    state: {
        detail: {
            error?: any;
            value?: Runtime.Value;
        }
    };
}

type StackFrameItem = StackFrameBlock | StackFrameNode | StackFrameValue | StackFrameSignal;


export type FrameStackCommand = { command: "push", frames: [StackFrameItem, ...StackFrameItem[]] } | { command: "replace", frames: [StackFrameItem, ...StackFrameItem[]] } | { command: 'pop' }

export type FrameNode = StackFrameNode['node'];

export type FrameHandler<N extends FrameNode = FrameNode> = (
    context: Runtime.Context,
    node: N,
    input: Runtime.Value[],
    state: any,
    signal: StackFrameSignal | undefined,
    output: Runtime.Value[] | undefined,
) => Promise<FrameStackCommand>;