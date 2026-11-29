import * as vscode from 'vscode';
import { CssDefinition, CssIndexer } from './cssIndexer';
import { decodeTailwindClass } from './tailwindDecoder';
import { extractClassList, extractClassAtPosition } from './classExtractor';
import { findImportedStylesheets } from './importResolver';
import { sortDefinitionsByRelevance } from './definitionSort';
import { commandLink, createHoverMarkdown, escapeMarkdown, inlineCode } from './markdown';
import { isTailwindMarker } from './classAnalysis';
import { getCssModuleReferenceAt, resolveCssModuleDefinitions } from './cssModules';

const MAX_DEFS_PER_CLASS = 5;

function config() {
    const cfg = vscode.workspace.getConfiguration('classSpy');
    return {
        tailwind: cfg.get<boolean>('tailwind.enabled', true),
        showUnknown: cfg.get<boolean>('showUnknownClasses', true),
    };
}

export class CssHoverProvider implements vscode.HoverProvider {
    constructor(private indexer: CssIndexer) {}

    provideHover(document: vscode.TextDocument, position: vscode.Position, _token: vscode.CancellationToken): vscode.ProviderResult<vscode.Hover> {
        const moduleHover = this.cssModuleHover(document, position);
        if (moduleHover) {
            return moduleHover;
        }

        const classList = extractClassList(document, position);
        if (!classList || classList.length === 0) {
            return undefined;
        }

        const { tailwind, showUnknown } = config();
        const hovered = safeClassAtPosition(document, position);
        const unique = [...new Set(classList)];
        // The class under the cursor goes first so its details are visible without scrolling.
        const ordered = hovered && unique.includes(hovered)
            ? [hovered, ...unique.filter(c => c !== hovered)]
            : unique;

        const contents = createHoverMarkdown();
        const classTags = classList
            .map(c => (c === hovered ? `**${inlineCode(c)}**` : inlineCode(c)))
            .join('  ');
        contents.appendMarkdown(`**Class Spy**  \n`);
        contents.appendMarkdown(`${classTags}  \n\n`);

        if (!appendClassDetails(contents, this.indexer, ordered, document, { tailwind, showUnknown })) {
            return undefined;
        }

        return new vscode.Hover(contents);
    }

    private cssModuleHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
        let ref;
        try {
            ref = getCssModuleReferenceAt(document, position);
        } catch {
            return undefined;
        }
        if (!ref) return undefined;

        const contents = createHoverMarkdown();
        contents.appendMarkdown(`**Class Spy** · CSS module ${inlineCode(ref.module.name)}  \n\n`);

        const resolved = resolveCssModuleDefinitions(this.indexer, ref);
        if (!resolved) {
            const file = escapeMarkdown(vscode.workspace.asRelativePath(ref.module.uri));
            contents.appendMarkdown(`#### ❓ ${inlineCode('.' + ref.property)} not found in *${file}*  \n\n`);
            contents.appendMarkdown(
                `${commandLink(`Define ${inlineCode('.' + ref.property)}`, 'classSpy.createClassDefinition', [ref.property, document.uri.toString(), ref.module.uri.toString()])}  \n`
            );
            return new vscode.Hover(contents, ref.range);
        }

        appendDefinitions(contents, resolved.className, resolved.defs, document);
        return new vscode.Hover(contents, ref.range);
    }
}

/**
 * Render the custom CSS, decoded Tailwind and "no CSS found" sections for a
 * list of classes. Shared by the editor hover and the Class Hierarchy view.
 * Returns false when nothing was rendered.
 */
