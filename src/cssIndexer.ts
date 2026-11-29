import * as vscode from 'vscode';
import * as postcss from 'postcss';
import * as postcssScss from 'postcss-scss';
import * as postcssLess from 'postcss-less';
import * as postcssSass from 'postcss-sass';
import { setThemeTokens, themeTokensFromCustomProperties } from './tailwindDecoder';

export interface CssDefinition {
    uri: string;
    line: number;
    startLine: number;
    startChar: number;
    endLine: number;
    endChar: number;
    selector: string;
    text: string;
}

export interface ClassUsage {
    uri: string;
    line: number;
    /** Column of the class token on that line (0 when it could not be located). */
    column: number;
    lineText: string;
}

export const STYLE_EXTENSIONS = ['.css', '.scss', '.sass', '.less'];
/** Files that can contain both markup and their own <style> blocks. */
export const TEMPLATE_EXTENSIONS = ['.html', '.htm', '.vue', '.svelte', '.astro', '.jsx', '.tsx', '.mdx'];
/** Script files scanned for class usages only (cn() calls, CSS module access, …). */
export const SCRIPT_EXTENSIONS = ['.js', '.ts', '.mjs', '.cjs', '.mts', '.cts'];

const STYLE_GLOB = '**/*.{css,scss,sass,less}';
const USAGE_GLOB = '**/*.{html,htm,vue,svelte,astro,jsx,tsx,mdx,js,ts,mjs,cjs,mts,cts}';

const DEFAULT_EXCLUDES = [
    '**/node_modules/**',
    '**/dist/**',
    '**/build/**',
    '**/.next/**',
    '**/out/**',
    '**/.turbo/**',
    '**/coverage/**'
];

const MAX_FILE_BYTES = 1024 * 1024; // skip minified bundles and generated blobs

function extOf(path: string): string {
    const slash = path.lastIndexOf('/');
    const dot = path.lastIndexOf('.');
    return dot > slash ? path.substring(dot).toLowerCase() : '';
}

export class CssIndexer {
    /** class name → definitions */
    private index = new Map<string, CssDefinition[]>();
    /** file uri → class names it defines (for fast removal and CSS-module lookups) */
    private fileClasses = new Map<string, Set<string>>();
    /** file uri → (class name → line numbers where it is used) */
    private fileUsages = new Map<string, Map<string, number[]>>();
    /** file uri → its lines, for usage previews */
    private fileLines = new Map<string, string[]>();
    /** file uri → custom properties declared in Tailwind v4 @theme blocks */
    private fileTheme = new Map<string, Record<string, string>>();

    private logger: vscode.OutputChannel | undefined;
    private refreshing: Promise<void> | undefined;
    private pendingDocTimers = new Map<string, ReturnType<typeof setTimeout>>();

    private readonly changeEmitter = new vscode.EventEmitter<void>();
    /** Fires after the index changes (full refresh or a single file). */
    readonly onDidChange = this.changeEmitter.event;

    setLogger(logger: vscode.OutputChannel) {
        this.logger = logger;
    }

    private log(message: string) {
        this.logger?.appendLine(`[ClassSpy] ${message}`);
    }

    activate(context: vscode.ExtensionContext) {
        void this.refresh();

        const watch = (glob: string) => {
            const watcher = vscode.workspace.createFileSystemWatcher(glob);
            watcher.onDidCreate(uri => this.onFileChanged(uri));
            watcher.onDidChange(uri => this.onFileChanged(uri));
            watcher.onDidDelete(uri => { this.removeFile(uri.toString()); this.afterChange(); });
            context.subscriptions.push(watcher);
        };
        watch(STYLE_GLOB);
        watch(USAGE_GLOB);

        // Re-index stylesheets as you type, so hovers reflect unsaved edits.
        context.subscriptions.push(
            vscode.workspace.onDidChangeTextDocument(e => {
                const doc = e.document;
                if (doc.uri.scheme !== 'file' || !STYLE_EXTENSIONS.includes(extOf(doc.uri.path))) {
                    return;
                }
                const key = doc.uri.toString();
                clearTimeout(this.pendingDocTimers.get(key));
                this.pendingDocTimers.set(key, setTimeout(() => {
                    this.pendingDocTimers.delete(key);
                    if (this.isExcluded(doc.uri)) return;
                    this.indexText(doc.uri, doc.getText());
                    this.afterChange();
                }, 300));
            }),
            vscode.workspace.onDidChangeConfiguration(e => {
                if (e.affectsConfiguration('classSpy.excludePatterns')
                    || e.affectsConfiguration('classSpy.utilityFunctionNames')) {
                    void this.refresh();
                }
            }),
            { dispose: () => this.pendingDocTimers.forEach(t => clearTimeout(t)) },
            this.changeEmitter,
        );
    }

