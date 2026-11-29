/**
 * Checks and summaries that need an element's place in the tree: unknown
 * classes, `group-*` / `peer-*` variants without their marker, BEM structure,
 * conflicting Tailwind utilities, the combined declarations of an element and
 * CSS selectors for it. No VS Code dependency so it can be unit tested.
 */
import { ElementNode } from './elementTree';

export interface ClassSource {
    /** Definitions of a custom class: the rule's selector and full text. */
    definitions(cls: string): { selector: string; text: string }[];
    /** Decoded Tailwind CSS, or undefined (also when Tailwind decoding is off). */
    decodeTailwind(cls: string): string | undefined;
}

export type ClassKind = 'custom' | 'tailwind' | 'both' | 'marker' | 'unknown';

export type IssueKind = 'unknown' | 'group' | 'peer' | 'bem' | 'conflict';

export interface Issue {
    kind: IssueKind;
    message: string;
    classes: string[];
}

export interface CheckOptions {
    unknown: boolean;
    groupPeer: boolean;
    bem: boolean;
    conflicts: boolean;
}

export const ALL_CHECKS: CheckOptions = { unknown: true, groupPeer: true, bem: true, conflicts: true };

/** `group`, `peer` and their named forms only mark elements for variants; they emit no CSS. */
export function isTailwindMarker(cls: string): boolean {
    return /^(?:group|peer)(?:\/[\w-]+)?$/.test(cls);
}

export function classKind(cls: string, src: ClassSource): ClassKind {
    const custom = src.definitions(cls).length > 0;
    const tw = src.decodeTailwind(cls) !== undefined;
    if (custom && tw) return 'both';
    if (custom) return 'custom';
    if (tw) return 'tailwind';
    if (isTailwindMarker(cls)) return 'marker';
    return 'unknown';
}

/** Split `md:hover:bg-red-500` into variants and the utility, ignoring `:` inside brackets. */
export function splitVariants(cls: string): { variants: string[]; utility: string } {
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    for (const ch of cls) {
        if (ch === '[' || ch === '(') depth++;
        else if ((ch === ']' || ch === ')') && depth > 0) depth--;
        if (ch === ':' && depth === 0) {
            parts.push(current);
            current = '';
        } else {
            current += ch;
        }
    }
    return { variants: parts, utility: current };
}

/** Every class used anywhere in the tree (for checks that look at the whole file). */
export function collectClasses(roots: ElementNode[], into = new Set<string>()): Set<string> {
    for (const node of roots) {
        node.classes.forEach(c => into.add(c));
        collectClasses(node.children, into);
    }
    return into;
}

function ancestors(el: ElementNode): ElementNode[] {
    const out: ElementNode[] = [];
    for (let p = el.parent; p; p = p.parent) out.push(p);
    return out;
}

/** Siblings that come before `el` under the same parent (where a `peer` must be). */
function previousSiblings(el: ElementNode): ElementNode[] {
    if (!el.parent) return [];
    const siblings = el.parent.children;
    return siblings.slice(0, siblings.indexOf(el));
}

export function analyzeElement(
    el: ElementNode,
    src: ClassSource,
    fileClasses: Set<string>,
    checks: CheckOptions = ALL_CHECKS
): Issue[] {
    const issues: Issue[] = [];

    if (checks.unknown) {
        const unknown = el.classes.filter(c => classKind(c, src) === 'unknown');
        if (unknown.length > 0) {
            issues.push({
                kind: 'unknown',
                classes: unknown,
                message: `${unknown.map(code).join(', ')} ${unknown.length === 1 ? 'has' : 'have'} no CSS and ${unknown.length === 1 ? 'is not a' : 'are not'} Tailwind ${unknown.length === 1 ? 'utility' : 'utilities'}`,
            });
        }
    }

    if (checks.groupPeer) issues.push(...groupPeerIssues(el));
    if (checks.bem) issues.push(...bemIssues(el, src, fileClasses));
    if (checks.conflicts) issues.push(...conflictIssues(el, src));
    return issues;
}

function groupPeerIssues(el: ElementNode): Issue[] {
    const issues: Issue[] = [];
    const reported = new Set<string>();
    for (const cls of el.classes) {
        for (const variant of splitVariants(cls).variants) {
            const m = /^(group|peer)-.+$/.exec(variant);
            if (!m) continue;
            const kind = m[1] as 'group' | 'peer';
            const name = /\/([\w-]+)$/.exec(variant)?.[1];
            const marker = name ? `${kind}/${name}` : kind;
            if (reported.has(marker)) continue;

            const candidates = kind === 'group' ? ancestors(el) : previousSiblings(el);
            if (candidates.some(c => c.classes.includes(marker))) continue;
            // A root element's parent lives in another component, so it can't be checked.
            if (kind === 'group' && !el.parent) continue;
            if (kind === 'peer' && !el.parent) continue;

            reported.add(marker);
            const users = el.classes.filter(c => splitVariants(c).variants.some(v => v.startsWith(`${kind}-`) && (name ? v.endsWith(`/${name}`) : !v.includes('/'))));
            issues.push({
                kind,
                classes: users,
                message: kind === 'group'
                    ? `${users.map(code).join(', ')} need${users.length === 1 ? 's' : ''} an ancestor with ${code(marker)} — none in this file has it, so the variant never applies`
                    : `${users.map(code).join(', ')} need${users.length === 1 ? 's' : ''} an earlier sibling with ${code(marker)} — none has it, so the variant never applies`,
            });
        }
    }
    return issues;
}

