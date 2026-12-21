# Writ&Spec Implementation Decision Log

Chronological record of runtime/AST architecture decisions, as distinct from the language design itself (see `design-decision-log.md`).

---

## Apostrophe Normalization

Apostrophe spellings (`can't`, `mustn't`, `isn't`, `hasn't`) are accepted as input but never produce a distinct AST kind — they normalize to the apostrophe-less form at parse time. Echoing the user's exact spelling back in error messages is planned via future token/source back-references, not built yet.

## Resolved Value Wrapper

Resolved expression values are wrapped once, only at the boundary between "already resolved" and "still needs resolving" — the wrapper doesn't need to survive recursively through nested containers like arrays and objects.

## Context Bootstrap

The root context has no parent, but construction normally copies state from one. Resolved with a dedicated bootstrap path that builds the root context's state from scratch instead. Forking copies the parent's state at that moment, which makes the parent-lookup fallback largely moot for anything already defined before the fork.

## `'this'`

Always bound to the current browser interface, set once at root bootstrap. `getVariable` returns the `Runtime.Value` wrapper like any other variable; callers read `.value`.

Earlier: `'this'` was returned already unwrapped from a plain lookup.

## `is` / `has` Namespaces

Implemented as plain, initially-empty runtime objects rather than flat string-keyed storage. Custom state definitions are expected to assign directly into these namespace objects. Calling a state looks the function up by name and invokes it with the target bound as the calling context.

## Equality — Reference, Not Deep

Equality compares by reference, not deep structural comparison — two different arrays or objects with identical contents aren't equal unless they're the same object. Chosen to avoid the cost and ambiguity of recursive comparison; open to revisiting if a real use case demands it.

## `or` / `and` Return Booleans

Unlike JS, where `or`/`and` return whichever operand "won," ours always coerce to and return a plain boolean — the JS idiom is a programmer convention that reads as confusing to this language's non-programmer audience. `any`/`all` still short-circuit for real; `or`/`and` don't, since both sides are already resolved before the operator runs.

## Arithmetic Strictness

Every arithmetic operator throws on a non-numeric operand rather than coercing — extending the existing numeric-only `+` decision to all of them. Concatenation still coerces simple values to strings but throws for anything structural.

## Stack-Safe Resolution

Expression resolution and object-literal resolution both avoid growing the native call stack per nesting level, so arbitrarily deep expressions or object literals can't overflow it. Not fully closed yet — arrays containing nested objects still resolve recursively, so that path remains exposed. Worth revisiting alongside array support generally.

## Property Access / Spread — Objects Only

Both reading into and spreading a value currently only support plain objects — arrays throw explicitly rather than being silently mishandled. Deferred intentionally, to be extended together with array support generally.

## `next` / `every` Nodes — Event Outside `inputs`

`NextEvent` and `EveryEvent` are expression nodes with `inputs: []` and the source in a separate `event` field. The event isn't an input because inputs are resolved eagerly before the handler runs, and a stream can't be waited on up front — only the `next`/`every` handler (or `after`) consumes it.

The channel event (`popup opened`) stays a fragment, not an expression node. It isn't unioned into the `Fragment.Event` alias; each field that accepts either spells out `Fragment.Event | Expression.Node`.

## `after` / `before` — Non-Blocking Registration

`after` resolves its target without awaiting it and branches on the value when it settles: an event or `null` (from `next`) runs once, a number runs once after that delay, an emitter runs on every emit. No special-casing of the `next` node. Requirements: `next` must subscribe before its first await so a following action can't fire first; the pending subscription needs cancelling when its block ends; errors from the unawaited chain must be routed rather than left as unhandled rejections.

Earlier: the AST carried a `timing: "next" | "every"` field from a `ListenerQualifier` rule, and `after` was going to read the `NextEvent` node directly instead of evaluating it.

## Browser Interface Behind `RUNTIME_ACCESSOR`

The browser interface stored in `'this'` exposes its methods only under the `RUNTIME_ACCESSOR` unique symbol. Script-level property access only uses string keys, so scripts can hold and pass the interface but can't call into it. Runtime code reaches it through `GetBrowserInterface(context)`.

## Runnable JS Blocks

`run in browser js { }` and `run in FRAME js { }` reuse the same `JsBlock` node as `define … js`; the target is an optional `data.frame`, absent meaning the browser.

## Trampoline Frame Retention

A frame stays on the stack only if it has work after its body: loops (re-run), `try` (catch), calls. `if`/`within` replace themselves with their body. A frame that replaces another and produces a result delivers it where the original would have; a result with nowhere to go is discarded.

## Bespoke Handlers Over Lowering

Constructs get their own handlers rather than desugaring to primitives, keeping trees and frame counts small. Lowering is only allowed when side effects are identical: same inputs evaluated, same count, same order. Runtime optimizations like collapsing `find X in A in B` into one query must match the stepwise behavior.

## Source References (Planned)

Nodes carry a `source` range; generated nodes carry none, and traces report the nearest frame that has one. A parse test checks every node is marked, and a test helper strips `source` from fixtures.
