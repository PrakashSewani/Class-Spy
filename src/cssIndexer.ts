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

        const excludePatterns = vscode.workspace.getConfiguration('classSpy').get<string[]>('excludePatterns', ['**/node_modules/**']);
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
        const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const classRegex = new RegExp(`\\b${escaped}\\b`);

        // Use cached content when available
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
                if (classRegex.test(lines[i])) {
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

    private async parseFile(uri: vscode.Uri) {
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

        root.walkRules(rule => {
            const selectors = rule.selector.split(',').map(s => s.trim());
            const classNames = new Set<string>();
            for (const sel of selectors) {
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
                    selector: rule.selector,
                    text: ruleText
                });
                this.index.set(cls, defs);
            });
        });
    }
}
