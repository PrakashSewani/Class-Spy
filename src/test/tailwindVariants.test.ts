import * as assert from 'assert';
import {
    decodeTailwindClass as d,
    setThemeTokens,
    tailwindColorOf,
    themeTokensFromCustomProperties,
} from '../tailwindDecoder';

suite('tailwindDecoder — variants & modifiers', () => {
    teardown(() => setThemeTokens({}));

    test('wraps pseudo-class variants', () => {
        assert.strictEqual(d('hover:bg-red-500'), '&:hover {\n  background-color: #ef4444;\n}');
        assert.strictEqual(d('focus-visible:underline'), '&:focus-visible {\n  text-decoration-line: underline;\n}');
        assert.ok(d('first:mt-0')?.startsWith('&:first-child {'));
        assert.ok(d('before:block')?.startsWith('&::before {'));
    });

    test('wraps responsive and media variants, outermost first', () => {
        assert.strictEqual(d('md:flex'), '@media (width >= 768px) {\n  display: flex;\n}');
        assert.strictEqual(
            d('md:hover:flex'),
            '@media (width >= 768px) {\n  &:hover {\n    display: flex;\n  }\n}'
        );
        assert.strictEqual(d('max-md:hidden'), '@media (width < 768px) {\n  display: none;\n}');
        assert.ok(d('min-[900px]:grid')?.startsWith('@media (width >= 900px)'));
        assert.ok(d('dark:text-white')?.startsWith('@media (prefers-color-scheme: dark)'));
        assert.ok(d('motion-reduce:transition-none')?.startsWith('@media (prefers-reduced-motion: reduce)'));
        assert.ok(d('@lg:grid')?.startsWith('@container (width >= 32rem)'));
    });

    test('handles group, peer, aria, data, has and arbitrary variants', () => {
        assert.ok(d('group-hover:underline')?.startsWith('&:is(:where(.group):hover *)'));
        assert.ok(d('peer-checked/opt:block')?.startsWith('&:is(:where(.peer\\/opt):checked ~ *)'));
        assert.ok(d('aria-expanded:hidden')?.startsWith('&[aria-expanded="true"]'));
        assert.ok(d('data-[state=open]:hidden')?.startsWith('&[data-state=open]'));
        assert.ok(d('data-active:hidden')?.startsWith('&[data-active]'));
        assert.ok(d('has-checked:bg-blue-500')?.startsWith('&:has(*:checked)'));
        assert.ok(d('[&>*]:p-2')?.startsWith('&>* {'));
        assert.ok(d('*:p-1')?.startsWith(':is(& > *)'));
        assert.ok(d('supports-[display:grid]:grid')?.startsWith('@supports (display:grid)'));
    });

    test('unknown variants or utilities are not decoded', () => {
        assert.strictEqual(d('foo:flex'), undefined);
        assert.strictEqual(d('hover:not-a-utility'), undefined);
        assert.strictEqual(d(':flex'), undefined);
    });

    test('applies opacity modifiers', () => {
        assert.strictEqual(d('bg-red-500/50'), 'background-color: rgb(239 68 68 / 0.5);');
        assert.strictEqual(d('text-black/[0.3]'), 'color: rgb(0 0 0 / 0.3);');
        assert.strictEqual(d('text-current/50'), 'color: color-mix(in oklab, currentColor 50%, transparent);');
        assert.strictEqual(d('w-1/2'), 'width: 50%;', 'fractions are not opacity modifiers');
    });

    test('applies line-height modifiers on font sizes', () => {
        assert.strictEqual(d('text-sm/6'), 'font-size: 0.875rem;\nline-height: 24px;');
    });

    test('negative values and important', () => {
        assert.strictEqual(d('-mt-4'), 'margin-top: -16px;');
        assert.strictEqual(d('-flex'), undefined, 'non-numeric values cannot be negated');
        assert.strictEqual(d('!p-4'), 'padding: 16px !important;');
        assert.strictEqual(d('p-4!'), 'padding: 16px !important;');
        assert.strictEqual(d('md:!p-4'), '@media (width >= 768px) {\n  padding: 16px !important;\n}');
    });

    test('Tailwind v4 syntax', () => {
        assert.strictEqual(d('bg-(--brand)'), 'background-color: var(--brand);');
        assert.strictEqual(d('p-13'), 'padding: 52px;');
        assert.strictEqual(d('[mask-type:luminance]'), 'mask-type: luminance;');
        assert.strictEqual(d('[--gap:2rem]'), '--gap: 2rem;');
    });

    test('uses project @theme tokens', () => {
        assert.strictEqual(d('bg-brand'), undefined);
        setThemeTokens(themeTokensFromCustomProperties({
            '--color-brand': '#ff0066',
            '--breakpoint-tablet': '900px',
            '--font-body': 'Inter',
        }));
        assert.strictEqual(d('bg-brand'), 'background-color: #ff0066;');
        assert.strictEqual(d('bg-brand/20'), 'background-color: rgb(255 0 102 / 0.2);');
        assert.ok(d('tablet:flex')?.startsWith('@media (width >= 900px)'));
    });

    test('tailwindColorOf extracts a swatch colour', () => {
        assert.strictEqual(tailwindColorOf('bg-red-500'), '#ef4444');
        assert.strictEqual(tailwindColorOf('hover:text-white'), '#ffffff');
        assert.strictEqual(tailwindColorOf('p-4'), undefined);
    });
});
