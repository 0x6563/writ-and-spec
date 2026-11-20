// #region node:test harness (stripped for Grammar-Well Studio)
import { describe, it } from 'node:test';
import { expect } from 'chai';
import { parseSpecInput } from '../util/parse-spec-input.ts';
import type { AST } from '../../types/ast.d.ts';
const { error, result: rawResult } = await parseSpecInput(import.meta.url);
const result = rawResult as AST.Block.Script[];
// #endregion

// #region ast-builder (inlined for Grammar-Well Studio)
import { importNode, logStatement, script } from '../util/ast-builder.ts';
// #endregion

describe('Imports', function () {
	it('should not error', function () {
		expect(error).to.be.undefined;
	});

	it('should not be ambigous', function () {
		expect(result).to.be.an('array');
		expect(result.length).to.equal(1);
	});

	it('should separate imports from statements', function () {
		expect(result[0]).to.deep.equal(
			script([logStatement('done')], [importNode('shared/functions'), importNode('shared/behaviors')])
		);
	});
});
