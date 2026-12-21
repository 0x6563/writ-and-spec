# Writ&Spec Language Design Decision Log

Record of design decisions and the reasoning behind each. Each section leads with the current decision, followed by earlier revisions in chronological order. Written to preserve context for future conversations without re-litigating settled ground.

---

## Starting Point

A high-level language for Playwright browser automation, targeting three audiences: QA analysts without a dev background, developers wanting readable tests, and developers writing tests others can read. The north star: a test script should read like notes you'd send in an email.

Grammar Well (an open-source parser generator on npm, supporting Earley and LR0) is the implementation foundation, giving full control over the grammar without fighting parser limitations.

---

## Event Listeners — `after` / `before`

Declarative "whenever this happens, do this" handlers that don't block the main flow. Resolves the non-deterministic tab/popup problem.

**Channels and events:** a channel is a source of events, like a topic you subscribe to.

| Channel | Events |
|---------|--------|
| `tab` | `opened`, `closed` |
| `popup` | `opened`, `closed` |
| `dialog` | `opened`, `closed` |
| `download` | `started`, `completed` |
| `network` | `request`, `response` |
| `navigation` | `back`, `forward`, `url`, `hash` |

**Targets:**

| Listener | Fires |
|---|---|
| `after CHANNEL` | every time — a bare channel event has nowhere to hold a single event |
| `after every CHANNEL` / `after every DURATION` | every time |
| `after next CHANNEL` | once |
| `after DURATION` | once |
| `after EMITTER` | every time |

`after`/`before` are async — they register and return. Everything else is sync. See `next` / `every` for what targets yield.

**Scoping:** Listeners inside a block are hoisted to block start, prepended to the handler list (firing before global handlers), and deregistered when the block ends. `now after` / `now before` register at the exact declaration point instead, for timing-critical cases. `after error` inside `try` follows the same rules.

**Propagation — `stop event`:** All handlers registered for an event fire in list order — block-scoped first, then global. `stop event` inside a handler halts the rest for that occurrence.

```
after popup opened close popup              // global — fires unless propagation is stopped

run {
    after popup opened {                    // block-scoped — higher priority, fires first
        click $(.special-accept)
        stop event                          // global handler won't fire for this occurrence
    }
    click $(.submit)
}
```

`stop event` is the literal description of the action. `stop` alone exits a loop; `stop event` is two words so it stays unambiguous when a loop body lives inside a handler.

**Timers:**

```
after 30s stop suite
after every 30s run heartbeat()
x = after every 30s run poll()
restart x
delete x
```

`restart` resets an `after` back to full duration (or a `timer` to 0). `new timer` is a duration value that starts at 0 and counts up — not scope-attached, not surfaced in `context.handlers`. You own it entirely.

**Earlier revisions:**
- `intercept` — considered for network mocking. Replaced by `after network request/response` handlers with a JS escape hatch; the event handler model is more composable.
- `on` — rejected in favor of `when`; it has an event-emitter/programmatic feel.
- `when` — the original listener keyword. Continuous (stayed subscribed until deleted), with `now when` and block hoisting.
- `timeout` statement — retired. A noun acting as a verb; multiple timeouts, inheritance across `load` calls, and naming all created complexity. `after` replaced it: declarative, consequence inline, multiple afters coexist and race independently.
- Block-scoped handlers "override global handlers for the duration of the block" — replaced by the prepend model; globals still fire unless `stop event` is called.
- `stop event` alternatives — `handled` (adjective, not a verb — statements start with verbs and prepositions), `halt` / `absorb` / `claim` / `intercept` / `suppress` (more obscure than the problem they solve).
- `when` retired — `after`/`before` cover its purpose.
- `next`/`every` as qualifiers on `after`/`before` — see `next` / `every`.

---

## `next` / `every`

`new`, `next` and `every` are ordinary expressions. Failures are semantic (runtime: "can't `next` a selector") rather than lexical.

