import * as path from 'path';
import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { ElementNode, findElementAt } from './elementTree';
import { appendClassDetails } from './hoverProvider';
import { createHoverMarkdown, inlineCode } from './markdown';
import { decodeTailwindClass } from './tailwindDecoder';
import { sortDefinitionsByRelevance } from './definitionSort';
import { createClassDefinition } from './createClassCommand';
import {
    CheckOptions, ClassKind, ClassSource, Issue, analyzeElement, classKind, classOffset, collectClasses,
    finalStyles, formatFinalStyles, selectorOptions, selectorPath, splitVariants,
} from './classAnalysis';
import { ParsedDocument, ResolvedComponent, canResolve, parseDocument, resolveComponent } from './componentResolver';

export const HIERARCHY_VIEW_ID = 'classSpy.hierarchy';
export const TREE_DECORATION_SCHEME = 'classspy-tree';

const FILTER_CONTEXT_KEY = 'classSpy.hierarchy.filtered';
const MAX_COMPONENT_DEPTH = 4;

type Filter =
    | { mode: 'all' }
    | { mode: 'withClasses' }
    | { mode: 'withIssues' }
    | { mode: 'class'; cls: string };

/** One parsed document shown in the tree: the active file, or a component followed into. */
interface Context {
    parsed: ParsedDocument;
    fileClasses: Set<string>;
    issues: Map<ElementNode, Issue[]>;
    /** Prefix that keeps tree ids unique across nested component trees. */
    prefix: string;
    depth: number;
    /** `uri#component` keys already being expanded above, to stop cycles. */
    chain: Set<string>;
    /** Elements shown directly under the component item (nested contexts only). */
    roots: ElementNode[];
    owner?: ComponentItem;
    /** Filters only apply to the active file, not to followed components. */
    filtered: boolean;
}

interface ElementItem { type: 'element'; id: string; el: ElementNode; ctx: Context }
interface ClassItem { type: 'class'; id: string; name: string; owner: ElementItem }
interface ComponentItem {
    type: 'component';
    id: string;
    owner: ElementItem;
    resolved?: Promise<ResolvedComponent | undefined>;
    ctx?: Context;
}
export type HierarchyNode = ElementItem | ClassItem | ComponentItem;

/** Class lookups backed by the workspace index and the Tailwind decoder setting. */
export function indexerClassSource(indexer: CssIndexer): ClassSource {
    const tailwind = vscode.workspace.getConfiguration('classSpy').get<boolean>('tailwind.enabled', true);
    return {
        definitions: cls => indexer.getDefinitions(cls),
        decodeTailwind: cls => (tailwind ? decodeTailwindClass(cls) : undefined),
    };
}

function checkOptions(): CheckOptions {
    const cfg = vscode.workspace.getConfiguration('classSpy');
    return {
        // Without the Tailwind decoder every utility would look unknown.
        unknown: cfg.get<boolean>('showUnknownClasses', true) && cfg.get<boolean>('tailwind.enabled', true),
        groupPeer: cfg.get<boolean>('hierarchy.checks.groupPeer', true),
        bem: cfg.get<boolean>('hierarchy.checks.bem', true),
        conflicts: cfg.get<boolean>('hierarchy.checks.conflicts', true),
    };
}

const KIND_COLOR: Record<ClassKind, string | undefined> = {
    custom: 'charts.orange',
    both: 'charts.orange',
    tailwind: 'charts.blue',
    marker: 'charts.purple',
    unknown: 'list.warningForeground',
};

/**
 * Activity-bar view that shows the element tree of the active JSX/TSX/HTML-like
 * editor with each element's classes. Hovering an element shows the CSS behind
 * its classes, clicking one jumps to it in the editor.
 */
export class ClassHierarchyProvider implements vscode.TreeDataProvider<HierarchyNode>, vscode.FileDecorationProvider, vscode.Disposable {
    private readonly changeEmitter = new vscode.EventEmitter<HierarchyNode | undefined | void>();
    readonly onDidChangeTreeData = this.changeEmitter.event;
    private readonly decorationEmitter = new vscode.EventEmitter<vscode.Uri | vscode.Uri[] | undefined>();
    readonly onDidChangeFileDecorations = this.decorationEmitter.event;

    private main: Context | undefined;
    private items = new Map<string, HierarchyNode>();
    private matchCache = new Map<ElementNode, boolean>();
    private filter: Filter = { mode: 'all' };
    /** A file opened from inside a followed component; while it is active the tree stays put. */
    private pinnedUri: string | undefined;
    private src: ClassSource;
    private refreshTimer: ReturnType<typeof setTimeout> | undefined;
    private view: vscode.TreeView<HierarchyNode> | undefined;
    private readonly disposables: vscode.Disposable[] = [];

