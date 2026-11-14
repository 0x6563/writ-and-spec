export class TestSuite {
    results: (TestSuite | TestSuiteResult)[] = [];
    started: number = Date.now();
    ended!: number;
    success = true;

    constructor(public label: string, private parent?: TestSuite) { }

    log(label: string, success: boolean) {
        if (!success)
            this.success = false;
        this.results.push({ label, success, timestamp: Date.now() });
    }

    sub(label: string) {
        const sub = new TestSuite(label, this);
        this.results.push(sub);
        return sub;
    }

    end() {
        if (!this.ended) {
            this.ended = Date.now();
            if (this.parent?.success && !this.success) {
                this.parent.success = false;
            }
        }
        return this.parent;
    }

    static Root() {
        return new TestSuite('');
    }
}

interface TestSuiteResult {
    label: string;
    success: boolean;
    timestamp: number;
}
