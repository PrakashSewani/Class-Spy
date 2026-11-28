import * as vscode from 'vscode';
import { CssDefinition, CssIndexer } from './cssIndexer';
import { extractClassAtPosition } from './classExtractor';
import { sortDefinitionsByRelevance } from './definitionSort';
import { getCssModuleReferenceAt, resolveCssModuleDefinitions } from './cssModules';

function toLocation(def: CssDefinition): vscode.Location {
    return new vscode.Location(
        vscode.Uri.parse(def.uri),
        new vscode.Range(
            new vscode.Position(def.startLine, def.startChar),
            new vscode.Position(def.endLine, def.endChar)
        )
    );
}

export class CssDefinitionProvider implements vscode.DefinitionProvider {
    constructor(private indexer: CssIndexer) {}

    provideDefinition(
        document: vscode.TextDocument,
        position: vscode.Position,
        _token: vscode.CancellationToken
    ): vscode.ProviderResult<vscode.Definition> {
        const moduleRef = getCssModuleReferenceAt(document, position);
        if (moduleRef) {
            const resolved = resolveCssModuleDefinitions(this.indexer, moduleRef);
            return resolved ? resolved.defs.map(toLocation) : undefined;
        }

        const className = extractClassAtPosition(document, position);
        if (!className) {
            return undefined;
        }

        const defs = this.indexer.getDefinitions(className);
        if (defs.length === 0) {
            return undefined;
        }

        return sortDefinitionsByRelevance(defs, document).map(toLocation);
    }
}

/**
 * Shift+F12 / "Find All References" on a class — in markup or on a selector
 * in a stylesheet — lists every definition and every usage in the workspace.
 */
export class CssReferenceProvider implements vscode.ReferenceProvider {
    constructor(private indexer: CssIndexer) {}

    async provideReferences(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.ReferenceContext,
        token: vscode.CancellationToken
    ): Promise<vscode.Location[] | undefined> {
        const className = this.classAt(document, position);
        if (!className) {
            return undefined;
        }

        const locations: vscode.Location[] = [];
        if (context.includeDeclaration) {
            locations.push(...this.indexer.getDefinitions(className).map(toLocation));
        }

        for (const usage of await this.indexer.findUsages(className, token)) {
            locations.push(new vscode.Location(
                vscode.Uri.parse(usage.uri),
                new vscode.Range(usage.line, usage.column, usage.line, usage.column + className.length)
            ));
        }
        return locations;
    }

    private classAt(document: vscode.TextDocument, position: vscode.Position): string | undefined {
        if (['css', 'scss', 'sass', 'less'].includes(document.languageId)) {
            const range = document.getWordRangeAtPosition(position, /\.([a-zA-Z0-9_-]+)/);
            return range ? document.getText(range).substring(1) : undefined;
        }
        const moduleRef = getCssModuleReferenceAt(document, position);
        if (moduleRef) {
            return resolveCssModuleDefinitions(this.indexer, moduleRef)?.className ?? moduleRef.property;
        }
        return extractClassAtPosition(document, position);
    }
}

