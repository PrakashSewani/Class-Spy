import * as assert from 'assert';
import * as vscode from 'vscode';
import { CssDefinitionProvider } from '../definitionProvider';
import { CssIndexer } from '../cssIndexer';

function createMockDocument(content: string, languageId = 'html'): vscode.TextDocument {
    return {
        getText: () => content,
        languageId,
        uri: vscode.Uri.parse('file:///test.html'),
        offsetAt: (pos: vscode.Position) => {
            const lines = content.split('\n');
            let offset = 0;
            for (let i = 0; i < pos.line; i++) {
                offset += lines[i].length + 1;
            }
            return offset + pos.character;
        },
        lineAt: (pos: vscode.Position | number) => {
            const line = typeof pos === 'number' ? pos : pos.line;
            const text = content.split('\n')[line] || '';
            return { text } as any;
        },
        positionAt: (offset: number) => {
            const lines = content.split('\n');
            let currentOffset = 0;
            for (let i = 0; i < lines.length; i++) {
                const lineLength = lines[i].length + 1;
                if (currentOffset + lineLength > offset) {
                    return new vscode.Position(i, offset - currentOffset);
                }
                currentOffset += lineLength;
            }
            return new vscode.Position(lines.length - 1, 0);
        },
        getWordRangeAtPosition: (pos: vscode.Position, regex?: RegExp) => {
            const line = content.split('\n')[pos.line] || '';
            const re = regex || /\w+/;
            const globalRe = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
            let match: RegExpExecArray | null;
            while ((match = globalRe.exec(line)) !== null) {
                const start = match.index;
                const end = start + match[0].length;
                if (pos.character >= start && pos.character <= end) {
                    return new vscode.Range(
                        new vscode.Position(pos.line, start),
                        new vscode.Position(pos.line, end)
                    );
                }
            }
            return undefined;
        },
    } as vscode.TextDocument;
}

suite('definitionProvider', () => {
    let indexer: CssIndexer;
    let provider: CssDefinitionProvider;

    setup(() => {
        indexer = new CssIndexer();
        provider = new CssDefinitionProvider(indexer);
    });

    test('returns locations for known class', async () => {
        indexer['processCssText']('.btn { color: red; }', 'file:///styles.css', '.css', 0);

        const doc = createMockDocument('<div class="btn"></div>');
        const result = await provider.provideDefinition(
            doc,
            new vscode.Position(0, 13),
            new vscode.CancellationTokenSource().token
        );

        assert.ok(result);
        const locations = Array.isArray(result) ? result : [result];
        assert.strictEqual(locations.length, 1);
        assert.strictEqual((locations[0] as vscode.Location).uri.toString(), 'file:///styles.css');
    });

    test('returns undefined for unknown class', async () => {
        const doc = createMockDocument('<div class="missing"></div>');
        const result = await provider.provideDefinition(
            doc,
            new vscode.Position(0, 15),
            new vscode.CancellationTokenSource().token
        );
        assert.strictEqual(result, undefined);
    });

    test('returns undefined outside class attribute', async () => {
        indexer['processCssText']('.btn { color: red; }', 'file:///styles.css', '.css', 0);
        const doc = createMockDocument('<div id="btn"></div>');
        const result = await provider.provideDefinition(
            doc,
            new vscode.Position(0, 10),
            new vscode.CancellationTokenSource().token
        );
        assert.strictEqual(result, undefined);
    });
});
