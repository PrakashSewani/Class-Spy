import * as vscode from 'vscode';
import { ElementNode, MarkupMode, parseElementTree } from './elementTree';
import { findDeclarationRange, findImports, findReExports, moduleFileCandidates } from './componentLocator';
import { resolveImportPath } from './importResolver';

export interface ParsedDocument {
    document: vscode.TextDocument;
    roots: ElementNode[];
    imports: ReturnType<typeof findImports>;
}

export interface ResolvedComponent {
    source: ParsedDocument;
    /** The component's own top-level elements. */
    roots: ElementNode[];
}

export const MODE_BY_LANGUAGE: Record<string, MarkupMode> = {
    javascript: 'jsx',
    javascriptreact: 'jsx',
    typescript: 'jsx',
    typescriptreact: 'jsx',
    mdx: 'jsx',
    html: 'html',
    vue: 'html',
    svelte: 'html',
    astro: 'html',
    angular: 'html',
};

function modeForPath(p: string): MarkupMode {
    return /\.(?:vue|svelte|astro|html?)$/i.test(p) ? 'html' : 'jsx';
}

const parsedCache = new Map<string, { version: number; parsed: ParsedDocument }>();

export function parseDocument(document: vscode.TextDocument): ParsedDocument | undefined {
    const mode = MODE_BY_LANGUAGE[document.languageId] ?? (document.uri.scheme === 'file' ? modeForPath(document.uri.path) : undefined);
    if (!mode) return undefined;
    const key = document.uri.toString();
    const cached = parsedCache.get(key);
    if (cached && cached.parsed.document === document && cached.version === document.version) {
        return cached.parsed;
    }
    const text = document.getText();
    let roots: ElementNode[] = [];
    try {
        roots = parseElementTree(text, mode);
    } catch {
        roots = [];
    }
    const parsed: ParsedDocument = { document, roots, imports: findImports(text) };
    parsedCache.set(key, { version: document.version, parsed });
    if (parsedCache.size > 50) parsedCache.delete(parsedCache.keys().next().value as string);
    return parsed;
}

/** Component tags look like `Button` or `UI.Button`. */
export function isComponentTag(tag: string): boolean {
    return /^[A-Z]/.test(tag) || (tag.includes('.') && /^[A-Za-z]/.test(tag));
}

/**
 * Cheap, synchronous guess whether a component can be followed to source:
 * it is imported from a relative/alias path or declared in the same file.
 */
export function canResolve(parsed: ParsedDocument, tag: string): boolean {
    if (!isComponentTag(tag)) return false;
    const local = tag.split('.')[0];
    const binding = parsed.imports.get(local);
    if (binding) return isLocalSpecifier(binding.specifier);
    return findDeclarationRange(parsed.document.getText(), local) !== undefined;
}

function isLocalSpecifier(spec: string): boolean {
    return spec.startsWith('.') || /^[@~#]\//.test(spec) || spec.startsWith('/');
}

async function exists(uri: vscode.Uri): Promise<boolean> {
    try {
        const stat = await vscode.workspace.fs.stat(uri);
        return stat.type === vscode.FileType.File;
    } catch {
        return false;
    }
}

async function resolveModule(from: vscode.Uri, specifier: string): Promise<vscode.Uri | undefined> {
    if (!isLocalSpecifier(specifier)) return undefined;
    const base = resolveImportPath(from, specifier);
    if (!base) return undefined;
    for (const candidate of moduleFileCandidates(base.path)) {
        const uri = base.with({ path: candidate });
        if (await exists(uri)) return uri;
    }
    return undefined;
}

async function openParsed(uri: vscode.Uri): Promise<ParsedDocument | undefined> {
    try {
        return parseDocument(await vscode.workspace.openTextDocument(uri));
    } catch {
        return undefined;
    }
}

function rootsInRange(roots: ElementNode[], range: { start: number; end: number }): ElementNode[] {
    return roots.filter(r => r.start >= range.start && r.start < range.end);
}

/** Find `name` (or 'default') in a parsed file, following barrel re-exports a few levels. */
async function locate(parsed: ParsedDocument, name: string, depth: number): Promise<ResolvedComponent | undefined> {
    const text = parsed.document.getText();
    const range = findDeclarationRange(text, name);
    if (range) {
        const roots = rootsInRange(parsed.roots, range);
        return roots.length > 0 ? { source: parsed, roots } : undefined;
    }
    // Single-file components (Vue, Svelte, Astro) are the whole template.
    if (name === 'default' && /\.(?:vue|svelte|astro)$/i.test(parsed.document.uri.path)) {
        return parsed.roots.length > 0 ? { source: parsed, roots: parsed.roots } : undefined;
    }
    if (depth >= 3) return undefined;
    for (const re of findReExports(text, name)) {
        const uri = await resolveModule(parsed.document.uri, re.specifier);
        const next = uri && await openParsed(uri);
        const found = next && await locate(next, re.imported, depth + 1);
        if (found) return found;
    }
    return undefined;
}

/** Follow a component used in `parsed` to the elements it renders. */
export async function resolveComponent(parsed: ParsedDocument, tag: string): Promise<ResolvedComponent | undefined> {
    if (!isComponentTag(tag)) return undefined;
    const [local, member] = tag.split('.');
    const binding = parsed.imports.get(local);

    if (!binding) {
        return member ? undefined : locate(parsed, local, 0);
    }
    const uri = await resolveModule(parsed.document.uri, binding.specifier);
    if (!uri) return undefined;
    const target = await openParsed(uri);
    if (!target) return undefined;
    // `import * as UI` / `UI.Button` → look up the member; otherwise the imported name.
    return locate(target, member ?? binding.imported, 0);
}
