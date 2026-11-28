import * as assert from 'assert';
import * as vscode from 'vscode';
import { CssIndexer, collectUsages, extractSelectorClassNames, globToRegExp } from '../cssIndexer';
import { inlineCode, HOVER_COMMANDS, createHoverMarkdown } from '../markdown';
import {
    cssModuleCandidates,
    cssModuleExportNames,
    findCssModuleImports,
    getCssModuleReferenceAt,
    resolveCssModuleDefinitions,
} from '../cssModules';
import { parseJsonc } from '../importResolver';
import { CssHoverProvider } from '../hoverProvider';
import { ClassCompletionProvider } from '../completionProvider';
import { decodeTailwindClass } from '../tailwindDecoder';

async function doc(content: string, language = 'typescriptreact') {
    return vscode.workspace.openTextDocument({ language, content });
}

function hoverText(hover: vscode.Hover | null | undefined): string {
    assert.ok(hover, 'expected a hover');
    const c = Array.isArray(hover!.contents) ? hover!.contents[0] : hover!.contents;
    return (c as vscode.MarkdownString).value;
}

const token = new vscode.CancellationTokenSource().token;

suite('markdown safety', () => {
    test('inlineCode cannot be broken out of', () => {
        assert.strictEqual(inlineCode('btn'), '`btn`');
        const evil = 'a`[x](command:workbench.action.terminal.new)`';
        const rendered = inlineCode(evil);
        assert.ok(rendered.startsWith('``'), 'uses a longer fence than any backtick run');
        assert.ok(rendered.endsWith('``'));
    });

    test('hover markdown only enables Class Spy commands', () => {
        const md = createHoverMarkdown();
        const trusted = md.isTrusted as { enabledCommands: readonly string[] };
        assert.ok(typeof trusted === 'object');
        assert.deepStrictEqual([...trusted.enabledCommands], HOVER_COMMANDS);
        assert.ok(HOVER_COMMANDS.every(c => c.startsWith('classSpy.')));
    });
});

suite('indexer improvements', () => {
    test('extractSelectorClassNames unescapes Tailwind-style names', () => {
        assert.deepStrictEqual(extractSelectorClassNames('.md\\:flex:hover'), ['md:flex']);
        assert.deepStrictEqual(extractSelectorClassNames('.w-1\\/2'), ['w-1/2']);
        assert.deepStrictEqual(extractSelectorClassNames('.a .b, .c'), ['a', 'b', 'c']);
    });

    test('collectUsages follows multi-line cn() calls', () => {
        const usages = collectUsages([
            'const x = cn(',
            '  "flex card",',
            '  isActive && "card--active"',
            ');',
            'const unrelated = "card";',
        ], ['cn']);
        assert.deepStrictEqual(usages.get('card'), [1]);
        assert.deepStrictEqual(usages.get('card--active'), [2]);
    });

    test('collectUsages finds CSS module access and classList calls', () => {
        const usages = collectUsages([
            '<div className={styles.hero} />',
            'el.classList.add("is-open");',
        ], []);
        assert.deepStrictEqual(usages.get('hero'), [0]);
        assert.deepStrictEqual(usages.get('is-open'), [1]);
    });

    test('removing a file only touches its own classes', () => {
        const indexer = new CssIndexer();
        indexer.indexText(vscode.Uri.parse('file:///a.css'), '.a { color: red; } .shared { color: red; }');
        indexer.indexText(vscode.Uri.parse('file:///b.css'), '.shared { color: blue; }');
        indexer.indexText(vscode.Uri.parse('file:///a.css'), '.a2 { color: red; }');
        assert.strictEqual(indexer.getDefinitions('a').length, 0);
        assert.strictEqual(indexer.getDefinitions('a2').length, 1);
        assert.strictEqual(indexer.getDefinitions('shared').length, 1);
        assert.deepStrictEqual(indexer.getClassesInFile('file:///b.css'), ['shared']);
    });

    test('findUsages reports token columns', async () => {
        const indexer = new CssIndexer();
        indexer.indexText(vscode.Uri.parse('file:///a.html'), '  <div class="card-x card">x</div>');
        const usages = await indexer.findUsages('card');
        assert.strictEqual(usages.length, 1);
        assert.strictEqual(usages[0].column, 21);
    });

    test('collects Tailwind v4 @theme tokens', () => {
        const indexer = new CssIndexer();
        indexer.indexText(vscode.Uri.parse('file:///theme.css'), '@theme { --color-mint: #3eb489; }');
        indexer['updateTheme']();
        assert.strictEqual(decodeTailwindClass('text-mint'), 'color: #3eb489;');
        indexer.indexText(vscode.Uri.parse('file:///theme.css'), '');
        indexer['updateTheme']();
        assert.strictEqual(decodeTailwindClass('text-mint'), undefined);
    });

    test('globToRegExp matches exclude patterns', () => {
        assert.ok(globToRegExp('**/node_modules/**').test('packages/a/node_modules/x/y.css'));
        assert.ok(globToRegExp('**/{dist,build}/**').test('dist/a.css'));
        assert.ok(!globToRegExp('**/dist/**').test('src/distance.css'));
    });
});

