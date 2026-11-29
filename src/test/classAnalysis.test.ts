import * as assert from 'assert';
import { parseElementTree, ElementNode } from '../elementTree';
import {
    ClassSource, analyzeElement, classKind, classOffset, collectClasses, finalStyles,
    formatFinalStyles, isTailwindMarker, selectorOptions, selectorPath, splitVariants,
} from '../classAnalysis';
import { findDeclarationRange, findImports, findReExports, moduleFileCandidates } from '../componentLocator';
import { decodeTailwindClass } from '../tailwindDecoder';

const CUSTOM: Record<string, { selector: string; text: string }[]> = {
    card: [{ selector: '.card', text: '.card { padding: 4px; border-radius: 12px; }' }],
    card__title: [{ selector: '.card__title', text: '.card__title { margin: 0; }' }],
    btn: [{ selector: '.btn', text: '.btn { padding: 6px 14px; display: inline-flex; }' }],
    'btn--primary': [{ selector: '.btn--primary', text: '.btn--primary { color: #fff; }' }],
};

const src: ClassSource = {
    definitions: cls => CUSTOM[cls] ?? [],
    decodeTailwind: cls => decodeTailwindClass(cls),
};

function find(roots: ElementNode[], tag: string): ElementNode {
    for (const n of roots) {
        if (n.tag === tag) return n;
        const hit = (() => { try { return find(n.children, tag); } catch { return undefined; } })();
        if (hit) return hit;
    }
    throw new Error(`no <${tag}>`);
}

function issuesFor(markup: string, tag: string) {
    const roots = parseElementTree(markup, 'jsx');
    return analyzeElement(find(roots, tag), src, collectClasses(roots));
}

suite('class analysis', () => {
    test('classKind and markers', () => {
        assert.strictEqual(classKind('card', src), 'custom');
        assert.strictEqual(classKind('p-4', src), 'tailwind');
        assert.strictEqual(classKind('group', src), 'marker');
        assert.strictEqual(classKind('peer/draft', src), 'marker');
        assert.strictEqual(classKind('crad', src), 'unknown');
        assert.ok(isTailwindMarker('group/item'));
        assert.ok(!isTailwindMarker('groups'));
    });

    test('size-* decodes to width and height', () => {
        assert.strictEqual(decodeTailwindClass('size-4'), 'width: 16px;\nheight: 16px;');
        assert.strictEqual(decodeTailwindClass('size-full'), 'width: 100%;\nheight: 100%;');
    });

    test('splitVariants ignores colons inside brackets', () => {
        assert.deepStrictEqual(splitVariants('md:hover:bg-red-500'), { variants: ['md', 'hover'], utility: 'bg-red-500' });
        assert.deepStrictEqual(splitVariants('[&:hover]:p-2'), { variants: ['[&:hover]'], utility: 'p-2' });
    });

    test('unknown classes are reported', () => {
        const issues = issuesFor('<div className="card crad p-4" />', 'div');
        assert.deepStrictEqual(issues.map(i => [i.kind, i.classes]), [['unknown', ['crad']]]);
    });

    test('group-* needs an ancestor with group, named groups need the name', () => {
        assert.deepStrictEqual(issuesFor('<li className="group"><span><b className="group-hover:flex" /></span></li>', 'b'), []);
        const missing = issuesFor('<li><span className="x"><b className="group-hover:flex" /></span></li>', 'b');
        assert.deepStrictEqual(missing.filter(i => i.kind === 'group').map(i => i.classes), [['group-hover:flex']]);
        const named = issuesFor('<li className="group"><b className="group-hover/item:flex" /></li>', 'b');
        assert.ok(named.some(i => i.kind === 'group' && i.message.includes('group/item')));
    });

    test('peer-* needs an earlier sibling with peer', () => {
        assert.deepStrictEqual(issuesFor('<label><input className="peer" /><p className="peer-checked:flex" /></label>', 'p'), []);
        const after = issuesFor('<label><p className="peer-checked:flex" /><input className="peer" /></label>', 'p');
        assert.ok(after.some(i => i.kind === 'peer'));
    });

    test('root elements are not checked for group (parent is in another component)', () => {
        assert.deepStrictEqual(issuesFor('<b className="group-hover:flex" />', 'b'), []);
    });

    test('BEM: element outside its block, modifier without base', () => {
        const outside = issuesFor('<main><div className="card" /><h2 className="card__title" /></main>', 'h2');
        assert.ok(outside.some(i => i.kind === 'bem' && i.classes[0] === 'card__title'));
        assert.deepStrictEqual(issuesFor('<div className="card"><h2 className="card__title" /></div>', 'h2'), []);
        // The block isn't used in this file, so it may live in a parent component: don't guess.
        assert.deepStrictEqual(issuesFor('<h2 className="card__title" />', 'h2'), []);

        const mod = issuesFor('<button className="btn--primary" />', 'button');
        assert.ok(mod.some(i => i.kind === 'bem' && i.message.includes('`btn`')));
        assert.deepStrictEqual(issuesFor('<button className="btn btn--primary" />', 'button'), []);
    });

    test('conflicting utilities', () => {
        const pad = issuesFor('<div className="p-2 p-4" />', 'div');
        assert.deepStrictEqual(pad.map(i => [i.kind, i.classes]), [['conflict', ['p-2', 'p-4']]]);
        const display = issuesFor('<div className="flex hidden" />', 'div');
        assert.ok(display.some(i => i.kind === 'conflict' && i.message.includes('display')));
        // text-sm/text-lg set two properties but are one conflict.
        assert.strictEqual(issuesFor('<p className="text-sm text-lg" />', 'p').length, 1);
    });

    test('no false conflicts', () => {
        // Different variants, shared composed `transform`, same value, and shorthand vs longhand.
        for (const classes of ['flex md:hidden', 'translate-x-2 rotate-3', 'truncate overflow-hidden', 'p-4 px-2', 'hover:p-2 p-4']) {
            assert.deepStrictEqual(issuesFor(`<div className="${classes}" />`, 'div'), [], classes);
        }
    });

    test('final styles merge custom rules then utilities', () => {
        const final = finalStyles(['btn', 'p-4', 'md:flex'], src);
        const padding = final.find(d => d.prop === 'padding')!;
        assert.strictEqual(padding.value, '16px');
        assert.strictEqual(padding.from, 'p-4');
        assert.deepStrictEqual(padding.overridden, [{ value: '6px 14px', from: 'btn' }]);
        assert.ok(!final.some(d => d.from === 'md:flex'), 'variants are left out');
        const text = formatFinalStyles(final);
        assert.ok(text.includes('padding: 16px;  /* p-4 */'));
        assert.ok(text.includes('overridden'));
    });

    test('!important wins over later declarations', () => {
        const final = finalStyles(['!p-2', 'p-4'], src);
        assert.strictEqual(final.find(d => d.prop === 'padding')!.value, '8px');
    });

    test('selector path skips components and Tailwind utilities', () => {
        const roots = parseElementTree(
            '<section className="card p-4"><Layout><header className="flex"><button className="btn btn--primary md:hidden" /></header></Layout></section>',
            'jsx'
        );
        const button = find(roots, 'button');
        assert.strictEqual(selectorPath(button, src), 'section.card header > button.btn.btn--primary');
        assert.deepStrictEqual(selectorOptions(button, src), [
            '.btn.btn--primary',
            '.card .btn.btn--primary',
            'section.card header > button.btn.btn--primary',
        ]);
    });

    test('selector escapes special characters', () => {
        const roots = parseElementTree('<div className="w-1/2x weird:name" />', 'jsx');
        assert.strictEqual(selectorPath(roots[0], src), 'div.w-1\\/2x.weird\\:name');
    });

    test('classOffset finds whole tokens only', () => {
        const text = '<div className="btn-lg btn" />';
        const roots = parseElementTree(text, 'jsx');
        assert.strictEqual(classOffset(text, roots[0], 'btn'), text.indexOf('btn"'));
    });
});

