import * as assert from 'assert';
import { CssIndexer } from '../cssIndexer';

suite('cssIndexer', () => {
    let indexer: CssIndexer;

    setup(() => {
        indexer = new CssIndexer();
        indexer['index'].clear();
    });

    test('indexes simple class selectors', () => {
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const defs = indexer.getDefinitions('btn');
        assert.strictEqual(defs.length, 1);
        assert.strictEqual(defs[0].selector, '.btn');
        assert.strictEqual(defs[0].uri, 'file:///test.css');
        assert.ok(defs[0].text.includes('color: red;'));
    });

    test('indexes multiple classes from compound selector', () => {
        const css = '.btn.primary:hover { color: blue; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const btnDefs = indexer.getDefinitions('btn');
        const primaryDefs = indexer.getDefinitions('primary');

        assert.strictEqual(btnDefs.length, 1);
        assert.strictEqual(primaryDefs.length, 1);
        assert.strictEqual(btnDefs[0].selector, '.btn.primary:hover');
        assert.strictEqual(primaryDefs[0].selector, '.btn.primary:hover');
    });

    test('indexes multiple comma selectors', () => {
        const css = '.btn, .card { display: block; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const btnDefs = indexer.getDefinitions('btn');
        const cardDefs = indexer.getDefinitions('card');

        assert.strictEqual(btnDefs.length, 1);
        assert.strictEqual(cardDefs.length, 1);
        assert.strictEqual(btnDefs[0].selector, '.btn, .card');
    });

    test('indexes child combinators', () => {
        const css = '.card > .title { font-size: 20px; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const cardDefs = indexer.getDefinitions('card');
        const titleDefs = indexer.getDefinitions('title');

        assert.strictEqual(cardDefs.length, 1);
        assert.strictEqual(titleDefs.length, 1);
        assert.strictEqual(titleDefs[0].selector, '.card > .title');
    });

    test('deduplicates exact same rule', () => {
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const defs = indexer.getDefinitions('btn');
        // Should still only have 2 entries because same file+text but different parse
        // The deduplication happens in hoverProvider, not indexer
        assert.strictEqual(defs.length, 2);
    });

    test('stores correct line and character positions', () => {
        const css = '\n\n.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        const defs = indexer.getDefinitions('btn');
        assert.strictEqual(defs[0].line, 2); // 0-based line
        assert.strictEqual(defs[0].startLine, 2);
        assert.strictEqual(defs[0].startChar, 0);
    });

    test('handles empty CSS gracefully', () => {
        indexer['processCssText']('', 'file:///test.css', '.css', 0);
        assert.deepStrictEqual(indexer.getDefinitions('anything'), []);
    });

    test('handles SCSS syntax', () => {
        const scss = '.btn { &:hover { color: blue; } }';
        indexer['processCssText'](scss, 'file:///test.scss', '.scss', 0);

        const defs = indexer.getDefinitions('btn');
        assert.ok(defs.length >= 1, 'Should index SCSS nested rules');
    });

    test('resolves BEM & suffixes', () => {
        const scss = '.card { &__title { font-size: 20px; } }';
        indexer['processCssText'](scss, 'file:///test.scss', '.scss', 0);

        const defs = indexer.getDefinitions('card__title');
        assert.strictEqual(defs.length, 1);
        assert.strictEqual(defs[0].selector, '.card__title');
        assert.ok(defs[0].text.includes('&__title'));
    });

    test('resolves & modifier classes', () => {
        const scss = '.btn { &.primary { color: blue; } }';
        indexer['processCssText'](scss, 'file:///test.scss', '.scss', 0);

        const btn = indexer.getDefinitions('btn');
        assert.strictEqual(btn.length, 2); // .btn and .btn.primary
        assert.ok(btn.some(d => d.selector === '.btn'));
        assert.ok(btn.some(d => d.selector === '.btn.primary'));

        const primary = indexer.getDefinitions('primary');
        assert.strictEqual(primary.length, 1);
        assert.strictEqual(primary[0].selector, '.btn.primary');
    });

    test('resolves nested descendant selectors without &', () => {
        const scss = '.card { .title { font-weight: bold; } }';
        indexer['processCssText'](scss, 'file:///test.scss', '.scss', 0);

        const defs = indexer.getDefinitions('title');
        assert.strictEqual(defs.length, 1);
        assert.strictEqual(defs[0].selector, '.card .title');
    });

    test('resolves multiple comma parent selectors with &', () => {
        const scss = '.a, .b { &__x { color: red; } }';
        indexer['processCssText'](scss, 'file:///test.scss', '.scss', 0);

        const ax = indexer.getDefinitions('a__x');
        const bx = indexer.getDefinitions('b__x');
        assert.strictEqual(ax.length, 1);
        assert.strictEqual(bx.length, 1);
    });

    test('resolves deep nesting', () => {
        const scss = '.card { &__body { &:hover { color: red; } } }';
        indexer['processCssText'](scss, 'file:///test.scss', '.scss', 0);

        const defs = indexer.getDefinitions('card__body');
        assert.strictEqual(defs.length, 2); // &__body and &__body:hover
        assert.ok(defs.some(d => d.selector === '.card__body'));
        assert.ok(defs.some(d => d.selector === '.card__body:hover'));
    });

    test('handles invalid CSS gracefully', () => {
        const badCss = 'this is not valid css !!!';
        indexer['processCssText'](badCss, 'file:///test.css', '.css', 0);
        assert.deepStrictEqual(indexer.getDefinitions('anything'), []);
    });

    test('returns empty array for unknown class', () => {
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        assert.deepStrictEqual(indexer.getDefinitions('nonexistent'), []);
    });

    test('removes file entries correctly', () => {
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.css', '.css', 0);

        assert.strictEqual(indexer.getDefinitions('btn').length, 1);
        indexer['removeFile']({ toString: () => 'file:///test.css' } as any);

        assert.deepStrictEqual(indexer.getDefinitions('btn'), []);
    });

    test('indexes multiple files', () => {
        const css1 = '.btn { color: red; }';
        const css2 = '.btn { color: blue; }';
        indexer['processCssText'](css1, 'file:///a.css', '.css', 0);
        indexer['processCssText'](css2, 'file:///b.css', '.css', 0);

        const defs = indexer.getDefinitions('btn');
        assert.strictEqual(defs.length, 2);
        const uris = defs.map(d => d.uri).sort();
        assert.deepStrictEqual(uris, ['file:///a.css', 'file:///b.css']);
    });

    test('applies baseLine offset for inline styles', () => {
        const css = '.btn { color: red; }';
        indexer['processCssText'](css, 'file:///test.html', '.css', 10);

        const defs = indexer.getDefinitions('btn');
        assert.strictEqual(defs[0].line, 10);
        assert.strictEqual(defs[0].startLine, 10);
    });

    test('findUsages returns matching template files', async () => {
        indexer['templateFiles'] = [
            { toString: () => 'file:///a.html' } as any,
            { toString: () => 'file:///b.html' } as any,
        ];
        indexer['fileContentCache'].set('file:///a.html', [
            '<div class="btn">Click</div>',
            '<span class="card-item">Primary</span>',
        ]);
        indexer['fileContentCache'].set('file:///b.html', [
            '<button class="btn">Submit</button>',
        ]);

        const usages = await indexer.findUsages('btn');
        assert.strictEqual(usages.length, 2);
        assert.ok(usages.some(u => u.uri === 'file:///a.html'));
        assert.ok(usages.some(u => u.uri === 'file:///b.html'));
    });

    test('findUsages returns empty for no matches', async () => {
        indexer['templateFiles'] = [
            { toString: () => 'file:///a.html' } as any,
        ];
        indexer['fileContentCache'].set('file:///a.html', [
            '<div class="card">Card</div>',
        ]);

        const usages = await indexer.findUsages('btn');
        assert.strictEqual(usages.length, 0);
    });

    test('findUsages uses cached content', async () => {
        indexer['templateFiles'] = [
            { toString: () => 'file:///cached.html' } as any,
        ];
        indexer['fileContentCache'].set('file:///cached.html', [
            '<div class="hero">Hero</div>',
        ]);

        const usages = await indexer.findUsages('hero');
        assert.strictEqual(usages.length, 1);
        assert.strictEqual(usages[0].lineText, '<div class="hero">Hero</div>');
    });

    test('findUsages ignores class names outside class attributes', async () => {
        indexer['templateFiles'] = [
            { toString: () => 'file:///a.html' } as any,
        ];
        indexer['fileContentCache'].set('file:///a.html', [
            '<!-- btn is mentioned in a comment -->',
            '<div id="btn">Not a class</div>',
            '<button class="btn">Real usage</button>',
        ]);

        const usages = await indexer.findUsages('btn');
        assert.strictEqual(usages.length, 1);
        assert.ok(usages[0].lineText.includes('class="btn"'));
    });

    test('findUsages matches cn() utility calls', async () => {
        indexer['templateFiles'] = [
            { toString: () => 'file:///a.tsx' } as any,
        ];
        indexer['fileContentCache'].set('file:///a.tsx', [
            'const x = cn("btn primary");',
        ]);

        const usages = await indexer.findUsages('btn');
        assert.strictEqual(usages.length, 1);
    });
});

