import * as assert from 'assert';
import * as vscode from 'vscode';
import { findImportedStylesheets, isStylePath, resolveImportPath } from '../importResolver';

suite('importResolver', () => {
    test('detects relative stylesheet imports', async () => {
        const content = `
import React from 'react';
import './styles.scss';
import { something } from './utils';
import vars from './variables.css';
const theme = import('./theme.css');
`;
        const doc = await vscode.workspace.openTextDocument({ language: 'typescript', content });
        const imports = findImportedStylesheets(doc);
        const paths = imports.map(i => i.uri.path);

        assert.strictEqual(imports.length, 3);
        assert.ok(paths.some(p => p.endsWith('styles.scss')));
        assert.ok(paths.some(p => p.endsWith('variables.css')));
        assert.ok(paths.some(p => p.endsWith('theme.css')));
    });

    test('ignores non-style imports', async () => {
        const content = `import React from 'react';\nimport helper from './helper';`;
        const doc = await vscode.workspace.openTextDocument({ language: 'typescript', content });
        const imports = findImportedStylesheets(doc);
        assert.strictEqual(imports.length, 0);
    });

    test('deduplicates repeated imports', async () => {
        const content = `import './a.scss';\nimport './a.scss';`;
        const doc = await vscode.workspace.openTextDocument({ language: 'typescript', content });
        const imports = findImportedStylesheets(doc);
        assert.strictEqual(imports.length, 1);
    });

    test('isStylePath recognizes style extensions', () => {
        assert.strictEqual(isStylePath('./foo.scss'), true);
        assert.strictEqual(isStylePath('./foo.css'), true);
        assert.strictEqual(isStylePath('./foo.sass'), true);
        assert.strictEqual(isStylePath('./foo.less'), true);
        assert.strictEqual(isStylePath('./foo.js'), false);
        assert.strictEqual(isStylePath('./foo.tsx'), false);
    });

    test('resolveImportPath resolves relative paths', () => {
        const docUri = vscode.Uri.parse('file:///workspace/src/components/Button.tsx');
        const resolved = resolveImportPath(docUri, '../styles.scss');
        assert.ok(resolved);
        assert.strictEqual(resolved!.path, '/workspace/src/styles.scss');
    });

    test('resolveImportPath returns undefined for bare imports', () => {
        const docUri = vscode.Uri.parse('file:///workspace/src/components/Button.tsx');
        const resolved = resolveImportPath(docUri, 'some-package/styles.css');
        assert.strictEqual(resolved, undefined);
    });
});