| Expression | Yields |
|---|---|
| `next CHANNEL` | the event |
| `next DURATION` | `null` (a `wait` equivalent) |
| `every CHANNEL` | emitter |
| `every DURATION` | emitter |

`next` waits inline: `x = next popup opened`, `x * (next network latency)`. `wait until next tab opened` is just `wait until EXPRESSION` with a `next` expression.

**No next handle.** `next` only ever produces a value; there's no way to hold or pass a pending `next`. Deferred handling of one future event is `after next CHANNEL { }`; capturing what an action produces is `REF from ACTION`.

**Precedence:** `next`/`every` sit below `or`, with the level below as their operand — `every vars.timeout * 2` is `every (vars.timeout * 2)`, and `next next x` doesn't parse.

**`every` has two meanings, kept apart syntactically.** `every CHANNEL` is a stream of future events; `find every` / `within every` mean all current matches. The latter stay statement forms for now, so the `every` expression only ever means a stream.

**Earlier revisions:**
- `next` as the one-shot counterpart to continuous `when` — fired once then unsubscribed; only used inside `wait until` and captures.
- `next CHANNEL EVENT` as a first-class awaitable in captures (`tab3 = next tab opened`).
- `wait until next` statement-only — `result = wait until next network response` was dropped since everything is implicitly awaited; `wait` adds nothing in an assignment.
- `find all` → `find every` — `all` reserved for logical AND in `verify all { }`; `every` matches `within every`.
- `next`/`every` as qualifiers on `after`/`before`, plus a dedicated `wait until next` statement and a special `next` assignable — one idea spread across three grammar shapes. Collapsed into expressions.
- `next` yielding a handle that's awaited or held depending on context (operand vs assignment) — simple for one case, messy as a rule.
- `next` always a handle with an explicit `wait next X` — consistent, but noisy for the common case.

---

## Tab and Popup Captures

`REF from ACTION`, where `REF` is the type of reference the action produces. Terse, reads plainly, and the name stays first.

```
reportTab = tab from click $(.btn)
previewWindow = popup from click $(.btn)
file = download from click $(.btn)
```

Three capturable reference types: `tab`, `popup`, `download` — the only things an action produces that you need to hold as a named reference. `new tab` (blank tab, no associated action) is separate. When the triggering action is unknown or irrelevant, use `next` instead (`tab3 = next tab opened`).

**Earlier revisions:**
- `click $(.btn) opens tab as reportTab` — result at end, hurts scannability.
- `reportTab = click $(.btn) opens tab` — better, but `opens tab` feels like AutoHotkey.
- `new tab from click $(.btn)` — the `new tab from` wrapper was dropped; `tab from click $(.btn)` initially felt terse and underbaked, later adopted.
- `new tab from when tab opened` — removed. A live reference is a variable whose value depends on external events that may have occurred anywhere earlier in the script — the same name can point to a different tab depending on when it's read, making it impossible to reason about locally. Open to revisiting if a compelling use case emerges.

---

## Custom State Functions — `is.` / `has.`

`is` and `has` are namespaces extended through definitions, using dot notation on the name. Keeps `is`/`has` as grammar-clean keywords at usage sites (`$(.el) is admin`) while making it explicit at definition time that you're extending the state vocabulary, not writing a utility function. Prevents naming collisions.

```
define browser js is.admin() {
    return this.classList.contains("admin-user")
}

define browser js has.permission(level) {
    return this.dataset.permissions.includes(level)
}
```

The browser context is declared at the definition. `is` and `has` are read-only objects — only writable through `is.x` / `has.x` definitions.

**Earlier revisions:**
- Any function returning a boolean usable as a state, looked up by name — `is admin` → `admin()`.
- `function is.admin() { return run in tab js { ... } }` — namespaced, but the browser work needed a `run` wrapper inside a native function.
- A namespace token before the lang keyword (`define is function visible(){}`) — ambiguous and doesn't read naturally; dot notation chosen.

---

## Modifiers — `behavior`