suite('cssModules', () => {
    test('name candidates and export names', () => {
        assert.deepStrictEqual(cssModuleCandidates('btnPrimary'), ['btnPrimary', 'btn-primary', 'btn_primary']);
        assert.deepStrictEqual(cssModuleExportNames('btn-primary'), ['btn-primary', 'btnPrimary']);
        assert.deepStrictEqual(cssModuleExportNames('card'), ['card']);
    });

    test('finds imports and references', async () => {
        const d = await doc([
            "import styles from './Button.module.css';",
            "import * as s from './Other.module.scss';",
            'export const B = () => <button className={styles.btnPrimary} data-x={s["icon-left"]} />;',
        ].join('\n'));
        const imports = findCssModuleImports(d);
        assert.deepStrictEqual(imports.map(i => i.name), ['styles', 's']);

        const line = d.lineAt(2).text;
        const ref = getCssModuleReferenceAt(d, new vscode.Position(2, line.indexOf('btnPrimary') + 2));
        assert.strictEqual(ref?.property, 'btnPrimary');
        assert.strictEqual(ref?.module.name, 'styles');

        const ref2 = getCssModuleReferenceAt(d, new vscode.Position(2, line.indexOf('icon-left') + 1));
        assert.strictEqual(ref2?.property, 'icon-left');
    });

    test('hover and definitions resolve to the module file only', async () => {
        const d = await doc("import styles from './Button.module.css';\nconst x = styles.btnPrimary;");
        const moduleUri = vscode.Uri.joinPath(d.uri, '..', 'Button.module.css');
        const resolvedImport = findCssModuleImports(d)[0].uri;

        const indexer = new CssIndexer();
        indexer.indexText(resolvedImport, '.btn-primary { color: red; }');
        indexer.indexText(vscode.Uri.parse('file:///elsewhere.css'), '.btn-primary { color: blue; }');

        const ref = getCssModuleReferenceAt(d, new vscode.Position(1, 20))!;
        const resolved = resolveCssModuleDefinitions(indexer, ref);
        assert.strictEqual(resolved?.className, 'btn-primary');
        assert.strictEqual(resolved?.defs.length, 1);
        assert.ok(resolved?.defs[0].text.includes('red'));
        assert.ok(moduleUri);

        const hover = await new CssHoverProvider(indexer).provideHover(d, new vscode.Position(1, 20), token);
        const text = hoverText(hover as vscode.Hover);
        assert.ok(text.includes('CSS module'));
        assert.ok(text.includes('color: red'));
        assert.ok(!text.includes('color: blue'));
    });
});

suite('parseJsonc', () => {
    test('handles comments, trailing commas and glob-looking strings', () => {
        const json = parseJsonc(`{
            // comment
            "compilerOptions": {
                "paths": { "@/*": ["./src/*"], }, /* block */
            },
        }`);
        assert.deepStrictEqual(json.compilerOptions.paths['@/*'], ['./src/*']);
    });
});

suite('hover with variants', () => {
    test('labels each Tailwind class and puts the hovered class first', async () => {
        const d = await doc('<div class="flex hover:bg-red-500 custom"></div>', 'html');
        const indexer = new CssIndexer();
        indexer.indexText(vscode.Uri.parse('file:///s.css'), '.custom { color: red; }');
        const col = d.getText().indexOf('hover:') + 3;
        const text = hoverText(await new CssHoverProvider(indexer).provideHover(d, new vscode.Position(0, col), token) as vscode.Hover);
        assert.ok(text.includes('**`hover:bg-red-500`**'), 'hovered class is bold');
        assert.ok(text.includes('/* hover:bg-red-500 */'));
        assert.ok(text.includes('&:hover {'));
        assert.ok(!text.includes('No CSS found'));
    });
});

suite('completion', () => {
    test('suggests indexed classes inside class attributes, skipping ones already used', async () => {
        const indexer = new CssIndexer();
        indexer.indexText(vscode.Uri.parse('file:///s.css'), '.card { } .card-title { } .hero { }');
        const d = await doc('<div className="card ca"></div>');
        const provider = new ClassCompletionProvider(indexer);
        const pos = new vscode.Position(0, d.getText().indexOf(' ca"') + 3);
        const items = provider.provideCompletionItems(d, pos, token, { triggerKind: vscode.CompletionTriggerKind.Invoke, triggerCharacter: undefined }) ?? [];
        const labels = items.map(i => i.label);
        assert.ok(labels.includes('card-title'));
        assert.ok(labels.includes('hero'));
        assert.ok(!labels.includes('card'), 'already in the attribute');
    });

    test('returns nothing outside class contexts', async () => {
        const indexer = new CssIndexer();
        indexer.indexText(vscode.Uri.parse('file:///s.css'), '.card { }');
        const d = await doc('const title = "ca";');
        const items = new ClassCompletionProvider(indexer).provideCompletionItems(
            d, new vscode.Position(0, 17), token, { triggerKind: vscode.CompletionTriggerKind.Invoke, triggerCharacter: undefined });
        assert.strictEqual(items, undefined);
    });

    test('suggests CSS module classes after styles.', async () => {
        const d = await doc("import styles from './A.module.css';\nconst x = styles.");
        const indexer = new CssIndexer();
        indexer.indexText(findCssModuleImports(d)[0].uri, '.hero { } .hero-title { }');
        const items = new ClassCompletionProvider(indexer).provideCompletionItems(
            d, new vscode.Position(1, 17), token, { triggerKind: vscode.CompletionTriggerKind.TriggerCharacter, triggerCharacter: '.' }) ?? [];
        const hero = items.find(i => i.label === 'hero');
        const dashed = items.find(i => i.label === 'hero-title');
        assert.ok(hero);
        assert.strictEqual(dashed?.insertText, "['hero-title']");
    });
});
