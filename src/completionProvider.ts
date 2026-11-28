import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { extractClassList } from './classExtractor';
import { findImportedStylesheets } from './importResolver';
import { cssModuleClassNames, findCssModuleImports, sameUri } from './cssModules';

class ClassCompletionItem extends vscode.CompletionItem {
    constructor(label: string, readonly className: string) {
        super(label, vscode.CompletionItemKind.Value);
    }
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * Suggests class names from the workspace CSS index inside class attributes
 * and utility calls, and CSS-module class names after `styles.`.
 */
export class ClassCompletionProvider implements vscode.CompletionItemProvider<ClassCompletionItem> {
    static readonly triggerCharacters = ['"', "'", '`', ' ', '.'];

    constructor(private indexer: CssIndexer) {}

    provideCompletionItems(
        document: vscode.TextDocument,
        position: vscode.Position,
        _token: vscode.CancellationToken,
        context: vscode.CompletionContext
    ): ClassCompletionItem[] | undefined {
        if (!vscode.workspace.getConfiguration('classSpy').get<boolean>('completion.enabled', true)) {
            return undefined;
        }

        const moduleItems = this.cssModuleCompletions(document, position);
        if (moduleItems) {
            return moduleItems;
        }
        if (context.triggerCharacter === '.') {
            return undefined;
        }
        // Space is typed constantly; skip the (whole-document) context scan when
        // the line has no string before the cursor, so it can't be a class value.
        if (context.triggerCharacter === ' '
            && !/["'`]/.test(document.lineAt(position.line).text.slice(0, position.character))) {
            return undefined;
        }

        const existing = extractClassList(document, position);
        if (!existing) {
            return undefined;
        }

        const wordRange = document.getWordRangeAtPosition(position, /[\w-]+/);
        const range = wordRange && wordRange.start.isBefore(position)
            ? new vscode.Range(wordRange.start, position)
            : new vscode.Range(position, position);
        const typed = document.getText(range);
        const alreadyUsed = new Set(existing.filter(c => c !== typed));

        const currentUri = document.uri.toString();
        const imports = findImportedStylesheets(document).map(i => i.uri);

        const items: ClassCompletionItem[] = [];
        for (const cls of this.indexer.getAllClassNames()) {
            if (alreadyUsed.has(cls)) continue;
            const defs = this.indexer.getDefinitions(cls);
            const local = defs.some(d => d.uri === currentUri);
            const imported = !local && defs.some(d => imports.some(u => sameUri(d.uri, u)));

            const item = new ClassCompletionItem(cls, cls);
            item.range = range;
            item.sortText = `${local ? '0' : imported ? '1' : '2'}${cls}`;
            item.detail = defs.length > 0
                ? `${vscode.workspace.asRelativePath(vscode.Uri.parse(defs[0].uri))}${defs.length > 1 ? ` (+${defs.length - 1})` : ''}`
                : undefined;
            items.push(item);
        }
        return items;
    }

    resolveCompletionItem(item: ClassCompletionItem): ClassCompletionItem {
        const def = this.indexer.getDefinitions(item.className)[0];
        if (def) {
            const md = new vscode.MarkdownString();
            md.appendCodeblock(def.text, 'css');
            item.documentation = md;
        }
        return item;
    }

    private cssModuleCompletions(document: vscode.TextDocument, position: vscode.Position): ClassCompletionItem[] | undefined {
        const before = document.lineAt(position.line).text.slice(0, position.character);
        const m = before.match(/([A-Za-z_$][\w$]*)(\??\.)([\w$-]*)$/);
        if (!m) return undefined;

        const module = findCssModuleImports(document).find(i => i.name === m[1]);
        if (!module) return undefined;

        const accessStart = position.character - m[2].length - m[3].length;
        const propStart = position.character - m[3].length;
        const items: ClassCompletionItem[] = [];

        for (const cls of cssModuleClassNames(this.indexer, module)) {
            const item = new ClassCompletionItem(cls, cls);
            if (IDENTIFIER.test(cls)) {
                item.range = new vscode.Range(position.line, propStart, position.line, position.character);
            } else {
                // `styles.btn-primary` is not valid JS — rewrite to `styles['btn-primary']`.
                item.range = new vscode.Range(position.line, accessStart, position.line, position.character);
                item.insertText = `${m[2] === '?.' ? '?.' : ''}['${cls}']`;
                item.filterText = `${m[2]}${cls}`;
            }
            item.kind = vscode.CompletionItemKind.Property;
            item.detail = `${module.name} · ${vscode.workspace.asRelativePath(module.uri)}`;
            item.sortText = cls;
            items.push(item);
        }
        return items;
    }
}
