import * as assert from 'assert';
import * as vscode from 'vscode';
import { CssUsageHoverProvider } from '../cssUsageHoverProvider';
import { CssIndexer } from '../cssIndexer';

function createMockDocument(content: string, languageId = 'css', uri = 'file:///test.css'): vscode.TextDocument {
    return {
        getText: (range?: vscode.Range) => {
            if (!range) return content;
            const lines = content.split('\n');
            const startLine = lines[range.start.line] || '';
            return startLine.substring(range.start.character, range.end.character);
        },
        languageId,
        uri: { toString: () => uri } as any,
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
        getWordRangeAtPosition: (pos: vscode.Position, regex: RegExp) => {
            const line = content.split('\n')[pos.line] || '';
            const match = regex.exec(line);
            if (!match) return undefined;
            return new vscode.Range(
                new vscode.Position(pos.line, match.index),
                new vscode.Position(pos.line, match.index + match[0].length)
            );
        },
    } as vscode.TextDocument;
}

suite('cssUsageHoverProvider', () => {
    let indexer: CssIndexer;
    let provider: CssUsageHoverProvider;

    setup(() => {
        indexer = new CssIndexer();
        indexer['index'].clear();
        indexer['templateFiles'] = [];
        indexer['fileContentCache'].clear();
        provider = new CssUsageHoverProvider(indexer);
    });

    test('returns undefined when no usages found', async () => {
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const doc = createMockDocument(css, 'css', 'file:///test.css');
        const hover = await provider.provideHover(
            doc,
            new vscode.Position(0, 1),
            new vscode.CancellationTokenSource().token
        );

        assert.strictEqual(hover, undefined);
    });

    test('returns hover when usages exist', async () => {
        // Index a CSS class
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        // Add a template file to templateFiles and cache its content
        const templateUri = { toString: () => 'file:///test.html' } as any;
        indexer['templateFiles'] = [templateUri];
        indexer['fileContentCache'].set('file:///test.html', ['<button class="btn">Click</button>']);

        const doc = createMockDocument(css, 'css', 'file:///test.css');
        const hover = await provider.provideHover(
            doc,
            new vscode.Position(0, 1),
            new vscode.CancellationTokenSource().token
        );

        assert.ok(hover, 'Should return a hover when usages are found');
        const contents = Array.isArray(hover!.contents) ? hover!.contents[0] : hover!.contents;
        const markdown = contents as vscode.MarkdownString;
        assert.ok(markdown.value.includes('btn'), 'Should mention the class name');
    });

    test('groups usages by file', async () => {
        indexer['processCssText']('.card { display: flex; }', 'file:///styles.css', '.css', 0);

        const templateUri1 = { toString: () => 'file:///a.html' } as any;
        const templateUri2 = { toString: () => 'file:///b.html' } as any;
        indexer['templateFiles'] = [templateUri1, templateUri2];
        indexer['fileContentCache'].set('file:///a.html', ['<div class="card">A</div>']);
        indexer['fileContentCache'].set('file:///b.html', ['<span class="card">B</span>']);

        const doc = createMockDocument('.card { display: flex; }', 'css', 'file:///styles.css');
        const hover = await provider.provideHover(
            doc,
            new vscode.Position(0, 1),
            new vscode.CancellationTokenSource().token
        );

        assert.ok(hover);
        const contents = Array.isArray(hover!.contents) ? hover!.contents[0] : hover!.contents;
        const markdown = contents as vscode.MarkdownString;
        assert.ok(markdown.value.includes('2 files'), 'Should report 2 files');
    });

    test('deduplicates lines within the same file', async () => {
        indexer['processCssText']('.item { margin: 0; }', 'file:///test.css', '.css', 0);

        const templateUri = { toString: () => 'file:///test.html' } as any;
        indexer['templateFiles'] = [templateUri];
        indexer['fileContentCache'].set('file:///test.html', [
            '<div class="item">A</div>',
            '<span class="item">B</span>',
        ]);

        const doc = createMockDocument('.item { margin: 0; }', 'css', 'file:///test.css');
        const hover = await provider.provideHover(
            doc,
            new vscode.Position(0, 1),
            new vscode.CancellationTokenSource().token
        );

        assert.ok(hover);
        const contents = Array.isArray(hover!.contents) ? hover!.contents[0] : hover!.contents;
        const markdown = contents as vscode.MarkdownString;
        assert.ok(markdown.value.includes('test.html'), 'Should mention the file');
    });

    test('returns undefined for non-existent class', async () => {
        const doc = createMockDocument('.unused { color: blue; }', 'css', 'file:///test.css');
        const hover = await provider.provideHover(
            doc,
            new vscode.Position(0, 1),
            new vscode.CancellationTokenSource().token
        );

        assert.strictEqual(hover, undefined);
    });

    test('shows truncated long lines', async () => {
        indexer['processCssText']('.long { width: 100%; }', 'file:///test.css', '.css', 0);

        const templateUri = { toString: () => 'file:///test.html' } as any;
        indexer['templateFiles'] = [templateUri];
        const longLine = '<div class="long">' + 'x'.repeat(100) + '</div>';
        indexer['fileContentCache'].set('file:///test.html', [longLine]);

        const doc = createMockDocument('.long { width: 100%; }', 'css', 'file:///test.css');
        const hover = await provider.provideHover(
            doc,
            new vscode.Position(0, 1),
            new vscode.CancellationTokenSource().token
        );

        assert.ok(hover);
        const contents = Array.isArray(hover!.contents) ? hover!.contents[0] : hover!.contents;
        const markdown = contents as vscode.MarkdownString;
        assert.ok(markdown.value.includes('…'), 'Should truncate long lines with ellipsis');
    });
});
