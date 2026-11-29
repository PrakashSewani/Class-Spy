/**
 * A small, forgiving markup scanner that turns a JSX/TSX or HTML-like document
 * (HTML, Vue, Svelte, Astro, Angular templates) into an element tree with the
 * classes each element uses. It has no VS Code dependency so it is easy to test.
 *
 * It is deliberately not a full parser: it skips over JavaScript (strings,
 * template literals, comments, braces) until something that looks like a JSX
 * tag appears, and bails out of anything that does not parse as a tag
 * (generics like `useState<string>()`, comparisons like `a < b`).
 */

export type MarkupMode = 'jsx' | 'html';

export interface ElementNode {
    /** Tag name, or '' for a JSX fragment (`<>`). */
    tag: string;
    /** Classes used on the element, in source order, de-duplicated. */
    classes: string[];
    /** Offset of the opening `<`. */
    start: number;
    /** Offset just after the opening tag's `>`. */
    openEnd: number;
    /** Offset just after the closing tag (equals openEnd when self-closing or unclosed). */
    end: number;
    /** Offsets of the class attribute's value, when there is one. */
    classRange?: { start: number; end: number };
    /** Stable id derived from the element's position in the tree. */
    key: string;
    children: ElementNode[];
    parent?: ElementNode;
}

const VOID_ELEMENTS = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
    'meta', 'param', 'source', 'track', 'wbr',
]);
const RAW_TEXT_ELEMENTS = new Set(['script', 'style']);

/** Attributes whose value is a plain, space-separated class list. */
const PLAIN_CLASS_ATTRS = new Set(['class', 'className']);
/** Attributes whose value is an expression that produces classes. */
const BOUND_CLASS_ATTRS = new Set([':class', 'v-bind:class', '[class]', '[ngClass]', 'ng-class', '[className]']);

/** Words after which a `<` starts JSX rather than being a comparison. */
const JSX_PRECEDING_WORDS = new Set(['return', 'yield', 'await', 'default', 'case', 'else', 'do']);

const MAX_LENGTH = 2_000_000;

export function parseElementTree(text: string, mode: MarkupMode): ElementNode[] {
    if (text.length > MAX_LENGTH) return [];
    const parser = new Parser(text, mode);
    const roots = parser.parseDocument();
    assignKeys(roots, undefined, '');
    return roots;
}

function assignKeys(nodes: ElementNode[], parent: ElementNode | undefined, prefix: string): void {
    nodes.forEach((node, i) => {
        node.parent = parent;
        node.key = `${prefix}/${i}:${node.tag}`;
        assignKeys(node.children, node, node.key);
    });
}

/** Find the deepest element whose source range contains `offset`. */
export function findElementAt(roots: ElementNode[], offset: number): ElementNode | undefined {
    for (const node of roots) {
        if (offset >= node.start && offset < Math.max(node.end, node.openEnd)) {
            return findElementAt(node.children, offset) ?? node;
        }
    }
    return undefined;
}

class Parser {
    private pos = 0;
    private readonly len: number;

    constructor(private readonly s: string, private readonly mode: MarkupMode) {
        this.len = s.length;
    }

    parseDocument(): ElementNode[] {
        const roots: ElementNode[] = [];
        if (this.mode === 'html') {
            this.skipFrontmatter();
            this.parseText(roots, undefined);
        } else {
            this.parseJs(roots, false);
        }
        return roots;
    }

    /** Astro (and some MDX) files start with a `---` fenced block of code. */
    private skipFrontmatter(): void {
        const m = /^\s*---\r?\n/.exec(this.s);
        if (!m) return;
        const close = this.s.indexOf('\n---', m[0].length);
        if (close !== -1) this.pos = close + 4;
    }

    // ---- JavaScript ------------------------------------------------------

    /**
     * Skip JavaScript, collecting any JSX elements found into `sink`.
     * With `untilBrace`, stops after the `}` that closes the current block.
     */
    private parseJs(sink: ElementNode[], untilBrace: boolean): void {
        let depth = 0;
        while (this.pos < this.len) {
            const c = this.s[this.pos];
            if (c === '"' || c === "'") {
                this.skipQuoted(c);
            } else if (c === '`') {
                this.skipTemplate(sink);
            } else if (c === '/' && this.s[this.pos + 1] === '/') {
                const nl = this.s.indexOf('\n', this.pos);
                this.pos = nl === -1 ? this.len : nl + 1;
            } else if (c === '/' && this.s[this.pos + 1] === '*') {
                const close = this.s.indexOf('*/', this.pos + 2);
                this.pos = close === -1 ? this.len : close + 2;
            } else if (c === '{') {
                depth++;
                this.pos++;
            } else if (c === '}') {
                this.pos++;
                if (depth === 0 && untilBrace) return;
                depth = Math.max(0, depth - 1);
            } else if (c === '<' && this.looksLikeJsxStart()) {
                const el = this.tryParseElement();
                if (el) sink.push(el);
            } else {
                this.pos++;
            }
        }
    }

