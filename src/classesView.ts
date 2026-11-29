import * as path from 'path';
import * as vscode from 'vscode';
import { CssDefinition, CssIndexer } from './cssIndexer';
import { createHoverMarkdown, inlineCode } from './markdown';

export const CLASSES_VIEW_ID = 'classSpy.classes';
export const CLASS_DECORATION_SCHEME = 'classspy-class';
const UNUSED_CONTEXT_KEY = 'classSpy.classes.unusedOnly';

interface SheetNode { type: 'sheet'; uri: string; classes: string[]; unused: number }
interface SheetClassNode { type: 'class'; sheet: SheetNode; name: string; uses: number }
export type ClassesNode = SheetNode | SheetClassNode;

/**
 * Every stylesheet in the workspace with the classes it defines and how often
 * each is used in markup and scripts. Classes with no usages are dimmed.
 */
export class ClassesViewProvider implements vscode.TreeDataProvider<ClassesNode>, vscode.FileDecorationProvider, vscode.Disposable {
    private readonly changeEmitter = new vscode.EventEmitter<ClassesNode | undefined | void>();
    readonly onDidChangeTreeData = this.changeEmitter.event;
    private readonly decorationEmitter = new vscode.EventEmitter<vscode.Uri | vscode.Uri[] | undefined>();
    readonly onDidChangeFileDecorations = this.decorationEmitter.event;

    private sheets: SheetNode[] = [];
    private usage = new Map<string, number>();
    private unusedOnly = false;
    private dirty = true;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private view: vscode.TreeView<ClassesNode> | undefined;
    private readonly disposables: vscode.Disposable[] = [];

    constructor(private readonly indexer: CssIndexer) {
        void vscode.commands.executeCommand('setContext', UNUSED_CONTEXT_KEY, false);
        this.disposables.push(
            this.changeEmitter,
            this.decorationEmitter,
            indexer.onDidChange(() => this.invalidate()),
        );
    }

    attach(view: vscode.TreeView<ClassesNode>): void {
        this.view = view;
        this.disposables.push(view.onDidChangeVisibility(e => {
            if (e.visible && this.dirty) this.fire();
        }));
    }

    setUnusedOnly(value: boolean): void {
        this.unusedOnly = value;
        void vscode.commands.executeCommand('setContext', UNUSED_CONTEXT_KEY, value);
        this.fire();
    }

    /** Rebuilding walks every indexed file, so it is debounced and skipped while hidden. */
    private invalidate(): void {
        this.dirty = true;
        if (!this.view?.visible) return;
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => this.fire(), 500);
    }

    private fire(): void {
        this.dirty = true;
        this.changeEmitter.fire();
        this.decorationEmitter.fire(undefined);
    }

    private rebuild(): void {
        this.usage = this.indexer.getUsageCounts();
        this.sheets = [...this.indexer.getDefinitionFiles()]
            .map(([uri, classes]): SheetNode => ({
                type: 'sheet',
                uri,
                classes: [...classes].sort((a, b) => a.localeCompare(b)),
                unused: classes.filter(c => !this.usage.get(c)).length,
            }))
            .sort((a, b) => vscode.workspace.asRelativePath(vscode.Uri.parse(a.uri)).localeCompare(vscode.workspace.asRelativePath(vscode.Uri.parse(b.uri))));
        this.dirty = false;

        if (this.view) {
            const total = this.sheets.reduce((n, s) => n + s.classes.length, 0);
            const unused = this.sheets.reduce((n, s) => n + s.unused, 0);
            this.view.description = `${total} classes · ${unused} unused`;
            this.view.message = this.unusedOnly && unused === 0 ? 'Every class is used somewhere.' : undefined;
        }
    }

    getChildren(node?: ClassesNode): ClassesNode[] {
        if (!node) {
            if (this.dirty) this.rebuild();
            return this.unusedOnly ? this.sheets.filter(s => s.unused > 0) : this.sheets;
        }
        if (node.type === 'class') return [];
        return node.classes
            .map((name): SheetClassNode => ({ type: 'class', sheet: node, name, uses: this.usage.get(name) ?? 0 }))
            .filter(c => !this.unusedOnly || c.uses === 0);
    }

    getTreeItem(node: ClassesNode): vscode.TreeItem {
        if (node.type === 'sheet') {
            const uri = vscode.Uri.parse(node.uri);
            const item = new vscode.TreeItem(uri, vscode.TreeItemCollapsibleState.Collapsed);
            item.id = `sheet:${node.uri}`;
            item.iconPath = vscode.ThemeIcon.File;
            const dir = path.posix.dirname(vscode.workspace.asRelativePath(uri));
            item.description = `${dir === '.' ? '' : dir + ' · '}${node.classes.length} classes${node.unused ? ` · ${node.unused} unused` : ''}`;
            item.contextValue = 'stylesheet';
            return item;
        }

        const item = new vscode.TreeItem(node.name, vscode.TreeItemCollapsibleState.None);
        item.id = `class:${node.sheet.uri}#${node.name}`;
        const unused = node.uses === 0;
        item.description = unused ? 'unused' : `${node.uses} use${node.uses === 1 ? '' : 's'}`;
        item.iconPath = new vscode.ThemeIcon('symbol-class', new vscode.ThemeColor(unused ? 'disabledForeground' : 'charts.orange'));
        if (unused) {
            item.resourceUri = vscode.Uri.from({ scheme: CLASS_DECORATION_SCHEME, path: '/' + encodeURIComponent(node.name), query: 'unused=1' });
        }
        item.contextValue = unused ? 'sheetClass.unused' : 'sheetClass';
        const def = this.definitionIn(node);
        if (def) {
            item.command = { command: 'classSpy.classes.open', title: 'Open Definition', arguments: [def.uri, def.startLine, def.startChar] };
        }
        return item;
    }

    resolveTreeItem(item: vscode.TreeItem, node: ClassesNode): vscode.TreeItem {
        if (node.type !== 'class') return item;
        const md = createHoverMarkdown();
        md.appendMarkdown(`**${inlineCode('.' + node.name)}** · ${node.uses === 0 ? 'no usages found in markup or scripts' : `used on ${node.uses} line${node.uses === 1 ? '' : 's'}`}  \n\n`);
        const defs = this.indexer.getDefinitions(node.name).filter(d => d.uri === node.sheet.uri);
        for (const def of defs.slice(0, 3)) md.appendCodeblock(def.text, 'css');
        if (node.uses === 0) {
            md.appendMarkdown(`\n*Classes built at runtime (e.g. \`"btn-" + size\`) can't be seen, so double-check before deleting.*`);
        }
        item.tooltip = md;
        return item;
    }

    provideFileDecoration(uri: vscode.Uri): vscode.FileDecoration | undefined {
        if (uri.scheme !== CLASS_DECORATION_SCHEME) return undefined;
        return new vscode.FileDecoration(undefined, 'No usages found', new vscode.ThemeColor('disabledForeground'));
    }

    definitionIn(node: SheetClassNode): CssDefinition | undefined {
        return this.indexer.getDefinitions(node.name).find(d => d.uri === node.sheet.uri);
    }

    dispose(): void {
        if (this.timer) clearTimeout(this.timer);
        this.disposables.forEach(d => d.dispose());
    }
}

