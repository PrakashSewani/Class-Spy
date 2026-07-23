import * as vscode from 'vscode';
import * as path from 'path';

export interface StyleImport {
    uri: vscode.Uri;
    displayPath: string;
}

const STYLE_EXTS = /\.(css|scss|sass|less)$/i;

const STATIC_IMPORT_REGEX = /import\s+(?:(?:[*\s\w{},$]+)\s+from\s+)?['"`]([^'"`]+)['"`]/g;
const DYNAMIC_IMPORT_REGEX = /import\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g;

export function findImportedStylesheets(document: vscode.TextDocument): StyleImport[] {
    const text = document.getText();
    const matches = [
        ...text.matchAll(STATIC_IMPORT_REGEX),
        ...text.matchAll(DYNAMIC_IMPORT_REGEX)
    ];

    const results: StyleImport[] = [];
    const seen = new Set<string>();

    for (const match of matches) {
        const importPath = match[1];
        if (!isStylePath(importPath)) {
            continue;
        }

        const resolved = resolveImportPath(document.uri, importPath);
        if (!resolved) {
            continue;
        }

        const key = resolved.toString();
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);

        results.push({
            uri: resolved,
            displayPath: vscode.workspace.asRelativePath(resolved)
        });
    }

    return results;
}

export function isStylePath(importPath: string): boolean {
    return STYLE_EXTS.test(importPath);
}

export function resolveImportPath(documentUri: vscode.Uri, importPath: string): vscode.Uri | undefined {
    if (!importPath.startsWith('.')) {
        // TODO: support package and path-alias resolution
        return undefined;
    }

    const documentDir = path.posix.dirname(documentUri.path);
    const resolvedPath = path.posix.resolve(documentDir, importPath);
    return documentUri.with({ path: resolvedPath });
}