Modifiers humanize actions. They're developer-defined `behavior` profiles rather than opinionated built-in keywords like `slow`, placed immediately after the verb's own value/target, before `to`/`in`:

```
type "value" slowly in $(.field)
drag $(.card) smoothly to $(.target)
double click $(.btn) slowly
```

Verbs with no value of their own (`scroll`) keep the modifier right after the verb. Click's own qualifier (`left`/`right`/`middle`/`double`) stays fused immediately before `click`; it's a compound-verb qualifier, not a behavior.

**Config form:** `define behavior NAME = { key: value, ... }` — object literal syntax.

**Callable form:** `define behavior js NAME(args) {}` for dynamic profiles that need args or browser context (e.g. viewport-aware path calculation: `define browser behavior js NAME(args) {}`). Path functions return `[{ x, y, ms }, ...]`.

The runtime applies relevant properties per verb — timing for `type`/`double click`, path for `drag`/`hover`, both where applicable.

**Deferred:** inheritance between behavior profiles (one extending another via spread or similar).

**Earlier revisions:**
- Parens prefix — `(slowly) type $(.field) "value"`. Unambiguous at the verb position, before `$()` existed.
- Bare-word adverbs — once `$()` was the unambiguous selector fence, a bare word before `$()` could only be a modifier, so the parens dropped.
- Position weighed three ways:
  - `behavior action value` — ruled out. A behavior name is a user-defined bare word, so the parser can't tell a fronted modifier from a continuation line without lexer feedback (the C `typedef` problem) — exactly the complexity `...` continuation was dropped to avoid.
  - `action behavior value` — one universal rule that scans fast, but ungrammatical for verbs with a direct object ("type slowly the password").
  - `action value behavior` — chosen. Reads naturally and stays a fixed distance from the verb however long the `in` chain grows — unlike parking the modifier at the end of the statement, where it drifts arbitrarily far from its verb as `in X in Y in Z` chains grow.
- `interval NAME { }` and `movement NAME { }` as separate profile keywords, with `=` for properties (chosen over `:` for consistency with assignment). Interval applied to `double click`/`type` (verbs with subactions); movement to cursor travel.
- `interval` and `movement` collapsed into `behavior` — both served the same purpose. Properties moved to object literal `:` syntax — the config is object-shaped, so object syntax fits better than assignment.

---

## Execution — `run` / `load`

- `run` — isolated execution, no inherited listeners. Safe default.
- `load` / `load globally` — executes a function and attaches its listeners to the current or global scope. Returns a context object.
- `run in browser js { }` / `run in FRAME js { }` — anonymous JS block in the browser or a specific frame. No variable injection; if injection is needed, use a named `js` definition with explicit args.

**Context object:**
```
context.handlers     // every handler registered by the loaded function — event listeners and timers
context.value        // function return value
```

**Earlier revisions:**
- `run` (isolated) and `use` (inherits listeners and timeout from the enclosing scope).
- `use` retired — it was doing double duty: "execute in browser page context" and "inherit enclosing context." Split into `load` and `run in tab`.
- `run in tab NAME|js { }` / `run in TAB_REF js { }` — context word placed before the block for visibility at the top of long blocks. Now `run in browser` / `run in FRAME`.
- `load globally` — chosen over `in global`, `in root`, `in main`, `in session`; an adverb, consistent with other modifiers.
- `context.listeners` + `context.timers`, `context.afters`, `context.scheduled` — collapsed to `context.handlers`: plain English, covers both, readable by non-developers.

---

## Verb Set

`click`, `type`, `scroll`, `navigate`, `wait`, `hover`, `drag`, `drop`, `focus`, `blur`, `press`, `upload`, `clear`, `find`, `screenshot`, `download` — the initial list; see the spec for the current set.

`click` handles checkboxes, radio buttons and select options by element context. Context switching is always locally visible through `within` (which accepts tab references), never a global hijack. Assertions use `verify`.

