import * as assert from 'assert';
import * as vscode from 'vscode';
import { sortDefinitionsByRelevance } from '../definitionSort';
import { CssDefinition } from '../cssIndexer';

function makeDef(uri: string): CssDefinition {
    return {
        uri,
        line: 0,
        startLine: 0,
        startChar: 0,
        endLine: 0,
        endChar: 10,
        selector: '.btn',
        text: '.btn { color: red; }'
    };
}

function createMockDocument(content: string, uri: string): vscode.TextDocument {
    return {
        getText: () => content,
        uri: vscode.Uri.parse(uri),
        offsetAt: () => 0,
        lineAt: () => ({ text: content } as any),
        positionAt: () => new vscode.Position(0, 0),
    } as unknown as vscode.TextDocument;
}

suite('definitionSort', () => {
    test('prefers same file, then imported, then others', () => {
        const content = `import './local.scss';\n<div className="btn">`;
        const doc = createMockDocument(content, 'file:///workspace/src/Button.tsx');
        const defs = [
            makeDef('file:///workspace/src/other.scss'),
            makeDef('file:///workspace/src/local.scss'),
            makeDef('file:///workspace/src/Button.tsx'),
        ];

        const sorted = sortDefinitionsByRelevance(defs, doc);
        assert.strictEqual(sorted[0].uri, 'file:///workspace/src/Button.tsx');
        assert.strictEqual(sorted[1].uri, 'file:///workspace/src/local.scss');
        assert.strictEqual(sorted[2].uri, 'file:///workspace/src/other.scss');
    });
});
