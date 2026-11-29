/**
 * Text-level helpers for following a JSX component to its source: which module
 * a name is imported from, and where a component is declared inside a file.
 * No VS Code dependency; file access lives in componentResolver.ts.
 */

export interface ImportBinding {
    /** Module specifier as written, e.g. `./Button` or `@/components/ui`. */
    specifier: string;
    /** Exported name, or 'default'. */
    imported: string;
}

/** Map local identifiers to where they are imported from. */
export function findImports(text: string): Map<string, ImportBinding> {
    const out = new Map<string, ImportBinding>();
    const importRe = /import\s+(?!type\s)([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = importRe.exec(text)) !== null) {
        const clause = m[1].trim();
        const specifier = m[2];
        if (clause.length > 500) continue;

        const namespace = /^\*\s+as\s+([A-Za-z_$][\w$]*)$/.exec(clause);
        if (namespace) {
            out.set(namespace[1], { specifier, imported: '*' });
            continue;
        }
        const named = /\{([\s\S]*)\}/.exec(clause);
        const defaultPart = clause.replace(/\{[\s\S]*\}/, '').replace(/,/g, ' ').trim();
        if (defaultPart && /^[A-Za-z_$][\w$]*$/.test(defaultPart)) {
            out.set(defaultPart, { specifier, imported: 'default' });
        }
        if (named) {
            for (const raw of named[1].split(',')) {
                const part = raw.trim().replace(/^type\s+/, '');
                if (!part) continue;
                const as = /^([\w$]+)\s+as\s+([\w$]+)$/.exec(part);
                if (as) out.set(as[2], { specifier, imported: as[1] });
                else if (/^[\w$]+$/.test(part)) out.set(part, { specifier, imported: part });
            }
        }
    }
    return out;
}

/** Where a re-export (`export { X } from`, `export * from`) might lead for `name`. */
export function findReExports(text: string, name: string): { specifier: string; imported: string }[] {
    const out: { specifier: string; imported: string }[] = [];
    const namedRe = /export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = namedRe.exec(text)) !== null) {
        for (const raw of m[1].split(',')) {
            const part = raw.trim().replace(/^type\s+/, '');
            const as = /^([\w$]+)\s+as\s+([\w$]+)$/.exec(part);
            const exported = as ? as[2] : part;
            const local = as ? as[1] : part;
            if (exported === name) out.push({ specifier: m[2], imported: local });
        }
    }
    const starRe = /export\s*\*\s*from\s*['"]([^'"]+)['"]/g;
    while ((m = starRe.exec(text)) !== null) {
        if (name !== 'default') out.push({ specifier: m[1], imported: name });
    }
    return out;
}

/** A declaration at the start of a line with no indentation, i.e. top level. */
const DECL_START = /(?:^|\n)(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s/g;

function escapeRe(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Source range of a component declaration (`function Name`, `const Name =`,
 * `class Name`, or the default export), up to the next top-level declaration.
 * Returns undefined when the file does not declare it.
 */
export function findDeclarationRange(text: string, name: string): { start: number; end: number } | undefined {
    let start: number | undefined;

    if (name === 'default') {
        const fn = /export\s+default\s+(?:async\s+)?(?:function\*?|class)\b/.exec(text);
        if (fn) {
            start = fn.index;
        } else {
            // `export default Card;` / `export default memo(Card)` / `forwardRef(Card)`
            const ref = /export\s+default\s+(?:[\w$.]+\(\s*)*([A-Za-z_$][\w$]*)/.exec(text);
            if (ref && !/^(?:function|class|async)$/.test(ref[1])) {
                return findDeclarationRange(text, ref[1]);
            }
        }
    } else {
        const n = escapeRe(name);
        const decl = new RegExp(`(?:^|\\n)[ \\t]*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function\\*?\\s+${n}\\b|(?:const|let|var)\\s+${n}\\b|class\\s+${n}\\b)`).exec(text);
        if (decl) start = decl.index;
    }

    if (start === undefined) return undefined;
    DECL_START.lastIndex = start + 1;
    let end = text.length;
    let m: RegExpExecArray | null;
    while ((m = DECL_START.exec(text)) !== null) {
        if (m.index > start) {
            end = m.index;
            break;
        }
    }
    return { start, end };
}

/** Candidate files for an import specifier that was resolved to `basePath`. */
export function moduleFileCandidates(basePath: string): string[] {
    if (/\.(?:tsx|jsx|ts|js|mjs|cjs|vue|svelte|astro)$/.test(basePath)) return [basePath];
    const exts = ['.tsx', '.jsx', '.ts', '.js'];
    return [
        ...exts.map(e => basePath + e),
        ...exts.map(e => `${basePath}/index${e}`),
    ];
}