    private looksLikeJsxStart(): boolean {
        const next = this.s[this.pos + 1];
        if (next !== '>' && !/[A-Za-z]/.test(next ?? '')) return false;

        let i = this.pos - 1;
        while (i >= 0 && /\s/.test(this.s[i])) i--;
        if (i < 0) return true;
        const prev = this.s[i];
        if (prev === ')' || prev === ']') return false;
        if (/[\w$]/.test(prev)) {
            let j = i;
            while (j >= 0 && /[\w$]/.test(this.s[j])) j--;
            return JSX_PRECEDING_WORDS.has(this.s.slice(j + 1, i + 1));
        }
        return true;
    }

    private skipQuoted(quote: string): void {
        this.pos++;
        while (this.pos < this.len) {
            const c = this.s[this.pos];
            if (c === '\\') { this.pos += 2; continue; }
            this.pos++;
            if (c === quote || c === '\n') return;
        }
    }

    private skipTemplate(sink: ElementNode[]): void {
        this.pos++;
        while (this.pos < this.len) {
            const c = this.s[this.pos];
            if (c === '\\') { this.pos += 2; continue; }
            if (c === '`') { this.pos++; return; }
            if (c === '$' && this.s[this.pos + 1] === '{') {
                this.pos += 2;
                this.parseJs(sink, true);
                continue;
            }
            this.pos++;
        }
    }

    // ---- Markup ----------------------------------------------------------

    /** Parse element children / document text until a closing tag ends `parent`. */
    private parseText(sink: ElementNode[], parent: ElementNode | undefined): void {
        while (this.pos < this.len) {
            const c = this.s[this.pos];
            if (c === '<') {
                if (this.s.startsWith('</', this.pos)) {
                    const close = this.s.indexOf('>', this.pos);
                    this.pos = close === -1 ? this.len : close + 1;
                    if (parent) return;
                    continue;
                }
                if (this.s.startsWith('<!--', this.pos)) {
                    const close = this.s.indexOf('-->', this.pos + 4);
                    this.pos = close === -1 ? this.len : close + 3;
                    continue;
                }
                if (this.s[this.pos + 1] === '!' || this.s[this.pos + 1] === '?') {
                    const close = this.s.indexOf('>', this.pos);
                    this.pos = close === -1 ? this.len : close + 1;
                    continue;
                }
                const next = this.s[this.pos + 1] ?? '';
                if (next === '>' || /[A-Za-z]/.test(next)) {
                    const el = this.tryParseElement();
                    if (el) sink.push(el);
                    continue;
                }
                this.pos++;
            } else if (c === '{') {
                // JSX child expression, Vue/Angular `{{ }}`, Svelte `{#if}` blocks.
                this.pos++;
                this.parseJs(sink, true);
            } else {
                this.pos++;
            }
        }
    }