    constructor(private readonly indexer: CssIndexer) {
        this.src = indexerClassSource(indexer);
        void vscode.commands.executeCommand('setContext', FILTER_CONTEXT_KEY, false);

        this.disposables.push(
            this.changeEmitter,
            this.decorationEmitter,
            vscode.window.onDidChangeActiveTextEditor(() => this.refresh()),
            vscode.workspace.onDidChangeTextDocument(e => {
                if (e.document === this.main?.parsed.document) this.scheduleRefresh();
            }),
            vscode.workspace.onDidCloseTextDocument(doc => {
                if (doc === this.main?.parsed.document) this.refresh();
            }),
            vscode.window.onDidChangeTextEditorSelection(e => this.revealForSelection(e.textEditor)),
            // New or removed definitions change which classes are unknown.
            indexer.onDidChange(() => this.scheduleRefresh()),
            vscode.workspace.onDidChangeConfiguration(e => {
                if (e.affectsConfiguration('classSpy')) this.refresh();
            }),
        );
        this.refresh();
    }

    attach(view: vscode.TreeView<HierarchyNode>): void {
        this.view = view;
        this.disposables.push(view.onDidChangeVisibility(e => {
            if (e.visible) this.refresh();
        }));
        this.updateHeader();
    }

    get document(): vscode.TextDocument | undefined {
        return this.main?.parsed.document;
    }

    /** Elements currently shown at the root of the tree (after filtering). */
    get rootElements(): ElementNode[] {
        return this.main ? this.visible(this.main.parsed.roots, this.main) : [];
    }

    get currentFilter(): Filter {
        return this.filter;
    }

    refresh(): void {
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
            this.refreshTimer = undefined;
        }
        this.src = indexerClassSource(this.indexer);

        const editor = vscode.window.activeTextEditor;
        const activeUri = editor?.document.uri.toString();
        // Opening a followed component's file shouldn't swap the tree away from the page you were exploring.
        const pinned = this.main && activeUri === this.pinnedUri && !this.main.parsed.document.isClosed;
        // While switching tabs VS Code briefly reports no active editor; that must not drop the pin.
        if (activeUri && activeUri !== this.pinnedUri) this.pinnedUri = undefined;
        const parsed = editor && !pinned ? parseDocument(editor.document) : undefined;
        if (pinned) {
            this.main = this.createContext(this.main!.parsed, '', 0, new Set(), this.main!.parsed.roots, undefined, true);
        } else if (parsed) {
            this.main = this.createContext(parsed, '', 0, new Set(), parsed.roots, undefined, true);
        } else if (this.main?.parsed.document.isClosed) {
            this.main = undefined;
        } else if (this.main) {
            // Keep the last tree while focus is in a non-markup editor (e.g. the CSS file you jumped to),
            // but re-check it: the index may have changed.
            this.main = this.createContext(this.main.parsed, '', 0, new Set(), this.main.parsed.roots, undefined, true);
        }

        // A class filter whose class is gone from the file would show an empty tree.
        if (this.filter.mode === 'class' && this.main && !this.main.fileClasses.has(this.filter.cls)) {
            this.setFilter({ mode: 'all' }, false);
        }

