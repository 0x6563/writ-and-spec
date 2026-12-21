import type { Runtime } from "../../types/runtime.ts";
import type { FrameStackCommand, StackFrameNode, StackFrameSignal } from "../util/framestack.ts";

export type FrameNode = StackFrameNode['node'];

export type Handler<N extends FrameNode = FrameNode> = (
    context: Runtime.Context,
    node: N,
    input: Runtime.Value[],
    state: any,
    signal: StackFrameSignal | undefined,
    output: Runtime.Value[] | undefined,
) => Promise<FrameStackCommand>;

export type HandlerMap = { [kind: string]: Handler<any> };
