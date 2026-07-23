import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { extractClassAtPosition } from './classExtractor';
import { sortDefinitionsByRelevance } from './definitionSort';

export class CssDefinitionProvider implements vscode.DefinitionProvider {
    constructor(private indexer: CssIndexer) {}

    provideDefinition(
        document: vscode.TextDocument,
        position: vscode.Position,
        _token: vscode.CancellationToken
    ): vscode.ProviderResult<vscode.Definition> {
        const className = extractClassAtPosition(document, position);
        if (!className) {
            return undefined;
        }

        const defs = this.indexer.getDefinitions(className);
        if (defs.length === 0) {
            return undefined;
        }

        const sorted = sortDefinitionsByRelevance(defs, document);
        return sorted.map(def => new vscode.Location(
            vscode.Uri.parse(def.uri),
            new vscode.Range(
                new vscode.Position(def.startLine, def.startChar),
                new vscode.Position(def.endLine, def.endChar)
            )
        ));
    }
}