export function appendClassDetails(
    contents: vscode.MarkdownString,
    indexer: CssIndexer,
    ordered: string[],
    document: vscode.TextDocument,
    { tailwind, showUnknown } = config()
): boolean {
    let hasContent = false;
    const separator = () => {
        if (hasContent) contents.appendMarkdown(`---  \n\n`);
    };

    // 1. Custom CSS classes — each gets its own section
    for (const cls of ordered) {
        const defs = indexer.getDefinitions(cls);
        if (defs.length === 0) {
            continue;
        }
        separator();
        appendDefinitions(contents, cls, defs, document);
        hasContent = true;
    }

    // 2. All Tailwind classes — combined into one block
    const tailwindStyles: string[] = [];
    const unknownClasses: string[] = [];
    for (const cls of ordered) {
        const tw = tailwind ? decodeTailwindClass(cls) : undefined;
        if (tw) {
            tailwindStyles.push(tailwindStyles.length > 0 || ordered.length > 1 ? `/* ${cls.replace(/\*\//g, '*\\/')} */\n${tw}` : tw);
        } else if (indexer.getDefinitions(cls).length === 0 && !isTailwindMarker(cls)) {
            unknownClasses.push(cls);
        }
    }

    if (tailwindStyles.length > 0) {
        separator();
        contents.appendMarkdown(`#### ⚡ Tailwind  \n\n`);
        contents.appendCodeblock(tailwindStyles.join('\n\n'), 'css');
        hasContent = true;
    }

    // 3. Unknown classes (no CSS and not Tailwind)
    if (showUnknown && tailwind && unknownClasses.length > 0) {
        separator();
        contents.appendMarkdown(`#### ❓ No CSS found  \n\n`);
        contents.appendMarkdown(`${unknownClasses.map(inlineCode).join('  ')}  \n`);

        const imports = findImportedStylesheets(document);
        if (imports.length > 0) {
            contents.appendMarkdown(`\n`);
            for (const cls of unknownClasses) {
                contents.appendMarkdown(
                    `${commandLink(`Define ${inlineCode('.' + cls)}`, 'classSpy.createClassDefinition', [cls, document.uri.toString()])} &nbsp; `
                );
            }
            contents.appendMarkdown(`  \n`);
        }

        contents.appendMarkdown(`\n*These classes have no CSS definitions in the workspace and are not Tailwind utilities.*  \n`);
        hasContent = true;
    }

    return hasContent;
}

function safeClassAtPosition(document: vscode.TextDocument, position: vscode.Position): string | undefined {
    try {
        return extractClassAtPosition(document, position);
    } catch {
        return undefined;
    }
}

/** Render one class's definitions (sorted by relevance, capped) into the hover. */
export function appendDefinitions(
    contents: vscode.MarkdownString,
    cls: string,
    defs: CssDefinition[],
    document: vscode.TextDocument
): void {
    const currentUri = document.uri.toString();
    contents.appendMarkdown(`#### 📐 ${inlineCode(cls)}  \n\n`);

    const seen = new Set<string>();
    const uniqueDefs = defs.filter(d => {
        const key = `${d.uri}::${d.startLine}:${d.startChar}-${d.endLine}:${d.endChar}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });

    const sorted = sortDefinitionsByRelevance(uniqueDefs, document);
    const shown = sorted.slice(0, MAX_DEFS_PER_CLASS);

    shown.forEach((def, i) => {
        const fileName = vscode.workspace.asRelativePath(vscode.Uri.parse(def.uri));
        const locationBadge = def.uri === currentUri ? 'current file' : `${escapeMarkdown(fileName)}:${def.line + 1}`;
        const openLink = commandLink('Open', 'classSpy.openFile', [def.uri, def.line]);
        const editLink = commandLink('Edit', 'classSpy.editStyle', [
            def.uri, def.startLine, def.startChar, def.endLine, def.endChar
        ]);

        if (i > 0) {
            contents.appendMarkdown(`\n\n---\n\n`);
        }
        contents.appendMarkdown(`*${locationBadge}* &nbsp; ${openLink} &bull; ${editLink}  \n`);
        contents.appendCodeblock(def.text, 'css');
    });

    const hidden = sorted.length - shown.length;
    if (hidden > 0) {
        contents.appendMarkdown(`\n*…and ${hidden} more definition${hidden > 1 ? 's' : ''} — press F12 to see all.*  \n`);
    }
}
