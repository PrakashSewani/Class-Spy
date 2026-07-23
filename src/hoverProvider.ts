import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { decodeTailwindClass } from './tailwindDecoder';
import { extractClassList } from './classExtractor';
import { findImportedStylesheets } from './importResolver';

export class CssHoverProvider implements vscode.HoverProvider {
    constructor(private indexer: CssIndexer) {}

    provideHover(document: vscode.TextDocument, position: vscode.Position, _token: vscode.CancellationToken): vscode.ProviderResult<vscode.Hover> {
        const classList = this.extractClassList(document, position);
        if (!classList || classList.length === 0) {
            return undefined;
        }

        const contents = new vscode.MarkdownString();
        contents.isTrusted = true;
        contents.supportHtml = false;

        const currentUri = document.uri.toString();
        let hasContent = false;

        const classTags = classList.map(c => `\`${c}\``).join('  ');
        contents.appendMarkdown(`**Class Spy**  \n`);
        contents.appendMarkdown(`${classTags}  \n\n`);

        // 1. Custom CSS classes — each gets its own section
        for (const cls of classList) {
            const defs = this.indexer.getDefinitions(cls);

            if (!defs || defs.length === 0) {
                continue;
            }

            if (hasContent) {
                contents.appendMarkdown(`---  \n\n`);
            }

            contents.appendMarkdown(`#### 📐 \`${cls}\`  \n\n`);

            const seen = new Set<string>();
            const uniqueDefs = defs.filter(d => {
                const key = `${d.uri}::${d.startLine}:${d.startChar}-${d.endLine}:${d.endChar}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });

            const sorted = uniqueDefs.sort((a, b) => {
                const aSame = a.uri === currentUri ? -1 : 0;
                const bSame = b.uri === currentUri ? -1 : 0;
                if (aSame !== bSame) return aSame - bSame;
                return a.uri.localeCompare(b.uri);
            });

            for (let i = 0; i < sorted.length; i++) {
                const def = sorted[i];
                const fileName = vscode.workspace.asRelativePath(vscode.Uri.parse(def.uri));
                const isCurrent = def.uri === currentUri;
                const locationBadge = isCurrent ? 'current file' : fileName;

                const openArgs = encodeURIComponent(JSON.stringify([def.uri, def.line]));
                const openLink = `[Open](command:classSpy.openFile?${openArgs})`;
                const editArgs = encodeURIComponent(JSON.stringify([
                    def.uri,
                    def.startLine, def.startChar,
                    def.endLine, def.endChar
                ]));
                const editLink = `[Edit](command:classSpy.editStyle?${editArgs})`;

                if (i > 0) {
                    contents.appendMarkdown(`\n\n---\n\n`);
                }

                contents.appendMarkdown(`*${locationBadge}* &nbsp; ${openLink} &bull; ${editLink}  \n`);
                contents.appendCodeblock(def.text, 'css');
            }

            hasContent = true;
        }

        // 2. All Tailwind classes — combined into one block
        const tailwindStyles: string[] = [];
        for (const cls of classList) {
            const tw = decodeTailwindClass(cls);
            if (tw) {
                tailwindStyles.push(tw);
            }
        }

        if (tailwindStyles.length > 0) {
            if (hasContent) {
                contents.appendMarkdown(`---  \n\n`);
            }
            contents.appendMarkdown(`#### ⚡ Tailwind  \n\n`);
            contents.appendCodeblock(tailwindStyles.join('\n'), 'css');
            hasContent = true;
        }

        // 3. Show unknown/unused classes
        const unknownClasses: string[] = [];
        for (const cls of classList) {
            const hasDef = this.indexer.getDefinitions(cls).length > 0;
            const isTailwind = decodeTailwindClass(cls) !== undefined;
            if (!hasDef && !isTailwind) {
                unknownClasses.push(cls);
            }
        }

        if (unknownClasses.length > 0) {
            if (hasContent) {
                contents.appendMarkdown(`---  \n\n`);
            }
            contents.appendMarkdown(`#### ❓ No CSS found  \n\n`);
            const tags = unknownClasses.map(c => `\`${c}\``).join('  ');
            contents.appendMarkdown(`${tags}  \n`);

            const imports = findImportedStylesheets(document);
            if (imports.length > 0) {
                contents.appendMarkdown(`\n`);
                for (const cls of unknownClasses) {
                    const args = encodeURIComponent(JSON.stringify([cls, document.uri.toString()]));
                    contents.appendMarkdown(`[Define \`.${cls}\`](command:classSpy.createClassDefinition?${args}) &nbsp; `);
                }
                contents.appendMarkdown(`  \n`);
            }

            contents.appendMarkdown(`\n*These classes have no CSS definitions in the workspace and are not Tailwind utilities.*  \n`);
        }

        if (!hasContent && unknownClasses.length === 0) {
            return undefined;
        }

        return new vscode.Hover(contents);
    }

    private extractClassList(document: vscode.TextDocument, position: vscode.Position): string[] | undefined {
        return extractClassList(document, position);
    }
}