    private excludePatterns(): string[] {
        return vscode.workspace.getConfiguration('classSpy').get<string[]>('excludePatterns', DEFAULT_EXCLUDES);
    }

    private isExcluded(uri: vscode.Uri): boolean {
        const rel = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/');
        return this.excludePatterns().some(p => globToRegExp(p).test(rel) || globToRegExp(p).test(uri.path));
    }

    private async onFileChanged(uri: vscode.Uri) {
        if (this.isExcluded(uri)) return;
        await this.parseFile(uri);
        this.afterChange();
    }

    /** Re-scan the whole workspace. Concurrent calls share the same run. */
    refresh(): Promise<void> {
        if (!this.refreshing) {
            this.refreshing = this.doRefresh().finally(() => { this.refreshing = undefined; });
        }
        return this.refreshing;
    }

    /** Resolves once any in-flight refresh has finished. */
    ready(): Promise<void> {
        return this.refreshing ?? Promise.resolve();
    }

    private async doRefresh() {
        const started = Date.now();
        this.index.clear();
        this.fileClasses.clear();
        this.fileUsages.clear();
        this.fileLines.clear();
        this.fileTheme.clear();

        const excludeGlob = `{${this.excludePatterns().join(',')}}`;
        const [styleFiles, usageFiles] = await Promise.all([
            vscode.workspace.findFiles(STYLE_GLOB, excludeGlob),
            vscode.workspace.findFiles(USAGE_GLOB, excludeGlob),
        ]);

        const allFiles = [...styleFiles, ...usageFiles];
        const BATCH_SIZE = 32;
        for (let i = 0; i < allFiles.length; i += BATCH_SIZE) {
            const batch = allFiles.slice(i, i + BATCH_SIZE);
            await Promise.all(batch.map(uri => this.parseFile(uri)));
        }
        this.updateTheme();
        this.log(`Indexed ${allFiles.length} files (${this.index.size} classes) in ${Date.now() - started}ms`);
        this.changeEmitter.fire();
    }

    private afterChange() {
        this.updateTheme();
        this.changeEmitter.fire();
    }

    private updateTheme() {
        const merged: Record<string, string> = {};
        for (const props of this.fileTheme.values()) {
            Object.assign(merged, props);
        }
        setThemeTokens(themeTokensFromCustomProperties(merged));
    }

    /** Number of distinct class names with at least one definition. */
    get classCount(): number {
        return this.index.size;
    }

    getAllClassNames(): string[] {
        return [...this.index.keys()];
    }

    /** Class names defined in one stylesheet (e.g. a CSS module). */
    getClassesInFile(uri: string): string[] {
        return [...(this.fileClasses.get(uri) ?? [])];
    }

    getDefinitions(className: string): CssDefinition[] {
        return this.index.get(className) || [];
    }

    /** Files that define at least one class, with the classes each defines. */
    getDefinitionFiles(): Map<string, string[]> {
        const out = new Map<string, string[]>();
        for (const [uri, classes] of this.fileClasses) {
            if (classes.size > 0) out.set(uri, [...classes]);
        }
        return out;
    }

    /** class name → number of lines that use it, across all indexed markup and scripts. */
    getUsageCounts(): Map<string, number> {
        const counts = new Map<string, number>();
        for (const usageMap of this.fileUsages.values()) {
            for (const [cls, lines] of usageMap) {
                counts.set(cls, (counts.get(cls) ?? 0) + lines.length);
            }
        }
        return counts;
    }

