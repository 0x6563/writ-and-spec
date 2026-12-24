import type { FrameHandler } from "../../util/framestack.ts";

export const Events: Record<string, FrameHandler<any>> = {
    'next': async () => {
        throw new Error('TODO: next');
    },
    'every': async () => {
        throw new Error('TODO: every');
    },
};
