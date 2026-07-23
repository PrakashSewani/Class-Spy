import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { decodeTailwindClass } from './tailwindDecoder';
import { extractClassList } from './classExtractor';
import { findImportedStylesheets } from './importResolver';

/**
 * Quick-fix provider that offers to define an unknown non-Tailwind class
 * in a stylesheet already imported by the current file.
 */
export class CreateClassCodeActionProvider implements vscode.CodeActionProvider {
    constructor(private indexer: CssIndexer) {}

    provideCodeActions(
        document: vscode.TextDocument,
        range: vscode.Range,
        _context: vscode.CodeActionContext,
        _token: vscode.CancellationToken
    ): vscode.ProviderResult<(vscode.CodeAction | vscode.Command)[]> {
        const imports = findImportedStylesheets(document);
        if (imports.length === 0) {
            return undefined;
        }

        const classList = extractClassList(document, range.start);
        if (!classList || classList.length === 0) {
            return undefined;
        }

        const actions: vscode.CodeAction[] = [];
        const seen = new Set<string>();

        for (const cls of classList) {
            if (seen.has(cls)) continue;
            seen.add(cls);

            const hasDef = this.indexer.getDefinitions(cls).length > 0;
            const isTailwind = decodeTailwindClass(cls) !== undefined;
            if (hasDef || isTailwind) continue;

            const action = new vscode.CodeAction(
                `Define .${cls} in imported stylesheet`,
                vscode.CodeActionKind.QuickFix
            );
            action.command = {
                command: 'classSpy.createClassDefinition',
                title: `Define .${cls}`,
                arguments: [cls, document.uri.toString()]
            };
            actions.push(action);
        }

        return actions.length > 0 ? actions : undefined;
    }
}