        this.items.clear();
        this.matchCache.clear();
        this.updateHeader();
        this.changeEmitter.fire();
        this.decorationEmitter.fire(undefined);
    }

    /** Called before revealing a location so a jump into a component's file keeps the current tree. */
    pinWhileViewing(uri: vscode.Uri): void {
        if (this.main && uri.toString() !== this.main.parsed.document.uri.toString()) {
            this.pinnedUri = uri.toString();
        }
    }

    setFilter(filter: Filter, fire = true): void {
        this.filter = filter;
        void vscode.commands.executeCommand('setContext', FILTER_CONTEXT_KEY, filter.mode !== 'all');
        this.matchCache.clear();
        if (fire) {
            this.items.clear();
            this.updateHeader();
            this.changeEmitter.fire();
        }
    }

    // ---- Tree data ---------------------------------------------------------

    private createContext(
        parsed: ParsedDocument, prefix: string, depth: number, chain: Set<string>,
        roots: ElementNode[], owner: ComponentItem | undefined, filtered: boolean
    ): Context {
        const fileClasses = collectClasses(parsed.roots);
        const ctx: Context = { parsed, fileClasses, issues: new Map(), prefix, depth, chain, roots, owner, filtered };
        if (depth === 0) {
            // Analyse the whole active file up front: the badge and the problems filter need every count.
            const checks = checkOptions();
            const walk = (nodes: ElementNode[]) => nodes.forEach(n => {
                ctx.issues.set(n, analyzeElement(n, this.src, fileClasses, checks));
                walk(n.children);
            });
            walk(parsed.roots);
        }
        return ctx;
    }

    private issuesOf(el: ElementNode, ctx: Context): Issue[] {
        let issues = ctx.issues.get(el);
        if (!issues) {
            issues = analyzeElement(el, this.src, ctx.fileClasses, checkOptions());
            ctx.issues.set(el, issues);
        }
        return issues;
    }

    private elementItem(el: ElementNode, ctx: Context): ElementItem {
        const id = ctx.prefix + el.key;
        let item = this.items.get(id) as ElementItem | undefined;
        if (!item) {
            item = { type: 'element', id, el, ctx };
            this.items.set(id, item);
        }
        return item;
    }

    private classItem(name: string, owner: ElementItem): ClassItem {
        const id = `${owner.id}#${name}`;
        let item = this.items.get(id) as ClassItem | undefined;
        if (!item) {
            item = { type: 'class', id, name, owner };
            this.items.set(id, item);
        }
        return item;
    }

    private componentItem(owner: ElementItem): ComponentItem {
        const id = `${owner.id}>src`;
        let item = this.items.get(id) as ComponentItem | undefined;
        if (!item) {
            item = { type: 'component', id, owner };
            this.items.set(id, item);
        }
        return item;
    }

    private resolve(item: ComponentItem): Promise<ResolvedComponent | undefined> {
        item.resolved ??= resolveComponent(item.owner.ctx.parsed, item.owner.el.tag).then(resolved => {
            if (resolved) {
                const parentCtx = item.owner.ctx;
                const key = `${resolved.source.document.uri.toString()}#${resolved.roots[0]?.start}`;
                const chain = new Set(parentCtx.chain).add(key);
                item.ctx = this.createContext(resolved.source, `${item.id}/`, parentCtx.depth + 1, chain, resolved.roots, item, false);
                // Following the same component again below itself would recurse forever.
                if (parentCtx.chain.has(key)) item.ctx.depth = MAX_COMPONENT_DEPTH;
            }
            return resolved;
        }, () => undefined);
        return item.resolved;
    }

    private showClassNodes(): boolean {
        return vscode.workspace.getConfiguration('classSpy').get<boolean>('hierarchy.showClassNodes', true);
    }

    async getChildren(node?: HierarchyNode): Promise<HierarchyNode[]> {
        if (!node) {
            return this.main ? this.visible(this.main.parsed.roots, this.main).map(el => this.elementItem(el, this.main!)) : [];
        }
        if (node.type === 'class') return [];
        if (node.type === 'component') {
            const resolved = await this.resolve(node);
            if (!resolved || !node.ctx) return [];
            const ctx = node.ctx;
            return resolved.roots.map(el => this.elementItem(el, ctx));
        }

        const { el, ctx } = node;
        const out: HierarchyNode[] = [];
        // Under a problems/class filter, ancestors kept only as a path don't need their details.
        if (!this.isPathOnly(el, ctx)) {
            if (this.showClassNodes()) out.push(...el.classes.map(c => this.classItem(c, node)));
            if (this.hasComponentSource(node)) out.push(this.componentItem(node));
        }
        out.push(...this.visible(el.children, ctx).map(c => this.elementItem(c, ctx)));
        return out;
    }

    private hasComponentSource(item: ElementItem): boolean {
        return item.ctx.depth < MAX_COMPONENT_DEPTH && canResolve(item.ctx.parsed, item.el.tag);
    }

    getParent(node: HierarchyNode): HierarchyNode | undefined {
        if (node.type === 'class' || node.type === 'component') return node.owner;
        const { el, ctx } = node;
        if (ctx.roots.includes(el)) return ctx.owner;
        let parent = el.parent;
        while (parent && !this.isShown(parent, ctx)) parent = parent.parent;
        return parent ? this.elementItem(parent, ctx) : ctx.owner;
    }

    private visible(nodes: ElementNode[], ctx: Context): ElementNode[] {
        if (!ctx.filtered) return nodes;
        switch (this.filter.mode) {
            case 'all':
                return nodes;
            case 'withClasses':
                // Lift the children of class-less wrappers so the class hierarchy stays connected.
                return nodes.flatMap(n => (n.classes.length > 0 ? [n] : this.visible(n.children, ctx)));
            default:
                return nodes.filter(n => this.matchesDeep(n, ctx));
        }
    }

    private isShown(node: ElementNode, ctx: Context): boolean {
        if (!ctx.filtered) return true;
        switch (this.filter.mode) {
            case 'all': return true;
            case 'withClasses': return node.classes.length > 0;
            default: return this.matchesDeep(node, ctx);
        }
    }

    private isPathOnly(el: ElementNode, ctx: Context): boolean {
        return ctx.filtered && (this.filter.mode === 'withIssues' || this.filter.mode === 'class') && !this.matches(el, ctx);
    }

    /** Whether the element itself matches the current problems / class filter. */
    private matches(node: ElementNode, ctx: Context): boolean {
        if (this.filter.mode === 'withIssues') return this.issuesOf(node, ctx).length > 0;
        if (this.filter.mode === 'class') return node.classes.includes(this.filter.cls);
        return true;
    }

    /** Shown when it matches or leads to a match, so matches keep their path. */
    private matchesDeep(node: ElementNode, ctx: Context): boolean {
        let hit = this.matchCache.get(node);
        if (hit === undefined) {
            hit = this.matches(node, ctx) || node.children.some(c => this.matchesDeep(c, ctx));
            this.matchCache.set(node, hit);
        }
        return hit;
    }

    async getTreeItem(node: HierarchyNode): Promise<vscode.TreeItem> {
        if (node.type === 'class') return this.classTreeItem(node);
        if (node.type === 'component') return this.componentTreeItem(node);
        return this.elementTreeItem(node);
    }

    private elementTreeItem(node: ElementItem): vscode.TreeItem {
        const { el, ctx } = node;
        const labelText = el.tag === '' ? '<>' : el.tag;
        const childElements = this.visible(el.children, ctx).length > 0;
        const hasChildren = childElements
            || (!this.isPathOnly(el, ctx) && (this.hasComponentSource(node) || (this.showClassNodes() && el.classes.length > 0)));
        const highlight = ctx.filtered && (this.filter.mode === 'withIssues' || this.filter.mode === 'class') && this.matches(el, ctx);

        const item = new vscode.TreeItem(
            highlight ? { label: labelText, highlights: [[0, labelText.length]] } : labelText,
            !hasChildren
                ? vscode.TreeItemCollapsibleState.None
                // Leaf elements stay collapsed so their class rows don't swamp the tree.
                : childElements && ctx.depth === 0 ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed
        );
        item.id = node.id;
        item.description = el.classes.join(' ');

        const issues = this.issuesOf(el, ctx);
        item.iconPath = this.elementIcon(el, issues);
        if (issues.length > 0) {
            item.resourceUri = vscode.Uri.from({ scheme: TREE_DECORATION_SCHEME, path: '/' + encodeURIComponent(node.id), query: `issues=${issues.length}` });
        }
        item.contextValue = el.classes.length > 0 ? 'element.classed' : 'element';
        item.command = this.revealCommand(ctx.parsed.document, el.classRange ?? { start: el.start + 1, end: el.start + 1 + el.tag.length });
        return item;
    }

    private elementIcon(el: ElementNode, issues: Issue[]): vscode.ThemeIcon {
        if (issues.length > 0) return new vscode.ThemeIcon('warning', new vscode.ThemeColor('list.warningForeground'));
        if (el.tag === '') return new vscode.ThemeIcon('bracket');
        if (/^[A-Z]/.test(el.tag) || el.tag.includes('.')) return new vscode.ThemeIcon('symbol-module', new vscode.ThemeColor('charts.purple'));
        if (el.classes.length === 0) return new vscode.ThemeIcon('code');

        const kinds = new Set(el.classes.map(c => classKind(c, this.src)).filter(k => k !== 'marker'));
        const custom = kinds.has('custom') || kinds.has('both');
        const tailwind = kinds.has('tailwind');
        const color = custom && tailwind ? 'charts.green' : custom ? 'charts.orange' : tailwind ? 'charts.blue' : undefined;
        return new vscode.ThemeIcon('symbol-class', color ? new vscode.ThemeColor(color) : undefined);
    }

    private classTreeItem(node: ClassItem): vscode.TreeItem {
        const { name, owner } = node;
        const kind = classKind(name, this.src);
        const item = new vscode.TreeItem(name, vscode.TreeItemCollapsibleState.None);
        item.id = node.id;
        item.contextValue = `class.${kind}`;
        const color = KIND_COLOR[kind];
        const icon = kind === 'unknown' ? 'warning' : kind === 'tailwind' ? 'symbol-color' : kind === 'marker' ? 'link' : 'symbol-class';
        item.iconPath = new vscode.ThemeIcon(icon, color ? new vscode.ThemeColor(color) : undefined);
        item.description = this.classDescription(name, kind, owner.ctx.parsed.document);

        const doc = owner.ctx.parsed.document;
        const offset = classOffset(doc.getText(), owner.el, name);
        item.command = this.revealCommand(doc, offset !== undefined ? { start: offset, end: offset + name.length } : owner.el.classRange ?? { start: owner.el.start, end: owner.el.start });
        return item;
    }

    private classDescription(name: string, kind: ClassKind, doc: vscode.TextDocument): string {
        if (kind === 'unknown') return 'no CSS found';
        if (kind === 'marker') return `${name.split('/')[0]} marker`;
        if (kind === 'custom' || kind === 'both') {
            const defs = sortDefinitionsByRelevance(this.indexer.getDefinitions(name), doc);
            const first = defs[0];
            const where = first.uri === doc.uri.toString()
                ? `this file:${first.line + 1}`
                : `${path.posix.basename(vscode.Uri.parse(first.uri).path)}:${first.line + 1}`;
            return defs.length > 1 ? `${where} +${defs.length - 1}` : where;
        }
        // Tailwind: variants plus the first declaration, e.g. "md · display: flex".
        const { variants, utility } = splitVariants(name);
        const css = this.src.decodeTailwind(utility) ?? '';
        // Skip Tailwind's internal `--tw-*` variables: the first real property says more.
        const firstDecl = css.split('\n').map(l => l.trim()).find(l => /^[a-z][a-z-]*\s*:/.test(l))?.replace(/;$/, '') ?? 'Tailwind';
        return [...variants, firstDecl].join(' · ');
    }

    private async componentTreeItem(node: ComponentItem): Promise<vscode.TreeItem> {
        const tag = node.owner.el.tag;
        const resolved = await this.resolve(node);
        const item = new vscode.TreeItem(
            `inside ${tag}`,
            resolved && node.ctx && node.ctx.depth < MAX_COMPONENT_DEPTH ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
        );
        item.id = node.id;
        item.iconPath = new vscode.ThemeIcon('go-to-file');
        item.contextValue = 'componentSource';
        if (resolved) {
            const doc = resolved.source.document;
            item.description = vscode.workspace.asRelativePath(doc.uri);
            item.tooltip = `Elements rendered by ${tag}, from ${item.description}. Click to open the component.`;
            const first = resolved.roots[0];
            item.command = this.revealCommand(doc, { start: first.start, end: first.start });
        } else {
            item.description = 'source not found';
        }
        return item;
    }

    private revealCommand(doc: vscode.TextDocument, range: { start: number; end: number }): vscode.Command {
        return {
            command: 'classSpy.hierarchy.reveal',
            title: 'Reveal in Editor',
            arguments: [doc.uri, range.start, range.end],
        };
    }

    /** Tooltips are built on hover, so a big tree does not decode every class up front. */
    resolveTreeItem(item: vscode.TreeItem, node: HierarchyNode): vscode.TreeItem {
        if (node.type === 'component') return item;
        const md = createHoverMarkdown();

        if (node.type === 'class') {
            const doc = node.owner.ctx.parsed.document;
            const ownerTag = node.owner.el.tag ? `<${node.owner.el.tag}>` : '<>';
            md.appendMarkdown(`**${inlineCode(node.name)}** · on ${inlineCode(ownerTag)}  \n\n`);
            if (!appendClassDetails(md, this.indexer, [node.name], doc)) {
                md.appendMarkdown(`*${classKind(node.name, this.src) === 'marker' ? 'Marks this element for `group-*` / `peer-*` variants; it has no CSS of its own.' : 'No CSS found.'}*`);
            }
            item.tooltip = md;
            return item;
        }

        const { el, ctx } = node;
        const doc = ctx.parsed.document;
        const line = doc.positionAt(el.start).line + 1;
        const where = ctx.depth > 0 ? ` · ${vscode.workspace.asRelativePath(doc.uri)}` : '';
        md.appendMarkdown(`**${inlineCode(el.tag === '' ? '<>' : `<${el.tag}>`)}** · line ${line}${where}  \n\n`);

        const issues = this.issuesOf(el, ctx);
        if (issues.length > 0) {
            md.appendMarkdown(`#### ⚠ ${issues.length === 1 ? 'Problem' : `${issues.length} problems`}  \n\n`);
            for (const issue of issues) md.appendMarkdown(`- ${issue.message}\n`);
            md.appendMarkdown(`\n---\n\n`);
        }

        if (el.classes.length === 0) {
            md.appendMarkdown(`*No classes on this element.*`);
        } else {
            md.appendMarkdown(`${el.classes.map(inlineCode).join('  ')}  \n\n`);

            // The combined result is the summary people want first; per-class details follow.
            if (vscode.workspace.getConfiguration('classSpy').get<boolean>('hierarchy.showFinalStyles', true)) {
                const final = finalStyles(el.classes, this.src);
                if (final.length > 0) {
                    md.appendMarkdown(`#### 🧮 Final styles  \n\n`);
                    md.appendCodeblock(formatFinalStyles(final), 'css');
                    md.appendMarkdown(`*Plain declarations only (no variants or pseudo-classes). Assumes utilities load after your own CSS, and settles conflicting utilities by class order, which Tailwind itself does not.*  \n\n---\n\n`);
                }
            }
            appendClassDetails(md, this.indexer, el.classes, doc);
        }
        item.tooltip = md;
        return item;
    }

    // ---- Decorations ------------------------------------------------------

    provideFileDecoration(uri: vscode.Uri): vscode.FileDecoration | undefined {
        if (uri.scheme !== TREE_DECORATION_SCHEME) return undefined;
        const count = Number(/issues=(\d+)/.exec(uri.query)?.[1] ?? 0);
        if (!count) return undefined;
        return new vscode.FileDecoration(
            count > 9 ? '9+' : String(count),
            `${count} problem${count === 1 ? '' : 's'}`,
            new vscode.ThemeColor('list.warningForeground')
        );
    }

    // ---- Header, cursor sync ----------------------------------------------

    private scheduleRefresh(): void {
        if (this.refreshTimer) clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => this.refresh(), 300);
    }

    private updateHeader(): void {
        if (!this.view) return;
        const ctx = this.main;
        if (!ctx) {
            this.view.description = undefined;
            this.view.badge = undefined;
            this.view.message = undefined;
            return;
        }

        const elements = ctx.issues.size;
        let problems = 0;
        for (const issues of ctx.issues.values()) problems += issues.length;
        const name = path.posix.basename(ctx.parsed.document.uri.path);
        this.view.description = `${name} · ${elements} element${elements === 1 ? '' : 's'} · ${ctx.fileClasses.size} class${ctx.fileClasses.size === 1 ? '' : 'es'}`;
        this.view.badge = problems > 0
            ? { value: problems, tooltip: `${problems} class problem${problems === 1 ? '' : 's'} in ${name}` }
            : undefined;

        switch (this.filter.mode) {
            case 'withClasses':
                this.view.message = 'Showing elements with classes.';
                break;
            case 'withIssues':
                this.view.message = problems > 0 ? `Showing ${problems} problem${problems === 1 ? '' : 's'} and the elements around them.` : 'No problems in this file.';
                break;
            case 'class': {
                const cls = this.filter.cls;
                let count = 0;
                for (const el of ctx.issues.keys()) if (el.classes.includes(cls)) count++;
                this.view.message = `Elements using .${cls} (${count}).`;
                break;
            }
            default:
                this.view.message = undefined;
        }
    }

    /** Keep the tree selection in sync with the cursor while the view is open. */
    private revealForSelection(editor: vscode.TextEditor): void {
        const view = this.view;
        const ctx = this.main;
        if (!view || !view.visible || !ctx || editor.document !== ctx.parsed.document) return;
        if (!vscode.workspace.getConfiguration('classSpy').get<boolean>('hierarchy.followCursor', true)) return;

        let el = findElementAt(ctx.parsed.roots, editor.document.offsetAt(editor.selection.active));
        while (el && !this.isShown(el, ctx)) el = el.parent;
        if (!el) return;
        const selected = view.selection[0];
        if (selected && selected.type !== 'component' && (selected.type === 'element' ? selected.el : selected.owner.el) === el) return;
        view.reveal(this.elementItem(el, ctx), { select: true, focus: false, expand: true }).then(undefined, () => { /* tree was refreshed meanwhile */ });
    }

    dispose(): void {
        if (this.refreshTimer) clearTimeout(this.refreshTimer);
        this.disposables.forEach(d => d.dispose());
    }

    // ---- Actions ------------------------------------------------------------

    classSource(): ClassSource {
        return this.src;
    }

    /** Classes used in the active file with how many elements use each. */
    classUsage(): { cls: string; count: number }[] {
        const ctx = this.main;
        if (!ctx) return [];
        const counts = new Map<string, number>();
        for (const el of ctx.issues.keys()) for (const c of el.classes) counts.set(c, (counts.get(c) ?? 0) + 1);
        return [...counts].map(([cls, count]) => ({ cls, count })).sort((a, b) => b.count - a.count || a.cls.localeCompare(b.cls));
    }
}