suite('component locator', () => {
    test('findImports handles default, named, aliased and namespace imports', () => {
        const imports = findImports([
            `import Card from './Card';`,
            `import Def, { Button, Icon as Glyph, type Props } from "@/ui";`,
            `import * as UI from '../ui';`,
            `import type { Foo } from './types';`,
        ].join('\n'));
        assert.deepStrictEqual(imports.get('Card'), { specifier: './Card', imported: 'default' });
        assert.deepStrictEqual(imports.get('Def'), { specifier: '@/ui', imported: 'default' });
        assert.deepStrictEqual(imports.get('Button'), { specifier: '@/ui', imported: 'Button' });
        assert.deepStrictEqual(imports.get('Glyph'), { specifier: '@/ui', imported: 'Icon' });
        assert.deepStrictEqual(imports.get('UI'), { specifier: '../ui', imported: '*' });
        assert.ok(!imports.has('Foo'));
    });

    test('findDeclarationRange ends at the next top-level declaration', () => {
        const text = [
            'export function Card() {',
            '  const x = 1;',
            '  return <div className="card" />;',
            '}',
            'const Other = () => <span />;',
        ].join('\n');
        const range = findDeclarationRange(text, 'Card')!;
        assert.strictEqual(range.start, 0);
        assert.ok(text.slice(range.start, range.end).includes('className="card"'));
        assert.ok(!text.slice(range.start, range.end).includes('Other'));
    });

    test('default exports: function, identifier and wrapped', () => {
        assert.strictEqual(findDeclarationRange('const a = 1;\nexport default function () {}', 'default')!.start, 13);
        const byName = 'function Card() {}\nexport default Card;';
        assert.strictEqual(findDeclarationRange(byName, 'default')!.start, 0);
        const memo = 'const Card = () => null;\nexport default React.memo(Card);';
        assert.strictEqual(findDeclarationRange(memo, 'default')!.start, 0);
    });

    test('re-exports and file candidates', () => {
        const barrel = `export { Button } from './Button';\nexport { default as Card } from './Card';\nexport * from './misc';`;
        assert.deepStrictEqual(findReExports(barrel, 'Card'), [
            { specifier: './Card', imported: 'default' },
            { specifier: './misc', imported: 'Card' },
        ]);
        assert.deepStrictEqual(moduleFileCandidates('/a/Button.vue'), ['/a/Button.vue']);
        assert.ok(moduleFileCandidates('/a/Button').includes('/a/Button/index.tsx'));
    });
});
