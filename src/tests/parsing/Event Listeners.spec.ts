// #region node:test harness (stripped for Grammar-Well Studio)
import { describe, it } from 'node:test';
import { expect } from 'chai';
import { parseSpecInput } from '../util/parse-spec-input.ts';
import type { AST } from '../../types/ast.d.ts';
const { error, result: rawResult } = await parseSpecInput(import.meta.url);
const result = rawResult as AST.Script[];
// #endregion

// #region ast-builder (inlined for Grammar-Well Studio)
import { selector, event, click, eventListener, nextEvent, closeAction, runStatement, call } from '../util/ast-builder.ts';
// #endregion

describe('Event Listeners', function () {
	it('should not error', function () {
		expect(error).to.be.undefined;
	});

	it('should not be ambigous', function () {
		expect(result).to.be.an('array');
		expect(result.length).to.equal(1);
	});

	it('should parse after with a bare channel event', function () {
		expect(result[0].block.data.hoisted[0]).to.deep.equal(
			eventListener('after', event('popup', 'opened'), [closeAction('popup')])
		);
	});

	it('should parse before with a bare channel event', function () {
		expect(result[0].block.data.hoisted[1]).to.deep.equal(
			eventListener('before', event('tab', 'closed'), [runStatement(call('cleanup', []))])
		);
	});

	it('should parse after next as a next expression target', function () {
		expect(result[0].block.data.hoisted[2]).to.deep.equal(
			eventListener('after', nextEvent(event('popup', 'opened')), [click('right', undefined, selector('.accept'))])
		);
	});

	it('should run now-prefixed listeners in place instead of hoisting them', function () {
		expect(result[0].block.data.statements[0]).to.deep.equal(
			eventListener('after', event('dialog', 'opened'), [click('right', undefined, selector('.ok'))], true)
		);
	});
});
