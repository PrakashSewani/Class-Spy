import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export interface StyleImport {
    uri: vscode.Uri;
    displayPath: string;
}

const STYLE_EXTS = /\.(css|scss|sass|less)$/i;

const STATIC_IMPORT_REGEX = /import\s+(?:(?:[*\s\w{},$]+)\s+from\s+)?['"`]([^'"`]+)['"`]/g;
const DYNAMIC_IMPORT_REGEX = /import\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g;
const REQUIRE_REGEX = /require\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g;
const CSS_IMPORT_REGEX = /@(?:import|use|forward)\s+(?:url\()?\s*['"]([^'"]+)['"]/g;

export function findImportedStylesheets(document: vscode.TextDocument): StyleImport[] {
    const text = document.getText();
    const matches = [
        ...text.matchAll(STATIC_IMPORT_REGEX),
        ...text.matchAll(DYNAMIC_IMPORT_REGEX),
        ...text.matchAll(REQUIRE_REGEX),
        ...text.matchAll(CSS_IMPORT_REGEX),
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
    return STYLE_EXTS.test(importPath.split('?')[0]);
}

export function resolveImportPath(documentUri: vscode.Uri, importPath: string): vscode.Uri | undefined {
    const cleanPath = importPath.split('?')[0];
    if (cleanPath.startsWith('.')) {
        const documentDir = path.posix.dirname(documentUri.path);
        const resolvedPath = path.posix.resolve(documentDir, cleanPath);
        return documentUri.with({ path: resolvedPath });
    }
    return resolveAliasPath(documentUri, cleanPath);
}

// ---------------------------------------------------------------------------
// Path aliases (tsconfig/jsconfig "paths", plus the common "@/" → src/ default)
// ---------------------------------------------------------------------------

interface AliasConfig {
    baseDir: string;
    paths: Array<{ prefix: string; suffix: string; wildcard: boolean; targets: string[] }>;
}

const configCache = new Map<string, AliasConfig | null>();

/** Drop cached tsconfig/jsconfig lookups, e.g. after one of them changes. */
export function clearAliasCache(): void {
    configCache.clear();
}

function resolveAliasPath(documentUri: vscode.Uri, importPath: string): vscode.Uri | undefined {
    if (documentUri.scheme !== 'file') {
        return undefined;
    }

    const docDir = path.dirname(documentUri.fsPath);
    const config = findAliasConfig(docDir);

    if (config) {
        // Longest prefix wins, matching TypeScript's behaviour.
        const sorted = [...config.paths].sort((a, b) => b.prefix.length - a.prefix.length);
        for (const entry of sorted) {
            let captured: string | undefined;
            if (entry.wildcard) {
                if (importPath.startsWith(entry.prefix) && importPath.endsWith(entry.suffix)
                    && importPath.length >= entry.prefix.length + entry.suffix.length) {
                    captured = importPath.slice(entry.prefix.length, importPath.length - entry.suffix.length);
                }
            } else if (importPath === entry.prefix) {
                captured = '';
            }
            if (captured === undefined) {
                continue;
            }
            for (const target of entry.targets) {
                const candidate = path.resolve(config.baseDir, target.replace('*', captured));
                if (fileExists(candidate)) {
                    return vscode.Uri.file(candidate);
                }
            }
        }
    }

    // Vite / Nuxt / many templates alias "@/" and "~/" to <root>/src without a tsconfig entry.
    const shorthand = importPath.match(/^[@~]\/(.*)$/);
    if (shorthand) {
        const folder = vscode.workspace.getWorkspaceFolder(documentUri);
        const roots = [config?.baseDir, folder?.uri.fsPath].filter((r): r is string => !!r);
        for (const root of roots) {
            for (const sub of ['src', '']) {
                const candidate = path.join(root, sub, shorthand[1]);
                if (fileExists(candidate)) {
                    return vscode.Uri.file(candidate);
                }
            }
        }
    }

    return undefined;
}

function fileExists(p: string): boolean {
    try {
        return fs.statSync(p).isFile();
    } catch {
        return false;
    }
}

function findAliasConfig(startDir: string): AliasConfig | null {
    const visited: string[] = [];
    let dir = startDir;
    let found: AliasConfig | null = null;

    for (;;) {
        if (configCache.has(dir)) {
            found = configCache.get(dir) ?? null;
            break;
        }
        visited.push(dir);
        const loaded = loadConfigIn(dir);
        if (loaded) {
            found = loaded;
            break;
        }
        const parent = path.dirname(dir);
        if (parent === dir) {
            break;
        }
        dir = parent;
    }

    for (const v of visited) {
        configCache.set(v, found);
    }
    return found;
}

function loadConfigIn(dir: string): AliasConfig | null {
    for (const name of ['tsconfig.json', 'jsconfig.json']) {
        const file = path.join(dir, name);
        if (!fileExists(file)) {
            continue;
        }
        try {
            const json = parseJsonc(fs.readFileSync(file, 'utf8'));
            const opts = json?.compilerOptions ?? {};
            const paths: Record<string, string[]> | undefined = opts.paths;
            if (!paths || typeof paths !== 'object') {
                continue;
            }
            const baseDir = path.resolve(dir, typeof opts.baseUrl === 'string' ? opts.baseUrl : '.');
            const entries: AliasConfig['paths'] = [];
            for (const [pattern, targets] of Object.entries(paths)) {
                if (!Array.isArray(targets)) {
                    continue;
                }
                const star = pattern.indexOf('*');
                entries.push({
                    prefix: star === -1 ? pattern : pattern.slice(0, star),
                    suffix: star === -1 ? '' : pattern.slice(star + 1),
                    wildcard: star !== -1,
                    targets: targets.filter(t => typeof t === 'string'),
                });
            }
            return { baseDir, paths: entries };
        } catch {
            continue;
        }
    }
    return null;
}

/** Parse JSON that may contain comments and trailing commas (tsconfig style). */
export function parseJsonc(text: string): any {
    let out = '';
    let inString = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inString) {
            out += ch;
            if (ch === '\\') {
                out += text[++i] ?? '';
            } else if (ch === '"') {
                inString = false;
            }
            continue;
        }
        if (ch === '"') {
            inString = true;
            out += ch;
        } else if (ch === '/' && text[i + 1] === '/') {
            while (i < text.length && text[i] !== '\n') { i++; }
            out += '\n';
        } else if (ch === '/' && text[i + 1] === '*') {
            i += 2;
            while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) { i++; }
            i++;
        } else {
            out += ch;
        }
    }
    return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}
