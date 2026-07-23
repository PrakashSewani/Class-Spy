import * as vscode from 'vscode';
import { CssDefinition } from './cssIndexer';
import { findImportedStylesheets } from './importResolver';

/**
 * Sort CSS definitions by relevance to the current document:
 * 1. Same file
 * 2. Stylesheets imported by the current file
 * 3. Everything else (alphabetical by URI)
 */
export function sortDefinitionsByRelevance(
    defs: CssDefinition[],
    document: vscode.TextDocument
): CssDefinition[] {
    const currentUri = document.uri.toString();
    const imports = findImportedStylesheets(document);
    const importUris = new Set(imports.map(i => i.uri.toString()));

    return [...defs].sort((a, b) => {
        const score = (d: CssDefinition) => {
            if (d.uri === currentUri) return 0;
            if (importUris.has(d.uri)) return 1;
            return 2;
        };
        const sa = score(a);
        const sb = score(b);
        if (sa !== sb) return sa - sb;
        return a.uri.localeCompare(b.uri);
    });
}