    async findUsages(className: string, token?: vscode.CancellationToken): Promise<ClassUsage[]> {
        await this.ready();
        const usages: ClassUsage[] = [];
        for (const [uri, usageMap] of this.fileUsages) {
            if (token?.isCancellationRequested) break;
            const lines = usageMap.get(className);
            if (!lines) continue;
            const text = this.fileLines.get(uri) ?? [];
            for (const line of lines) {
                const raw = text[line] ?? '';
                usages.push({ uri, line, column: Math.max(0, findTokenColumn(raw, className)), lineText: raw.trim() });
            }
        }
        return usages;
    }

    async parseFile(uri: vscode.Uri) {
        try {
            const stat = await vscode.workspace.fs.stat(uri);
            if (stat.size > MAX_FILE_BYTES) {
                this.removeFile(uri.toString());
                return;
            }
            const bytes = await vscode.workspace.fs.readFile(uri);
            this.indexText(uri, new TextDecoder('utf-8').decode(bytes));
        } catch (e) {
            this.log(`Error parsing ${uri.fsPath}: ${e}`);
        }
    }

    /** Index a file from its text (used for disk reads and unsaved editor content). */
    indexText(uri: vscode.Uri, text: string) {
        const key = uri.toString();
        const ext = extOf(uri.path);
        this.removeFile(key);

        if (STYLE_EXTENSIONS.includes(ext)) {
            this.processCssText(text, key, ext, 0);
            return;
        }

        const lines = text.split(/\r?\n/);
        this.fileLines.set(key, lines);
        this.fileUsages.set(key, collectUsages(lines, utilityFunctionNames()));

        if (!TEMPLATE_EXTENSIONS.includes(ext)) {
            return;
        }

        const styleRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
        let match: RegExpExecArray | null;
        while ((match = styleRegex.exec(text)) !== null) {
            const styleTag = match[0];
            const langMatch = styleTag.match(/lang\s*=\s*["']([^"']+)["']/i);
            const lang = langMatch ? langMatch[1] : 'css';
            const styleStartOffset = match.index + styleTag.indexOf('>') + 1;
            const baseLine = countNewlines(text, styleStartOffset);
            const langExt = lang.startsWith('.') ? lang : '.' + lang;
            this.processCssText(match[1], key, langExt, baseLine);
        }
    }

    private removeFile(key: string) {
        this.fileUsages.delete(key);
        this.fileLines.delete(key);
        this.fileTheme.delete(key);
        const classes = this.fileClasses.get(key);
        if (!classes) return;
        this.fileClasses.delete(key);
        for (const className of classes) {
            const defs = this.index.get(className);
            if (!defs) continue;
            const filtered = defs.filter(d => d.uri !== key);
            if (filtered.length === 0) {
                this.index.delete(className);
            } else {
                this.index.set(className, filtered);
            }
        }
    }

    private processCssText(text: string, uri: string, ext: string, baseLine: number) {
        let root: postcss.Root | postcss.Document | undefined;
        try {
            switch (ext) {
                case '.scss': root = postcssScss.parse(text); break;
                case '.sass': root = postcssSass.parse(text); break;
                case '.less': root = postcssLess.parse(text); break;
                default: root = postcss.parse(text); break;
            }
        } catch (e) {
            this.log(`Parse error in ${uri}: ${e}`);
            return;
        }

        if (!root) return;

        this.walkCssContainer(root, [], uri, baseLine);
    }

    private walkCssContainer(
        container: postcss.Container | postcss.Document | postcss.Root,
        parentSelectors: string[],
        uri: string,
        baseLine: number
    ) {
        const nodes = container.nodes;
        if (!nodes) return;
        for (const child of nodes) {
            if (child.type === 'rule') {
                const rule = child as postcss.Rule;
                const resolvedSelectors = this.resolveRuleSelectors(rule, parentSelectors);
                this.indexRule(rule, resolvedSelectors, uri, baseLine);
                this.walkCssContainer(rule, resolvedSelectors, uri, baseLine);
            } else if (child.type === 'atrule') {
                const atRule = child as postcss.AtRule;
                if (atRule.name === 'theme') {
                    this.collectTheme(atRule, uri);
                }
                this.walkCssContainer(atRule, parentSelectors, uri, baseLine);
            } else if (child.type === 'root') {
                this.walkCssContainer(child as postcss.Root, parentSelectors, uri, baseLine);
            }
        }
    }

