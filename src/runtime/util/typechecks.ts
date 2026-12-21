import type { Runtime } from "../../types/runtime.js";
import { Value } from "../shared.ts";
import { RUNTIME_ACCESSOR, Types } from "./const.ts";

function RuntimeType(value: Runtime.NativeValue) {
    if (typeof value == 'object' && value !== null && RUNTIME_ACCESSOR in value)
        return (value as Runtime.FunctionInterface | Runtime.BrowserInterface)[RUNTIME_ACCESSOR].type;
    return undefined;
}

export function IsType(val: Runtime.Value, e: Types) {
    if (e & Types.Null && val.value === null)
        return true;

    if (e & Types.Boolean && typeof val.value == 'boolean')
        return true;

    if (e & Types.Number && typeof val.value == 'number')
        return true;

    if (e & Types.String && typeof val.value == 'string')
        return true;

    if (e & Types.Array && Array.isArray(val.value))
        return true;

    if (e & Types.Object && typeof val.value == 'object' && val.value !== null && !Array.isArray(val.value) && !RuntimeType(val.value))
        return true;

    if (e & Types.Function && RuntimeType(val.value) == 'function')
        return true;

    if (e & Types.Browser && RuntimeType(val.value) == 'browser')
        return true;

    return false;
}


export function CastAs(val: Runtime.Value, e: Types): Runtime.Value | undefined {
    if (IsType(val, e))
        return val;

    const v = val.value;

    if (e & Types.String && (typeof v == 'number' || typeof v == 'boolean' || v === null))
        return Value(v === null ? '' : String(v));

    if (e & Types.Number && typeof v == 'string' && v.trim() !== '' && !isNaN(Number(v)))
        return Value(Number(v));

    if (e & Types.Boolean)
        return Value(!!v);

    return undefined;
}