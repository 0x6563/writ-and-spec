# What Am I Doing Here

## `run` / `load`

Not sure about the shape of `run` and `load`. A bare `run { … }` is really a block — scoped statements, handlers cleaned up at the end — so it wants to be `type: "block"` like everything else that owns statements, but `run login()` and `run in browser js { … }` aren't, which means either it splits into a block form and a statement form, or calls and JS get forced into a single-item statement array they don't really belong in. On top of that, `run` and `load` are both clunky as call handlers, and the difference between them isn't clear — `load` returns the context and `run` doesn't, but nothing about the syntax tells you that. `must run` / `mustn't run` only add to it, since "succeeded" for a run just means "didn't throw." All around messy, and I'm unsatisfied with it.
