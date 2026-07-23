import * as vscode from 'vscode';
import * as postcss from 'postcss';
import * as postcssScss from 'postcss-scss';
import * as postcssLess from 'postcss-less';
import * as postcssSass from 'postcss-sass';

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
    lineText: string;
}

export class CssIndexer {
    private index = new Map<string, CssDefinition[]>();
    private watchers: vscode.FileSystemWatcher[] = [];
    private templateFiles: vscode.Uri[] = [];
    private fileContentCache = new Map<string, string[]>();
    private logger: vscode.OutputChannel | undefined;

    setLogger(logger: vscode.OutputChannel) {
        this.logger = logger;
    }

    private log(message: string) {
        this.logger?.appendLine(`[ClassSpy] ${message}`);
    }

    activate(context: vscode.ExtensionContext) {
        this.refresh();

        const cssWatcher = vscode.workspace.createFileSystemWatcher('**/*.{css,scss,sass,less}');
        cssWatcher.onDidCreate(uri => this.parseFile(uri));
        cssWatcher.onDidChange(uri => this.parseFile(uri));
        cssWatcher.onDidDelete(uri => this.removeFile(uri));
        context.subscriptions.push(cssWatcher);
        this.watchers.push(cssWatcher);

        const tplWatcher = vscode.workspace.createFileSystemWatcher('**/*.{html,htm,vue,svelte,astro,jsx,tsx}');
        tplWatcher.onDidCreate(uri => this.parseFile(uri));
        tplWatcher.onDidChange(uri => this.parseFile(uri));
        tplWatcher.onDidDelete(uri => this.removeFile(uri));
        context.subscriptions.push(tplWatcher);
        this.watchers.push(tplWatcher);
    }

    async refresh() {
        this.index.clear();
        this.templateFiles = [];
        this.fileContentCache.clear();

        const excludePatterns = vscode.workspace.getConfiguration('classSpy').get<string[]>('excludePatterns', [
            '**/node_modules/**',
            '**/dist/**',
            '**/build/**',
            '**/.next/**',
            '**/out/**',
            '**/.turbo/**',
            '**/coverage/**'
        ]);
        const excludeGlob = `{${excludePatterns.join(',')}}`;

        const cssFiles = await vscode.workspace.findFiles('**/*.{css,scss,sass,less}', excludeGlob);
        const tplFiles = await vscode.workspace.findFiles('**/*.{html,htm,vue,svelte,astro,jsx,tsx}', excludeGlob);
        this.templateFiles = tplFiles;

        const allFiles = [...cssFiles, ...tplFiles];
        const BATCH_SIZE = 20;
        for (let i = 0; i < allFiles.length; i += BATCH_SIZE) {
            const batch = allFiles.slice(i, i + BATCH_SIZE);
            await Promise.all(batch.map(uri => this.parseFile(uri)));
        }
        this.log(`Indexed ${allFiles.length} files`);
    }

    async findUsages(className: string): Promise<ClassUsage[]> {
        const usages: ClassUsage[] = [];
        const utilityNames = vscode.workspace.getConfiguration('classSpy').get<string[]>(
            'utilityFunctionNames',
            ['cn', 'clsx', 'classNames']
        );
        const getLines = async (uri: vscode.Uri): Promise<string[]> => {
            const key = uri.toString();
            const cached = this.fileContentCache.get(key);
            if (cached) return cached;
            try {
                const doc = await vscode.workspace.openTextDocument(uri);
                const lines = doc.getText().split('\n');
                this.fileContentCache.set(key, lines);
                return lines;
            } catch {
                return [];
            }
        };

        for (const uri of this.templateFiles) {
            const lines = await getLines(uri);
            for (let i = 0; i < lines.length; i++) {
                if (lineHasClassUsage(lines[i], className, utilityNames)) {
                    usages.push({
                        uri: uri.toString(),
                        line: i,
                        lineText: lines[i].trim()
                    });
                }
            }
        }
        return usages;
    }

    getDefinitions(className: string): CssDefinition[] {
        return this.index.get(className) || [];
    }

    async parseFile(uri: vscode.Uri) {
        try {
            const doc = await vscode.workspace.openTextDocument(uri);
            const text = doc.getText();
            const ext = uri.path.substring(uri.path.lastIndexOf('.')).toLowerCase();
            const isTemplate = ['.html', '.htm', '.vue', '.svelte', '.astro', '.jsx', '.tsx'].includes(ext);

            // Cache template file content
            if (isTemplate) {
                this.fileContentCache.set(uri.toString(), text.split('\n'));
            }

            this.removeFile(uri);

            if (!isTemplate) {
                this.processCssText(text, uri.toString(), ext, 0);
            } else {
                const uriStr = uri.toString();
                if (!this.templateFiles.some(f => f.toString() === uriStr)) {
                    this.templateFiles.push(uri);
                }
                const styleRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
                let match: RegExpExecArray | null;
                while ((match = styleRegex.exec(text)) !== null) {
                    const styleContent = match[1];
                    const styleTag = match[0];
                    const langMatch = styleTag.match(/lang\s*=\s*["']([^"']+)["']/i);
                    const lang = langMatch ? langMatch[1] : 'css';

                    const styleStartOffset = match.index + match[0].indexOf('>') + 1;
                    const styleStartPos = doc.positionAt(styleStartOffset);
                    const baseLine = styleStartPos.line;

                    const langExt = lang.startsWith('.') ? lang : '.' + lang;
                    this.processCssText(styleContent, uri.toString(), langExt, baseLine);
                }
            }
        } catch (e) {
            this.log(`Error parsing ${uri.fsPath}: ${e}`);
        }
    }

    private removeFile(uri: vscode.Uri) {
        const key = uri.toString();
        this.templateFiles = this.templateFiles.filter(f => f.toString() !== key);
        this.fileContentCache.delete(key);
        for (const [className, defs] of this.index.entries()) {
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
                this.walkCssContainer(child as postcss.AtRule, parentSelectors, uri, baseLine);
            } else if (child.type === 'root') {
                this.walkCssContainer(child as postcss.Root, parentSelectors, uri, baseLine);
            }
        }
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
            const matches = sel.match(/\.([a-zA-Z0-9_-]+)/g);
            if (matches) {
                matches.forEach(m => classNames.add(m.substring(1)));
            }
        }

        if (classNames.size === 0) return;

        const start = rule.source?.start;
        const end = rule.source?.end;
        const startLine = (start?.line ?? 1) - 1 + baseLine;
        const startChar = (start?.column ?? 1) - 1;
        const endLine = (end?.line ?? 1) - 1 + baseLine;
        const endChar = (end?.column ?? 1) - 1;
        const line = startLine;
        const ruleText = rule.toString();

        classNames.forEach(cls => {
            const defs = this.index.get(cls) || [];
            defs.push({
                uri,
                line,
                startLine,
                startChar,
                endLine,
                endChar,
                selector: resolvedSelectors.join(', '),
                text: ruleText
            });
            this.index.set(cls, defs);
        });
    }
}

const CLASS_ATTR_USAGE = /(?:class|className|:class|v-bind:class|\[class\]|\[ngClass\]|ng-class)\s*=/i;

function lineHasClassUsage(line: string, className: string, utilityNames: string[]): boolean {
    const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`\\b${escaped}\\b`).test(line)) {
        return false;
    }
    if (CLASS_ATTR_USAGE.test(line)) {
        return true;
    }
    for (const name of utilityNames) {
        const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\b${escapedName}\\s*\\(`).test(line)) {
            return true;
        }
    }
    return false;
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
