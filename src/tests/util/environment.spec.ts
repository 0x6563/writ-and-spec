import { describe, it } from 'node:test';
import { readFile } from 'node:fs/promises';
import { expect } from 'chai';

// The repo stores files with LF line endings. Git for Windows defaults core.autocrlf to true,
// which rewrites them to CRLF on checkout. Test inputs read from a CRLF working copy parse
// differently (e.g. \r\n kept inside JS bodies), so parsing tests fail for reasons unrelated
// to the code under test. line-endings.txt is committed with LF; if it has CR locally, the
// checkout converted it.

describe('Line Endings', function () {
    it('should match lf line endings', async function () {
        const content = await readFile(new URL('./line-endings.txt', import.meta.url), 'utf-8');
        expect(content.includes('\r'), 'Local line endings do not match the repository (LF)').to.be.false;
    });
});
