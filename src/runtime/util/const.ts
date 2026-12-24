
import type { AST } from '../../types/ast.js';
export const RUNTIME_ACCESSOR = Symbol();



export const DimensionToPx: { [unit in AST.Tokens.Dimension]: number } = { 'px': 1, };

export const TimeToMs = { 'ms': 1, 'millisecond': 1, 'milliseconds': 1 } as { [unit in AST.Tokens.Time]: number };
TimeToMs.s = TimeToMs.second = TimeToMs.seconds = TimeToMs.ms * 1000;
TimeToMs.m = TimeToMs.min = TimeToMs.minute = TimeToMs.minutes = TimeToMs.s * 60;
TimeToMs.h = TimeToMs.hr = TimeToMs.hour = TimeToMs.hours = TimeToMs.m * 60;


export const Types = {
    None: 0,
    Null: 1 << 0,
    Boolean: 1 << 1,
    Number: 1 << 2,
    String: 1 << 3,
    Array: 1 << 4,
    Object: 1 << 5,
    Function: 1 << 6,
    Browser: 1 << 7,
} as const;
export type Types = number;