/** Position of a class token in its source document, for definition / reference lookups. */
function classPosition(node: ClassItem): { doc: vscode.TextDocument; pos: vscode.Position } {
    const doc = node.owner.ctx.parsed.document;
    const offset = classOffset(doc.getText(), node.owner.el, node.name) ?? node.owner.el.classRange?.start ?? node.owner.el.start;
    return { doc, pos: doc.positionAt(offset) };
}

function toLocation(l: vscode.Location | vscode.LocationLink): vscode.Location {
    return 'targetUri' in l ? new vscode.Location(l.targetUri, l.targetSelectionRange ?? l.targetRange) : l;
}

async function showInEditor(doc: vscode.TextDocument, selection?: vscode.Range): Promise<vscode.TextEditor> {
    const existing = vscode.window.visibleTextEditors.find(e => e.document === doc);
    return vscode.window.showTextDocument(doc, { viewColumn: existing?.viewColumn, preview: false, selection });
}

export function registerClassHierarchyView(context: vscode.ExtensionContext, indexer: CssIndexer): ClassHierarchyProvider {
    const provider = new ClassHierarchyProvider(indexer);
    const view = vscode.window.createTreeView(HIERARCHY_VIEW_ID, {
        treeDataProvider: provider,
        showCollapseAll: true,
    });
    provider.attach(view);

    const selectedClass = (node?: HierarchyNode): ClassItem | undefined => {
        const n = node ?? view.selection[0];
        return n?.type === 'class' ? n : undefined;
    };
    const selectedElement = (node?: HierarchyNode): ElementItem | undefined => {
        const n = node ?? view.selection[0];
        return n?.type === 'element' ? n : n?.type === 'class' ? n.owner : undefined;
    };

    const pickClassFilter = async (preset?: string) => {
        let cls = preset;
        if (!cls) {
            const usage = provider.classUsage();
            if (usage.length === 0) {
                vscode.window.showInformationMessage('Class Spy: no classes in the active file.');
                return;
            }
            const src = provider.classSource();
            const pick = await vscode.window.showQuickPick(
                usage.map(u => ({
                    label: u.cls,
                    description: `${u.count} element${u.count === 1 ? '' : 's'}`,
                    detail: classKind(u.cls, src) === 'unknown' ? '$(warning) no CSS found' : undefined,
                })),
                { placeHolder: 'Show elements that use this class', matchOnDescription: false }
            );
            cls = pick?.label;
        }
        if (cls) provider.setFilter({ mode: 'class', cls });
    };

    context.subscriptions.push(
        provider,
        view,
        vscode.window.registerFileDecorationProvider(provider),
        vscode.commands.registerCommand('classSpy.hierarchy.refresh', () => provider.refresh()),
        vscode.commands.registerCommand('classSpy.hierarchy.filter', async () => {
            const current = provider.currentFilter.mode;
            const mark = (mode: string) => (mode === current ? '$(check) ' : '');
            const pick = await vscode.window.showQuickPick([
                { label: `${mark('all')}All elements`, mode: 'all' as const },
                { label: `${mark('withClasses')}Elements with classes`, description: 'hide wrappers without classes', mode: 'withClasses' as const },
                { label: `${mark('withIssues')}Elements with problems`, description: 'unknown classes, conflicts, group/peer, BEM', mode: 'withIssues' as const },
                { label: `${mark('class')}Elements using a class…`, mode: 'class' as const },
            ], { placeHolder: 'Filter the Class Hierarchy' });
            if (!pick) return;
            if (pick.mode === 'class') await pickClassFilter();
            else provider.setFilter({ mode: pick.mode });
        }),
        vscode.commands.registerCommand('classSpy.hierarchy.filterByClass', (node?: HierarchyNode) => pickClassFilter(selectedClass(node)?.name)),
        vscode.commands.registerCommand('classSpy.hierarchy.clearFilter', () => provider.setFilter({ mode: 'all' })),
        vscode.commands.registerCommand('classSpy.hierarchy.showClassNodes', () =>
            vscode.workspace.getConfiguration('classSpy').update('hierarchy.showClassNodes', true, vscode.ConfigurationTarget.Global)),
        vscode.commands.registerCommand('classSpy.hierarchy.hideClassNodes', () =>
            vscode.workspace.getConfiguration('classSpy').update('hierarchy.showClassNodes', false, vscode.ConfigurationTarget.Global)),

        vscode.commands.registerCommand('classSpy.hierarchy.reveal', async (uri: vscode.Uri, start: number, end: number) => {
            provider.pinWhileViewing(uri);
            const doc = await vscode.workspace.openTextDocument(uri);
            const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
            const editor = await showInEditor(doc, range);
            editor.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
        }),

        vscode.commands.registerCommand('classSpy.hierarchy.copySelector', async (node?: HierarchyNode) => {
            const item = selectedElement(node);
            if (!item) return;
            const selector = selectorPath(item.el, provider.classSource());
            await vscode.env.clipboard.writeText(selector);
            vscode.window.setStatusBarMessage(`Class Spy: copied ${selector}`, 3000);
        }),
        vscode.commands.registerCommand('classSpy.hierarchy.copyClasses', async (node?: HierarchyNode) => {
            const item = selectedElement(node);
            if (!item) return;
            await vscode.env.clipboard.writeText(item.el.classes.join(' '));
            vscode.window.setStatusBarMessage(`Class Spy: copied ${item.el.classes.length} classes`, 3000);
        }),
        vscode.commands.registerCommand('classSpy.hierarchy.copyClass', async (node?: HierarchyNode) => {
            const item = selectedClass(node);
            if (!item) return;
            await vscode.env.clipboard.writeText(item.name);
            vscode.window.setStatusBarMessage(`Class Spy: copied ${item.name}`, 3000);
        }),

        vscode.commands.registerCommand('classSpy.hierarchy.createRule', async (node?: HierarchyNode) => {
            const n = node ?? view.selection[0];
            if (!n || n.type === 'component') return;
            const docUri = (n.type === 'class' ? n.owner : n).ctx.parsed.document.uri.toString();
            if (n.type === 'class') {
                await createClassDefinition(indexer, n.name, docUri);
                return;
            }
            const options = selectorOptions(n.el, provider.classSource());
            if (options.length === 0) {
                vscode.window.showInformationMessage('Class Spy: this element has no classes or tag to build a selector from.');
                return;
            }
            const selector = options.length === 1
                ? options[0]
                : (await vscode.window.showQuickPick(options, { placeHolder: 'Selector for the new CSS rule' }));
            if (selector) await createClassDefinition(indexer, '', docUri, undefined, selector);
        }),

        vscode.commands.registerCommand('classSpy.hierarchy.goToDefinition', async (node?: HierarchyNode) => {
            const item = selectedClass(node);
            if (!item) return;
            const { doc, pos } = classPosition(item);
            const found = await vscode.commands.executeCommand<(vscode.Location | vscode.LocationLink)[]>('vscode.executeDefinitionProvider', doc.uri, pos);
            let locations = (found ?? []).map(toLocation);
            if (locations.length === 0) {
                locations = sortDefinitionsByRelevance(indexer.getDefinitions(item.name), doc).map(d =>
                    new vscode.Location(vscode.Uri.parse(d.uri), new vscode.Range(d.startLine, d.startChar, d.endLine, d.endChar)));
            }
            if (locations.length === 0) {
                vscode.window.showInformationMessage(`Class Spy: no CSS definition found for .${item.name}.`);
                return;
            }
            if (locations.length === 1) {
                const target = await vscode.workspace.openTextDocument(locations[0].uri);
                await showInEditor(target, locations[0].range);
                return;
            }
            await showInEditor(doc, new vscode.Range(pos, pos));
            await vscode.commands.executeCommand('editor.action.goToLocations', doc.uri, pos, locations, 'peek', 'No definition found');
        }),
        vscode.commands.registerCommand('classSpy.hierarchy.findReferences', async (node?: HierarchyNode) => {
            const item = selectedClass(node);
            if (!item) return;
            const { doc, pos } = classPosition(item);
            const found = await vscode.commands.executeCommand<vscode.Location[]>('vscode.executeReferenceProvider', doc.uri, pos);
            if (!found || found.length === 0) {
                vscode.window.showInformationMessage(`Class Spy: no references found for .${item.name}.`);
                return;
            }
            await showInEditor(doc, new vscode.Range(pos, pos));
            await vscode.commands.executeCommand('editor.action.showReferences', doc.uri, pos, found);
        }),
    );
    return provider;
}