**Earlier revisions:**
- `check` and `select` — rejected. Dedicated verbs would give idempotency (`check` = "ensure checked" rather than "toggle"), but the simplicity of one `click` won.
- `switch` for tabs — rejected. A global context hijack creates hidden side effects; you'd have to read the whole file to know what context you're in. The `goto` problem for context management.
- `assert` / `expect` — rejected. xUnit baggage, and they imply error-throwing behavior. `verify` describes what actually happens: recording a result.
- `intercept` — removed in favor of event handlers (see Event Listeners).
- `read` and `count` — removed in favor of property access on refs (`.text`, `.length`, possessive form).

---

## Scoping — `within` / `in` / `scope`

- `within` sets the default context for a block and restores it when the block closes. The implicit root context is always the first page.
- Single-statement bodies work without braces; multiple statements require `{}`. Same rule for `if`, `while`, `until`, `for`.
- `in` as an inline suffix overrides context for a single action and chains left-to-right: `click $(.btn) in $(.modal) in $(.overlay)`.
- `scope` updates the active context within the current `within` stack frame, for dynamic switching without nesting:

```
scope = $(.modal)
type "value" in $([name="email"])

prev = scope
scope = $(.form)
type "value" in $([name="email"])
scope = prev
```

`within` earns its place for known boundaries and automatic cleanup; `scope` is for dynamic switching, save/restore, and loop-friendly context management.

**Earlier revisions:**
- `with` — renamed to `within`; reads more naturally and avoids confusion with Python/Ruby's `with`.
- `in` chain direction — right-to-left matches speech ("in the modal, in the overlay, click"), but left-to-right is easier to parse unambiguously and matches verb-first reading order.
- `scope` added to solve "within hell" — deeply nested `within` blocks when context needs to switch dynamically.

---

## Selectors

CSS and XPath inside a `$()` fence. `$` is already burned into developer muscle memory from jQuery and devtools, and makes selectors visually distinct from variables and keywords. Non-devs learn it as "the thing that points at something on the page."

No invented selector syntax — the institutional knowledge behind CSS and XPath is impossible to compete with; the goal is handrails, not a replacement selector engine.

**Earlier revisions:**
- Friendly alternatives (text matching, role-based, label-based, ordinal) — deferred. Spec note: "Simpler selector syntax TBD when simpler users come along."
- `()` fence — unambiguous to parse, but `click(.btn)` looks like a function call. Replaced by `$()`.

---

## Statement Termination

A new statement starts with a keyword or assignment. A line starting with anything else continues the previous statement. No terminator character.

**Earlier revisions:**
- Options weighed:
  - `.` — collides with property access.
  - `;` — "looks like code, not human notes."
  - `,` — reserved as a separator in `verify all { }` and `for` range syntax.
  - Whitespace sensitivity — rejected outright.
  - Soft wrap — "a curse from hell, I refuse to allow it to be used in any discussion of my language design."
  - Verb-as-terminator — breaks when variable names start continuation lines.
- `...` suffix continuation — the lexer joined lines around `...`; a newline without it terminated the statement.
- `...` removed — once `$()` fenced selectors, a bare word before `$()` could only be a modifier, never a new statement, so the keyword-or-assignment rule became enough.

---

## `define`

All definitions use one keyword: `define [NAMESPACE] [CONTEXT] [LANG] NAME(args) {}`. A verb, fitting the verb-first design, and it signals "declaration" to the hoisting system without special-casing.

Three orthogonal axes, all combinations valid:
- `LANG` — `function` (Writ&Spec body) or `js` (JavaScript body).
- `CONTEXT` — `browser` (optional). Bakes the execution environment into the definition; the call site is still `run NAME`. `in browser` at a call site is for anonymous blocks only. `define browser function NAME(){}` means Writ&Spec statements translated for browser execution.
- `NAMESPACE` — `behavior`, or `is.`/`has.` via dot notation on the name.

**Hoisting:** definitions can be used anywhere in the file. Definitions that reference each other must appear in declaration order relative to each other.

