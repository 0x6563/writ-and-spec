import type { Runtime } from '../types/runtime.ts';

export function Value(value: Runtime.NativeValue): Runtime.Value {
    return { type: 'value', value };
}
