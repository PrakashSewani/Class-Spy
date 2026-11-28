import * as vscode from 'vscode';
import { CssDefinition, CssIndexer } from './cssIndexer';
import { resolveImportPath } from './importResolver';

export interface CssModuleImport {
    /** Local identifier, e.g. `styles` in `import styles from './a.module.css'` */
    name: string;
    uri: vscode.Uri;
}

export interface CssModuleReference {
    module: CssModuleImport;
    /** Property as written: `styles.btnPrimary` → "btnPrimary" */
    property: string;
    range: vscode.Range;
}

const MODULE_PATH = String.raw`[^'"\x60]+\.module\.(?:css|scss|sass|less)`;
const IMPORT_DEFAULT = new RegExp(String.raw`import\s+(?:\*\s+as\s+)?([A-Za-z_$][\w$]*)\s*(?:,\s*\{[^}]*\}\s*)?from\s*['"](${MODULE_PATH})['"]`, 'g');
const IMPORT_REQUIRE = new RegExp(String.raw`(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\(\s*['"](${MODULE_PATH})['"]\s*\)`, 'g');

export function findCssModuleImports(document: vscode.TextDocument): CssModuleImport[] {
    const text = document.getText();
    const result: CssModuleImport[] = [];
    const seen = new Set<string>();
    for (const regex of [IMPORT_DEFAULT, IMPORT_REQUIRE]) {
        for (const m of text.matchAll(regex)) {
            const uri = resolveImportPath(document.uri, m[2]);
            if (!uri || seen.has(m[1])) continue;
            seen.add(m[1]);
            result.push({ name: m[1], uri });
        }
    }
    return result;
}

/**
 * The CSS-module reference under the cursor: `styles.card`, `styles?.card`,
 * `styles['card-title']`.
 */
export function getCssModuleReferenceAt(
    document: vscode.TextDocument,
    position: vscode.Position,
    imports: CssModuleImport[] = findCssModuleImports(document)
): CssModuleReference | undefined {
    if (imports.length === 0) return undefined;
    const byName = new Map(imports.map(i => [i.name, i]));
    const line = document.lineAt(position.line).text;

    const regex = /([A-Za-z_$][\w$]*)\s*(?:\??\.\s*([A-Za-z_$][\w$-]*)|\??\.?\[\s*(['"`])([^'"`]+)\3\s*\])/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(line)) !== null) {
        const module = byName.get(m[1]);
        if (!module) continue;
        const property = m[2] ?? m[4];
        const propStart = m.index + m[0].lastIndexOf(property);
        const propEnd = propStart + property.length;
        if (position.character < m.index || position.character > propEnd) continue;
        return {
            module,
            property,
            range: new vscode.Range(position.line, propStart, position.line, propEnd),
        };
    }
    return undefined;
}

/** `btnPrimary` → `btn-primary`, `btn_primary` stays; tries exact name first. */
export function cssModuleCandidates(property: string): string[] {
    const kebab = property.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    const snake = property.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
    return [...new Set([property, kebab, snake])];
}

/** Class names usable as JS properties of a module: `.btn-primary` → also `btnPrimary`. */
export function cssModuleExportNames(className: string): string[] {
    const camel = className.replace(/[-_]+([a-zA-Z0-9])/g, (_m, c: string) => c.toUpperCase());
    return camel === className ? [className] : [className, camel];
}

export function sameUri(a: string, b: vscode.Uri): boolean {
    if (a === b.toString()) return true;
    try {
        const pa = vscode.Uri.parse(a);
        if (pa.scheme !== b.scheme) return false;
        return process.platform === 'win32'
            ? pa.fsPath.toLowerCase() === b.fsPath.toLowerCase()
            : pa.fsPath === b.fsPath;
    } catch {
        return false;
    }
}

export function resolveCssModuleDefinitions(
    indexer: CssIndexer,
    ref: CssModuleReference
): { className: string; defs: CssDefinition[] } | undefined {
    for (const candidate of cssModuleCandidates(ref.property)) {
        const defs = indexer.getDefinitions(candidate).filter(d => sameUri(d.uri, ref.module.uri));
        if (defs.length > 0) {
            return { className: candidate, defs };
        }
    }
    return undefined;
}

/** Class names defined in the module's stylesheet. */
export function cssModuleClassNames(indexer: CssIndexer, module: CssModuleImport): string[] {
    const exact = indexer.getClassesInFile(module.uri.toString());
    if (exact.length > 0) return exact;
    // Fall back to a URI comparison that tolerates drive-letter casing on Windows.
    const names = new Set<string>();
    for (const cls of indexer.getAllClassNames()) {
        if (indexer.getDefinitions(cls).some(d => sameUri(d.uri, module.uri))) {
            names.add(cls);
        }
    }
    return [...names];
}