**`this`:** always set by the runtime, never passed as an argument. In `after`/`before` blocks it's the event payload; in the main flow it's the current page or `within` context.

**Open gap — call-site interactivity:** a function's context is captured at its definition site (closure), so it can't reach the tab/session/browser active at its call site. Current direction is `within current tab { }` / `within current session { }` (siblings of `new tab`/`new session`) inside the definition. Call-site syntax (`run x() in this` / `in here`) is still considered for symmetry, with hesitation about giving `in` special-case handling to override a descendant call's context. Either way it needs a dynamic side-channel, separate from closures and regular variables, not yet designed.

**Earlier revisions:**
- Separate `function`, `js`, `interval NAME {}` and `movement NAME {}` keywords — collapsed into `define`; the profile keywords were just namespaced definitions.
- `js NAME(args) in tab { }` — proposed sugar for `function NAME() { return run in tab js { ... } }`. Resolved by the `CONTEXT` axis: `define browser js NAME(){}`.

---

## Errors and Termination

**Errors** are unexpected execution failures. The runtime throws them; `try { }` — same shape as `run`, as its error-swallowing counterpart — swallows them, with an optional `after error { }` handler (same hoisting rules as other listeners). Without a handler, errors are silently discarded. `try` also swallows inabilities (see `verify` and `must`). `must` escalates inabilities, not errors, to suite-level failure regardless of surrounding `try`.

```
try {
    click $(.might-not-exist)

    after error {
        log "element not found, continuing"
    }
}
```

**Authored termination:**
- `stop suite` — stop the current suite, mark it failed. Sibling and parent suites continue.
- `stop app` — stop the entire run. Exits with code 1.
- `dev exit(N)` — stop with a specific exit code. CI and tooling integration only.

`dev` is a built-in invocation keyword (parallel to `run`) scoped to a fixed, non-extensible set of developer tools: `dev exit()`, `dev trace()`, `dev throw()`.

**Earlier revisions:**
- `error "message"` (fatal if uncaught), `error "message" and exit` (always fatal), `exit` (clean stop). A full logging suite (`log`, `warn`, `error`, `debug`) was briefly considered before recognizing it reinvented console logging.
- `error` retired — replaced by `fail` (catchable throw), `abort` (uncatchable, exits 1), `exit [N]`.
- `fail` and `abort` removed — exception-as-flow-control is an antipattern even for developers; `fail` was a `try`/catch gate that belonged in neither the script layer nor infrastructure. Split into errors vs authored termination.
- `try` with `when error { }` — renamed with the `when` → `after` change.

---

## Statement Joins — removed

No statement joins. Two statements are two lines; conditional follow-ups use `if`. `or` is expression-only — it links conditions in `if`, `while`, `until`, `any`/`all`, and `verify by` clauses.

**Earlier revisions:**
- `,` as a sequential join and `or` as a conditional join, to chain `log` before a terminal (`log "context", fail`).
- Removed — joins were code-golfing `if` and created ambiguity with `,` in `for` destructuring, range steps, `all`/`any` blocks and arguments. `log ..., fail` became two lines; `verify ... or log ..., abort` became an `if cant verify` block.

---

## `verify` and `must`

`verify` is a soft recorder: label first, `by` introduces the proof, and it always continues regardless of pass/fail. The two-line form is the recommended style — reads like structured documentation.

```
verify "dashboard visible"
by $(.dashboard) is visible
```