/** Characters that make a class clearly not a hand-written BEM name. */
const NOT_BEM = /[:[\]()/!]/;

function bemIssues(el: ElementNode, src: ClassSource, fileClasses: Set<string>): Issue[] {
    const issues: Issue[] = [];
    const lineage = [el, ...ancestors(el)];
    for (const cls of el.classes) {
        if (NOT_BEM.test(cls)) continue;

        // Modifier without its base class: `btn--primary` needs `btn` on the same element.
        const modIndex = cls.indexOf('--');
        if (modIndex > 0) {
            const base = cls.slice(0, modIndex);
            const known = src.definitions(base).length > 0 || fileClasses.has(base);
            if (known && !el.classes.includes(base)) {
                issues.push({
                    kind: 'bem',
                    classes: [cls],
                    message: `${code(cls)} is a modifier but the element doesn't have ${code(base)}`,
                });
            }
        }

        // Element outside its block: `card__title` should sit inside `.card`.
        const elemMatch = /^([A-Za-z][\w-]*?)__[\w-]+/.exec(cls);
        if (elemMatch) {
            const block = elemMatch[1];
            // Only judge blocks that this file uses; otherwise the block may be in a parent component.
            if (fileClasses.has(block) && !lineage.some(n => n.classes.includes(block))) {
                issues.push({
                    kind: 'bem',
                    classes: [cls],
                    message: `${code(cls)} is outside its ${code(block)} block`,
                });
            }
        }
    }
    return issues;
}

interface Declaration {
    prop: string;
    value: string;
    important: boolean;
}

/** Top-level `prop: value;` declarations of a CSS body without nested blocks. */
export function parseDeclarations(body: string): Declaration[] | undefined {
    if (body.includes('{')) return undefined;
    const out: Declaration[] = [];
    for (const part of body.split(';')) {
        const idx = part.indexOf(':');
        if (idx <= 0) continue;
        const prop = part.slice(0, idx).trim();
        let value = part.slice(idx + 1).trim();
        if (!prop || !value) continue;
        const important = /!important\s*$/.test(value);
        if (important) value = value.replace(/\s*!important\s*$/, '');
        out.push({ prop, value, important });
    }
    return out;
}

/** Declarations that are safe to compare: no custom properties or composed `var(--tw-*)` values. */
function comparable(decls: Declaration[]): Declaration[] {
    return decls.filter(d => !d.prop.startsWith('--') && !d.value.includes('var(--tw-'));
}

function conflictIssues(el: ElementNode, src: ClassSource): Issue[] {
    // variant context + property → classes setting it, with their values
    const setters = new Map<string, { cls: string; value: string }[]>();
    for (const cls of el.classes) {
        const { variants, utility } = splitVariants(cls);
        const bare = utility.replace(/^!|!$/g, '');
        const css = src.decodeTailwind(bare);
        if (!css) continue;
        const decls = parseDeclarations(css);
        if (!decls) continue;
        const important = utility !== bare;
        const context = [...variants].sort().join(':') + (important ? '!' : '');
        for (const d of comparable(decls)) {
            const key = `${context}|${d.prop}`;
            const list = setters.get(key) ?? [];
            list.push({ cls, value: d.value });
            setters.set(key, list);
        }
    }

    // Group by the set of classes involved so `text-sm text-lg` is one issue, not two.
    const byClasses = new Map<string, { classes: string[]; props: string[] }>();
    for (const [key, list] of setters) {
        if (list.length < 2 || new Set(list.map(l => l.value)).size < 2) continue;
        const classes = [...new Set(list.map(l => l.cls))];
        if (classes.length < 2) continue;
        const id = classes.join(' ');
        const entry = byClasses.get(id) ?? { classes, props: [] };
        entry.props.push(key.slice(key.indexOf('|') + 1));
        byClasses.set(id, entry);
    }

    return [...byClasses.values()].map(({ classes, props }) => ({
        kind: 'conflict' as const,
        classes,
        message: `${classes.map(code).join(' and ')} both set ${props.map(code).join(', ')} — only one applies, decided by stylesheet order, not class order`,
    }));
}

export interface FinalDeclaration {
    prop: string;
    value: string;
    from: string;
    important: boolean;
    overridden: { value: string; from: string }[];
}

function escapeSelectorClass(cls: string): string {
    return cls.replace(/([^\w-])/g, '\\$1').replace(/^(\d)/, '\\3$1 ');
}

function ruleBody(text: string): string | undefined {
    const open = text.indexOf('{');
    const close = text.lastIndexOf('}');
    return open !== -1 && close > open ? text.slice(open + 1, close) : undefined;
}