    private collectTheme(atRule: postcss.AtRule, uri: string) {
        const props = this.fileTheme.get(uri) ?? {};
        atRule.each(node => {
            if (node.type === 'decl' && node.prop.startsWith('--')) {
                props[node.prop] = node.value.trim();
            }
        });
        this.fileTheme.set(uri, props);
    }

    private resolveRuleSelectors(rule: postcss.Rule, parentSelectors: string[]): string[] {
        const rawParts = splitSelectors(rule.selector);
        if (parentSelectors.length === 0) {
            return rawParts;
        }

        const resolved: string[] = [];
        for (const part of rawParts) {
            if (part.includes('&')) {
                for (const parent of parentSelectors) {
                    resolved.push(replaceAmpersand(parent, part));
                }
            } else {
                for (const parent of parentSelectors) {
                    resolved.push(`${parent} ${part}`);
                }
            }
        }
        return resolved;
    }

    private indexRule(rule: postcss.Rule, resolvedSelectors: string[], uri: string, baseLine: number) {
        const classNames = new Set<string>();
        for (const sel of resolvedSelectors) {
            for (const name of extractSelectorClassNames(sel)) {
                classNames.add(name);
            }
        }

        if (classNames.size === 0) return;

        const start = rule.source?.start;
        const end = rule.source?.end;
        const startLine = (start?.line ?? 1) - 1 + baseLine;
        const startChar = (start?.column ?? 1) - 1;
        const endLine = (end?.line ?? 1) - 1 + baseLine;
        const endChar = end?.column ?? 1; // postcss end column is inclusive
        const ruleText = rule.toString();

        let fileSet = this.fileClasses.get(uri);
        if (!fileSet) {
            fileSet = new Set();
            this.fileClasses.set(uri, fileSet);
        }

        for (const cls of classNames) {
            fileSet.add(cls);
            const defs = this.index.get(cls) || [];
            defs.push({
                uri,
                line: startLine,
                startLine,
                startChar,
                endLine,
                endChar,
                selector: resolvedSelectors.join(', '),
                text: ruleText
            });
            this.index.set(cls, defs);
        }
    }
}

function utilityFunctionNames(): string[] {
    return vscode.workspace.getConfiguration('classSpy').get<string[]>(
        'utilityFunctionNames',
        ['cn', 'clsx', 'classNames']
    );
}

function countNewlines(text: string, end: number): number {
    let n = 0;
    for (let i = 0; i < end; i++) {
        if (text.charCodeAt(i) === 10) n++;
    }
    return n;
}

/**
 * Pull class names out of a selector, handling escaped characters such as
 * `.md\:flex` or `.w-1\/2` so Tailwind-style custom classes index correctly.
 */
export function extractSelectorClassNames(selector: string): string[] {
    const names: string[] = [];
    const regex = /\.((?:\\.|[a-zA-Z0-9_-])+)/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(selector)) !== null) {
        // Skip decimals like "0.5s" inside selectors (e.g. keyframe percentages).
        const prev = selector[m.index - 1];
        if (prev !== undefined && /[0-9]/.test(prev)) continue;
        names.push(m[1].replace(/\\(.)/g, '$1'));
    }
    return names;
}