`verify` records the result and returns a boolean, so it works in `if`. `cant verify` negates the check result — true when the check fails — not the condition itself (inverting the condition would change what's tested).

**Inability:** a statement the page won't allow — missing element, timeout, failed navigation — is an inability, distinct from an error (a script bug: unknown variable, type mismatch). `can` attempts a statement and turns inability into a boolean: `true` if it completed, `false` if it couldn't. `cant` negates. On `verify`, `can` adds nothing — verify already returns its own boolean.

```
if can click $(.cookie-banner .dismiss)
    log "banner dismissed"
```

```
if verify "login visible" by $(.login) is visible
    run loginFlow()

if cant verify "user visible" by $(.user) is visible {
    log $(.profile).html
    dev exit(2)
}
```

`must` is a universal hard-requirement modifier — `can` plus a consequence. It works on any statement and stops the current suite when the statement is unable or its check is false, regardless of surrounding `try`. Errors pass through `must` untouched; a script bug is not a failed requirement:

```
must verify "submit enabled"
by $(.submit) isnt disabled

must click $(.submit)
must run login()
```

`must verify` is for no-branch failure; `if cant verify` is for custom failure paths.

**Earlier revisions:**
- `verify CONDITION as "label" or exit` — the label came last, so you had to read the whole line to know what was asserted.
- Label-first with `by` — adopted for scannability.
- `verify` split into soft `verify` and hard `must`.
- `can` as a superficial affirmative, only valid on `verify` — given meaning once inability was separated from errors; now valid on any statement `must` accepts.
- Rejected along the way: `check` as a soft assertion verb (unnecessary third verb), `or abort` chaining (statement joins removed), `else`/`otherwise` as a failure branch (superseded by `if cant verify`), `on fail {}` block (less natural than `if cant verify`), `result = verify ...` then `if result failed` (feels like code, obscures intent).

---

## State Conditions

`is` / `isnt` / `isn't` and `has` / `hasnt` / `hasn't` are aliases; apostrophe forms normalize away. Same pattern for `cant` / `can't`.

- `is visible`, `is hidden`, `is inview`, `is enabled`, `is disabled`, `is checked`, `is focused`, `is missing`
- `has text`, `has value`, `has class`, `has attribute`

Custom states extend these through `is.` / `has.` definitions (see Custom State Functions).

**Earlier revisions:**
- `exists` as a postfix verb — dropped; inconsistent with everything else being `is ADJECTIVE`. `is missing` / `isn't missing` chosen, with `missing` over `absent` because it's how people actually say it.
- `is on screen` — two words, breaks the single-word pattern; `inview` chosen. Its distinction from `is visible` was contested ("subtle, but if you're testing ADA...") — an element can be `visibility: visible` but scrolled out of the viewport, which is an accessibility violation.

---

## Property Access

Two forms with different register, one concept:

```
item.text           // dot notation
item's text         // possessive
$(.price).attribute("data-value")
$(.price)'s attribute "data-value"    // yes, this is in the language
vars.user.name
vars's user's name   // deeply cursed, fully supported
```

The possessive form has "a complete disregard for programming languages everywhere" — unhinged enough to be memorable, and it draws attention to the plain-English goal.

- Refs: `.text`, `.html`, `.value`, `.attribute("name")`, `.parent`, `.children`
- Collections: `.first`, `.last`, `.length`, `[index]`

**Earlier revisions:**
- `get text from item` — a verbose form for non-developers ("get text from" reads like instructions, `.text` reads like code). Dropped; two forms are enough.
- `then` piping — started as left-to-right chained finds, drifted into filter/collect/map (basically designing SQL). Abandoned; `find $(x) in $(a) in $(b)` already works.

---

## Iteration

`for` with explicit destructuring. Fits the preposition family (`while`, `until`, `within`) that sets up a scoped condition; iteration doesn't need a verb because the actions live inside the block.

```
for item in items { }
for key, value in vars.config { }
for i in range 0 to 100 { }
for i in range 0, +4 to 100 { }
```

Range steps use comma interval notation — `+`/`-` makes direction explicit, and the comma is already a separator in other fenced contexts. `stop` / `skip` are loop control, plain-English replacements for `break` / `continue`.

**Earlier revisions:**
- `each`, `loop each ... from`, `with each`, `loop items as item` — all considered before `for`.
- `key` as a magic word holding the current index or property name — replaced by destructuring.
- Range step syntax — `step` ("too code-sounding"), `by` ("too fragmented"), `every N`, `skipping N`, `in steps of N`, `0(+3)`, `0+3` all rejected; the rest were too long or ambiguous with expressions.

---

## Navigate

All navigation under one verb: `navigate to URL`, `navigate back`, `navigate forward`, `navigate reload`. `navigate to URL in TAB` targets a tab, consistent with `in` everywhere else.

**Earlier revisions:**
- Bare `back` / `forward` statements — looked like variable references.

---

## Scroll

`scroll to DESTINATION` — always requires a destination: a selector or `top` / `bottom` / `left` / `right`. `in` scopes to a container.

```
scroll to $(.footer)
scroll to $(.footer) in $(.sidebar)
scroll slowly to $(.footer) in $(.sidebar)
```

**Earlier revisions:**
- Unary `scroll $(selector)` (scroll element to its end) — dropped.

---

## `new session` / `new incognito`

`session` is canonical, `incognito` an alias. Key use case: testing that logged-in user data doesn't leak into unauthenticated sessions.

---

## Units of Measurement

**Time:** `ms`, `s`/`second(s)`, `m`/`min`/`minute(s)`, `h`/`hr`/`hour(s)`. Chainable, order not enforced, spaces allowed, singular and plural both valid. Base unit `ms`; mixed units resolve to the smallest to avoid fractions. Durations participate in expressions like any other value. No days — absurd for browser automation.

**Distance:** `px` (base, always concrete), `cm`/`mm`/`in` (resolved against browser DPI at runtime).

---

## Comments

- `- note: inline comment` — single line; the dash prefix aids visual scanning.
- `--- note: ... ---` — multi-paragraph block for documentation. The language owns `---` entirely; unlike Markdown it doesn't need it for horizontal rules.

---

## Test Structure

`test suite "name" { }` — nested named groupings. No `test` wrapper and no setup/teardown lifecycle hooks (`after`/`before` here are event listeners, not lifecycle hooks). The language describes what happened and what the results were; scaffolding and teardown are an ops concern handled outside it.

**Earlier revisions:**
- `describe` — rejected as poor wording and xUnit baggage.
- `suite` — considered; `test suite` as a two-word keyword won as plain English that's immediately understood.

---

## Reporting

Three events: `suite:start`, `suite:update`, `suite:end`. `suite:update` carries the full results set at that point in time — undefined for anything not yet reached. ("That's a lot of data to continuously send." / "I've never seen a test suite that had 100mb of test results.")

```json
{
  "name": "Login Flow",
  "type": "suite",
  "duration": { "relative": 1203, "absolute": 1203 },
  "results": [
    {
      "name": "dashboard visible",
      "type": "assertion",
      "success": true,
      "duration": { "relative": 342, "absolute": 567 },
      "error": null
    }
  ]
}
```

- `duration.relative` — time since the previous assertion or suite start.
- `duration.absolute` — time since suite start.
- `type: "assertion"` — not "verify" (avoids coupling to the keyword) and not "test" (conflicts with `test suite`).

---

## String Concatenation

`..` concatenates; `+` is numeric only, avoiding the JS trap where `+` silently coerces types.

```
"Hello " .. vars.username
"Page: " .. vars.page .. " of " .. vars.total
```

**Deferred:** template strings. The `@"..."` fence was the original design, but `@` is already used for keyword-tagging and the fence/interpolation delimiters need more thought. `..` covers all practical cases meanwhile.

---

## Open / Deferred

- **File management:** `download`, `upload`, `screenshot` in the spec's WIP section. Open questions around files as first-class references, properties, and reporting integration.
- **Simpler selector syntax:** deliberately deferred (see Selectors).
- **Filtering `next`:** a way to filter which event a `next` / `every` matches. No syntax direction implied.
- **`em`/`rem`/`vw`/`vh` distance units:** future consideration.
- **`this` vs `scope`:** `this` is described as the event payload in listener blocks and the current page/`within` context elsewhere, and separately as an alias of `scope`. Needs reconciling.