export function registerClassesView(context: vscode.ExtensionContext, indexer: CssIndexer): ClassesViewProvider {
    const provider = new ClassesViewProvider(indexer);
    const view = vscode.window.createTreeView(CLASSES_VIEW_ID, { treeDataProvider: provider, showCollapseAll: true });
    provider.attach(view);

    const classAt = async (node: SheetClassNode) => {
        const def = provider.definitionIn(node);
        if (!def) return undefined;
        const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(def.uri));
        // Point at the class name inside the selector so the reference provider recognises it.
        const start = doc.offsetAt(new vscode.Position(def.startLine, def.startChar));
        const idx = doc.getText().indexOf('.' + node.name, start);
        const pos = doc.positionAt(idx === -1 ? start : idx + 1);
        return { doc, pos };
    };

    context.subscriptions.push(
        provider,
        view,
        vscode.window.registerFileDecorationProvider(provider),
        vscode.commands.registerCommand('classSpy.classes.showUnusedOnly', () => provider.setUnusedOnly(true)),
        vscode.commands.registerCommand('classSpy.classes.showAll', () => provider.setUnusedOnly(false)),
        vscode.commands.registerCommand('classSpy.classes.open', async (uri: string, line: number, character: number) => {
            const pos = new vscode.Position(line, character);
            await vscode.window.showTextDocument(vscode.Uri.parse(uri), { selection: new vscode.Range(pos, pos), preview: true });
        }),
        vscode.commands.registerCommand('classSpy.classes.copy', async (node?: ClassesNode) => {
            const n = node ?? view.selection[0];
            if (n?.type !== 'class') return;
            await vscode.env.clipboard.writeText(n.name);
            vscode.window.setStatusBarMessage(`Class Spy: copied ${n.name}`, 3000);
        }),
        vscode.commands.registerCommand('classSpy.classes.findReferences', async (node?: ClassesNode) => {
            const n = node ?? view.selection[0];
            if (n?.type !== 'class') return;
            const at = await classAt(n);
            if (!at) return;
            const found = await vscode.commands.executeCommand<vscode.Location[]>('vscode.executeReferenceProvider', at.doc.uri, at.pos);
            await vscode.window.showTextDocument(at.doc, { selection: new vscode.Range(at.pos, at.pos), preview: true });
            if (!found || found.length === 0) {
                vscode.window.showInformationMessage(`Class Spy: no references found for .${n.name}.`);
                return;
            }
            await vscode.commands.executeCommand('editor.action.showReferences', at.doc.uri, at.pos, found);
        }),
    );
    return provider;
}