const CLASS_ATTR_USAGE = /(?:^|[\s<{(,])(?:class|className|:class|v-bind:class|\[class\]|\[ngClass\]|ng-class|class:list|tw)\s*=|\bclassList\.(?:add|remove|toggle|contains|replace)\s*\(|\bclass:[\w-]+/;
const CSS_MODULE_ACCESS = /\b(?:styles|classes|css|s)\s*(?:\.|\?\.|\[)/;
const TOKEN_SPLIT = /[\s"'`{}<>=;,()?&|!+]+/;

/**
 * Scan a file for class usages: class attributes, utility calls (cn/clsx…),
 * classList calls and CSS-module property access. Multi-line attribute values
 * and calls are followed until their quotes/parentheses close.
 */
export function collectUsages(lines: string[], utilityNames: string[]): Map<string, number[]> {
    const usages = new Map<string, number[]>();
    const fnRegex = utilityNames.length > 0
        ? new RegExp(`\\b(?:${utilityNames.map(escapeRegExp).join('|')})\\s*\\(`)
        : undefined;

    let parenDepth = 0;
    let openQuote: string | undefined;
    let carried = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const triggered = CLASS_ATTR_USAGE.test(line)
            || (fnRegex?.test(line) ?? false)
            || CSS_MODULE_ACCESS.test(line);
        const continuing = (parenDepth > 0 || openQuote !== undefined) && carried < 30;

        if (!triggered && !continuing) {
            parenDepth = 0;
            openQuote = undefined;
            carried = 0;
            continue;
        }
        carried = triggered ? 0 : carried + 1;

        const seen = new Set<string>();
        for (const raw of line.split(TOKEN_SPLIT)) {
            for (const token of expandToken(raw)) {
                if (!token || seen.has(token)) continue;
                seen.add(token);
                const list = usages.get(token);
                if (list) list.push(i); else usages.set(token, [i]);
            }
        }

        // Track open parens/quotes so the next lines of a multi-line value count too.
        for (const ch of line) {
            if (openQuote) {
                if (ch === openQuote) openQuote = undefined;
            } else if (ch === '"' || ch === "'" || ch === '`') {
                openQuote = ch;
            } else if (ch === '(') {
                parenDepth++;
            } else if (ch === ')' && parenDepth > 0) {
                parenDepth--;
            }
        }
        if (openQuote === "'" || openQuote === '"') {
            // Plain quotes rarely span lines in JS; only HTML attributes do.
            if (!/=\s*["'][^"']*$/.test(line) && !continuing) openQuote = undefined;
        }
    }
    return usages;
}

function expandToken(raw: string): string[] {
    if (!raw || raw.length > 200) return [];
    // styles.card / styles?.card → "card"; keep "p-0.5" style tokens whole too.
    if (raw.includes('.')) {
        const parts = raw.split(/\??\./).filter(Boolean);
        return [raw, ...parts];
    }
    return [raw];
}

/** Column of `token` as a whole class token (not part of a longer name), or -1. */
export function findTokenColumn(line: string, token: string): number {
    const re = new RegExp(String.raw`(^|[^\w-])(${escapeRegExp(token)})(?![\w-])`);
    const m = re.exec(line);
    return m ? m.index + m[1].length : -1;
}

function escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitSelectors(selector: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    for (const ch of selector) {
        if (ch === '(' || ch === '[') {
            depth++;
        } else if (ch === ')' || ch === ']') {
            if (depth > 0) { depth--; }
        } else if (ch === ',' && depth === 0) {
            parts.push(current.trim());
            current = '';
            continue;
        }
        current += ch;
    }
    if (current.trim()) {
        parts.push(current.trim());
    }
    return parts;
}

function replaceAmpersand(parent: string, selector: string): string {
    return selector.replace(/&/g, parent);
}

const globCache = new Map<string, RegExp>();

/** Minimal glob → RegExp for exclude checks on watcher events (**, *, ?, {a,b}). */
export function globToRegExp(glob: string): RegExp {
    const cached = globCache.get(glob);
    if (cached) return cached;
    let re = '';
    for (let i = 0; i < glob.length; i++) {
        const ch = glob[i];
        if (ch === '*') {
            if (glob[i + 1] === '*') {
                re += '.*';
                i++;
                if (glob[i + 1] === '/') i++;
            } else {
                re += '[^/]*';
            }
        } else if (ch === '?') {
            re += '[^/]';
        } else if (ch === '{') {
            re += '(?:';
        } else if (ch === '}') {
            re += ')';
        } else if (ch === ',') {
            re += '|';
        } else {
            re += escapeRegExp(ch);
        }
    }
    const regex = new RegExp(`^${re}$`);
    globCache.set(glob, regex);
    return regex;
}