    private tryParseElement(): ElementNode | undefined {
        const start = this.pos;
        const fail = () => { this.pos = start + 1; return undefined; };
        this.pos++;

        let tag = '';
        if (this.s[this.pos] !== '>') {
            const m = /^[A-Za-z][\w.:-]*/.exec(this.s.slice(this.pos, this.pos + 200));
            if (!m) return fail();
            tag = m[0];
            this.pos += tag.length;
        }

        const el: ElementNode = { tag, classes: [], start, openEnd: start, end: start, key: '', children: [] };
        let selfClosing = false;

        for (;;) {
            this.skipWhitespace();
            if (this.pos >= this.len) return fail();
            const c = this.s[this.pos];
            if (c === '>') { this.pos++; break; }
            if (c === '/' && this.s[this.pos + 1] === '>') { this.pos += 2; selfClosing = true; break; }
            if (c === '{') {
                // JSX spread / Svelte shorthand attribute.
                this.pos++;
                this.parseJs([], true);
                continue;
            }

            const nameMatch = /^[A-Za-z_:@#*[(][\w:.\-[\]()@#*$|]*/.exec(this.s.slice(this.pos, this.pos + 200));
            if (!nameMatch) return fail();
            const name = nameMatch[0];
            this.pos += name.length;
            this.skipWhitespace();

            if (this.s[this.pos] !== '=') {
                // `<T extends X>` is a TypeScript generic, not an element.
                if (this.mode === 'jsx' && name === 'extends') return fail();
                continue;
            }
            this.pos++;
            this.skipWhitespace();

            const q = this.s[this.pos];
            let valueStart: number;
            let valueEnd: number;
            let isExpression = false;
            if (q === '"' || q === "'") {
                valueStart = this.pos + 1;
                const close = this.s.indexOf(q, valueStart);
                if (close === -1) return fail();
                valueEnd = close;
                this.pos = close + 1;
            } else if (q === '{') {
                this.pos++;
                valueStart = this.pos;
                this.parseJs([], true);
                valueEnd = this.pos - 1;
                isExpression = true;
            } else {
                valueStart = this.pos;
                while (this.pos < this.len && !/[\s>]/.test(this.s[this.pos])) this.pos++;
                valueEnd = this.pos;
            }

            const plain = PLAIN_CLASS_ATTRS.has(name);
            if (plain || BOUND_CLASS_ATTRS.has(name)) {
                const value = this.s.slice(valueStart, valueEnd);
                const classes = plain && !isExpression
                    ? splitClasses(value)
                    : classesFromExpression(value);
                el.classes = dedupe([...el.classes, ...classes]);
                el.classRange ??= { start: valueStart, end: valueEnd };
            }
        }

        el.openEnd = this.pos;
        el.end = this.pos;
        const lower = tag.toLowerCase();

        if (selfClosing || (this.mode === 'html' && VOID_ELEMENTS.has(lower))) {
            return el;
        }

        if (RAW_TEXT_ELEMENTS.has(lower) && (this.mode === 'html' || lower === 'style')) {
            const closeRe = new RegExp(`</${lower}\\s*>`, 'ig');
            closeRe.lastIndex = this.pos;
            const m = closeRe.exec(this.s);
            this.pos = m ? m.index + m[0].length : this.len;
            el.end = this.pos;
            return el;
        }

        this.parseText(el.children, el);
        el.end = this.pos;
        return el;
    }

    private skipWhitespace(): void {
        while (this.pos < this.len && /\s/.test(this.s[this.pos])) this.pos++;
    }
}

function splitClasses(value: string): string[] {
    return value.split(/\s+/).filter(isClassToken);
}

function isClassToken(token: string): boolean {
    return token.length > 0 && !/['"`{}();,=<>]|\$\{/.test(token);
}

function dedupe(items: string[]): string[] {
    return [...new Set(items)];
}

/**
 * Pull class names out of a class expression such as
 * `cn("flex", active && "ring")`, `` `card ${x ? 'a' : 'b'}` ``,
 * `{ active: isActive, 'text-red': bad }` or `styles.card`.
 */
export function classesFromExpression(expr: string): string[] {
    const out: string[] = [];

    const stringRe = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
    let m: RegExpExecArray | null;
    while ((m = stringRe.exec(expr)) !== null) {
        const body = m[2];
        if (m[1] === '`') {
            // Literal parts first, then whatever the `${}` interpolations can produce.
            out.push(...splitClasses(body.replace(/\$\{[^}]*\}/g, ' ')));
            for (const inner of body.match(/\$\{[^}]*\}/g) ?? []) {
                out.push(...classesFromExpression(inner.slice(2, -1)));
            }
        } else {
            // Object keys like `{ 'is-active': x }` are strings too — still classes.
            out.push(...splitClasses(body));
        }
    }

    const withoutStrings = expr.replace(stringRe, '""');

    // Unquoted object keys: `{ active: isActive }`.
    const keyRe = /[{,]\s*([A-Za-z_$][\w$-]*)\s*:/g;
    while ((m = keyRe.exec(withoutStrings)) !== null) out.push(m[1]);

    // CSS module access: `styles.card` (bracket access is covered by the string pass).
    const moduleRe = /\b(?:\w*[sS]tyles|classes|css)\s*\.\s*([A-Za-z_][\w-]*)/g;
    while ((m = moduleRe.exec(withoutStrings)) !== null) out.push(m[1]);

    return dedupe(out.filter(isClassToken));
}
