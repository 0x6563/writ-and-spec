import type { Runtime } from "../types/runtime.ts";
import { TestSuite } from "./test-suite.ts";
import type { Browser } from "./browser.ts";
import type { AST } from "../types/ast.d.ts";

export class Context {
    browser: Browser;
    variables: ContextVariables;
    testsuite: TestSuite;
    lifecycles: ContextLifecycle = { initialize: [], destroy: [] };

    constructor(parent: ContextConfig | Context) {
        this.testsuite = parent.testsuite;
        this.browser = parent.browser;
        this.variables = new ContextVariables(parent.variables);
    }

    fork() {
        return new Context(this);
    }

    async destroy() {
        for (const action of this.lifecycles.destroy) {
            await action();
        }
    }

    static async Root(browser: Browser) {
        const context = new Context({ testsuite: TestSuite.Root(), variables: ContextVariables.Root(), browser });
        context.variables.define('this', { type: 'value', value: await browser.tab() as any });
        context.variables.define('is', { type: 'value', value: {} });
        context.variables.define('has', { type: 'value', value: {} });
        return context;
    }

}

class ContextVariables {

    variables: { [key: string]: ScopeVariable };

    constructor(private parent: ContextConfig['variables']) {
        this.variables = { ...parent.variables };
    }

    define(name: string, value: Runtime.Value) {
        this.variables[name] = { value };
    }

    get(key: string): Runtime.Value | undefined {
        return this.variables[key]?.value ?? this.parent.get(key);
    }

    set(key: string, value: Runtime.Value) {
        if (key in this.variables) {
            this.variables[key].value = value;
        } else {
            this.define(key, value);
        }
    }

    static Root() {
        return { variables: {}, get: (key: string) => undefined };
    }
}


interface ContextConfig {
    browser: Browser;
    variables: { variables: { [key: string]: ScopeVariable }, get(key: string): Runtime.Value | undefined };
    testsuite: TestSuite;
}

export interface ScopeVariable {
    value: Runtime.Value;
}

interface ContextLifecycle {
    initialize: LifecycleAction[];
    destroy: LifecycleAction[];
}

type LifecycleAction = (() => Promise<void> | void);