/**
 * Combine the plain (no variant, no pseudo-class) declarations of an element's
 * classes. Custom rules that target exactly `.cls` come first, then Tailwind
 * utilities, matching the usual "utilities load last" setup; later wins unless
 * an earlier one is `!important`.
 */
export function finalStyles(classes: string[], src: ClassSource): FinalDeclaration[] {
    const sources: { from: string; decls: Declaration[] }[] = [];

    for (const cls of classes) {
        const exact = '.' + escapeSelectorClass(cls);
        for (const def of src.definitions(cls)) {
            if (def.selector.trim() !== exact) continue;
            const body = ruleBody(def.text);
            const decls = body !== undefined ? parseDeclarations(body) : undefined;
            if (decls) sources.push({ from: cls, decls });
        }
    }
    for (const cls of classes) {
        if (splitVariants(cls).variants.length > 0) continue;
        const css = src.decodeTailwind(cls);
        const decls = css ? parseDeclarations(css) : undefined;
        if (decls) sources.push({ from: cls, decls: decls.filter(d => !d.prop.startsWith('--')) });
    }

    const result = new Map<string, FinalDeclaration>();
    for (const { from, decls } of sources) {
        for (const d of decls) {
            const existing = result.get(d.prop);
            if (!existing) {
                result.set(d.prop, { prop: d.prop, value: d.value, from, important: d.important, overridden: [] });
            } else if (existing.important && !d.important) {
                existing.overridden.push({ value: d.value, from });
            } else if (existing.value !== d.value || existing.from !== from) {
                existing.overridden.push({ value: existing.value, from: existing.from });
                existing.value = d.value;
                existing.from = from;
                existing.important = d.important;
            }
        }
    }
    return [...result.values()];
}

/** Render final styles as CSS, with overridden values left in as comments. */
export function formatFinalStyles(decls: FinalDeclaration[]): string {
    const lines: string[] = [];
    for (const d of decls) {
        for (const o of d.overridden) {
            lines.push(`/* ${d.prop}: ${o.value};  ← ${o.from}, overridden */`.replace(/\*\/(?=.)/g, '*\\/'));
        }
        lines.push(`${d.prop}: ${d.value}${d.important ? ' !important' : ''};  /* ${d.from.replace(/\*\//g, '*\\/')} */`);
    }
    return lines.join('\n');
}

/** A rendered DOM element (components and fragments don't produce one). */
function isDomElement(el: ElementNode): boolean {
    return el.tag !== '' && /^[a-z]/.test(el.tag) && !el.tag.includes('.');
}

function segmentFor(el: ElementNode, src: ClassSource): string {
    // Selectors read best with the project's own classes; Tailwind utilities are noise there.
    const own = el.classes.filter(c => {
        const kind = classKind(c, src);
        return kind === 'custom' || kind === 'both' || kind === 'unknown';
    });
    return el.tag + own.map(c => '.' + escapeSelectorClass(c)).join('');
}

/**
 * Full selector path from the outermost element, e.g.
 * `section.card > header.card__header > button.btn`. A component between two
 * elements breaks the direct-child relation, so a descendant combinator is used.
 */
export function selectorPath(el: ElementNode, src: ClassSource): string {
    const chain = [el, ...ancestors(el)].reverse();
    let out = '';
    let pendingGap = false;
    for (const node of chain) {
        if (!isDomElement(node)) {
            if (node.tag !== '') pendingGap = true; // fragments are transparent
            continue;
        }
        if (out) out += pendingGap ? ' ' : ' > ';
        out += segmentFor(node, src);
        pendingGap = false;
    }
    return out || segmentFor(el, src);
}

/** Selectors offered when creating a rule for an element, most specific last. */
export function selectorOptions(el: ElementNode, src: ClassSource): string[] {
    const own = segmentFor(el, src);
    const ownClasses = own.includes('.') ? own.slice(own.indexOf('.')) : undefined;
    const options = new Set<string>();
    if (ownClasses) options.add(ownClasses);

    const classedAncestor = ancestors(el).find(a => isDomElement(a) && segmentFor(a, src).includes('.'));
    if (classedAncestor) {
        const a = segmentFor(classedAncestor, src);
        options.add(`${a.slice(a.indexOf('.'))} ${ownClasses ?? el.tag}`);
    }
    if (isDomElement(el)) options.add(selectorPath(el, src));
    return [...options];
}

/** Offset of `cls` as a whole token inside the element's class attribute, if found. */
export function classOffset(text: string, el: ElementNode, cls: string): number | undefined {
    if (!el.classRange) return undefined;
    const value = text.slice(el.classRange.start, el.classRange.end);
    const escaped = cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp(`(?<![\\w\\-:/\\[\\]!])${escaped}(?![\\w\\-:/\\[\\]!])`).exec(value);
    return m ? el.classRange.start + m.index : undefined;
}

function code(text: string): string {
    return '`' + text.replace(/`/g, '') + '`';
}
