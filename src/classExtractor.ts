import * as vscode from 'vscode';

const CLASS_ATTRS = ['class', 'className', ':class', 'v-bind:class', '[class]', '[ngClass]', 'ng-class'];
const attrRegex = new RegExp(`(?:^|\\s)(?:${CLASS_ATTRS.map(a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\s*=\\s*$`, 'i');
const jsxAttrRegex = new RegExp(`(?:^|\\s)(?:${CLASS_ATTRS.map(a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\s*=\\s*\\{\\s*$`, 'i');

function getUtilityFnNames(): string[] {
    return vscode.workspace.getConfiguration('classSpy').get<string[]>('utilityFunctionNames', ['cn', 'clsx', 'classNames']);
}

export function extractClassList(document: vscode.TextDocument, position: vscode.Position): string[] | undefined {
    const text = document.getText();
    const offset = document.offsetAt(position);

    const fromAttr = extractFromAttribute(text, offset, document);
    if (fromAttr) {
        return fromAttr;
    }

    const fromFn = extractFromUtilityFn(text, offset, document);
    if (fromFn) {
        return fromFn;
    }

    return undefined;
}

/**
 * Returns the specific class token under the cursor, or undefined if none.
 */
export function extractClassAtPosition(document: vscode.TextDocument, position: vscode.Position): string | undefined {
    const classList = extractClassList(document, position);
    if (!classList || classList.length === 0) {
        return undefined;
    }

    const wordRange = document.getWordRangeAtPosition(position, /[a-zA-Z0-9_:/[\]%-]+/);
    if (wordRange) {
        const word = document.getText(wordRange);
        if (classList.includes(word)) {
            return word;
        }
        const match = classList.find(c => c === word || c.startsWith(word) || word.startsWith(c));
        if (match) {
            return match;
        }
    }

    if (classList.length === 1) {
        return classList[0];
    }

    return undefined;
}

function extractFromAttribute(text: string, offset: number, document: vscode.TextDocument): string[] | undefined {
    const quotes = ['"', "'", '`'];
    const candidates: { char: string; pos: number }[] = [];

    for (let i = offset - 1; i >= 0; i--) {
        if (quotes.includes(text[i])) {
            candidates.push({ char: text[i], pos: i });
        }
    }

    if (candidates.length === 0) {
        return undefined;
    }

    for (const candidate of candidates) {
        const quoteLine = document.lineAt(document.positionAt(candidate.pos));
        const beforeInLine = quoteLine.text.substring(0, document.positionAt(candidate.pos).character);

        if (!attrRegex.test(beforeInLine) && !(candidate.char === '`' && jsxAttrRegex.test(beforeInLine))) {
            continue;
        }

        let endPos = -1;
        if (candidate.char === '`') {
            let braceDepth = 0;
            let inInterpolation = false;
            for (let i = candidate.pos + 1; i < text.length; i++) {
                if (!inInterpolation && text[i] === '$' && i + 1 < text.length && text[i + 1] === '{') {
                    inInterpolation = true;
                    braceDepth = 1;
                    i++;
                } else if (inInterpolation) {
                    if (text[i] === '{') { braceDepth++; }
                    else if (text[i] === '}') { braceDepth--; }
                    if (braceDepth === 0) { inInterpolation = false; }
                } else if (text[i] === '`') {
                    endPos = i;
                    break;
                }
            }
        } else {
            for (let i = candidate.pos + 1; i < text.length; i++) {
                if (text[i] === candidate.char) {
                    endPos = i;
                    break;
                }
            }
        }

        if (endPos === -1 || offset > endPos) {
            continue;
        }

        const value = text.substring(candidate.pos + 1, endPos);
        return extractClassesFromString(value, candidate.char);
    }

    return undefined;
}

function extractFromUtilityFn(text: string, offset: number, _document: vscode.TextDocument): string[] | undefined {
    const beforeCursor = text.substring(0, offset);

    let fnName: string | null = null;
    let fnStart = -1;
    for (const name of getUtilityFnNames()) {
        const regex = new RegExp(`\\b${name}\\s*\\(`, 'g');
        let match: RegExpExecArray | null;
        while ((match = regex.exec(beforeCursor)) !== null) {
            fnStart = match.index;
            fnName = name;
        }
    }

    if (!fnName || fnStart === -1) {
        return undefined;
    }

    let parenDepth = 1;
    let fnEnd = -1;
    for (let i = fnStart + fnName.length + 1; i < text.length; i++) {
        if (text[i] === '(') parenDepth++;
        if (text[i] === ')') {
            parenDepth--;
            if (parenDepth === 0) {
                fnEnd = i;
                break;
            }
        }
    }

    if (fnEnd === -1) {
        return undefined;
    }

    if (offset < fnStart || offset > fnEnd) {
        return undefined;
    }

    const fnBody = text.substring(fnStart + fnName.length + 1, fnEnd);
    const relOffset = offset - (fnStart + fnName.length + 1);

    const quotes = ['"', "'", '`'];
    let currentPos = 0;
    while (currentPos < fnBody.length) {
        while (currentPos < fnBody.length && !quotes.includes(fnBody[currentPos])) {
            currentPos++;
        }
        if (currentPos >= fnBody.length) break;

        const q = fnBody[currentPos];
        const strStart = currentPos + 1;
        let strEnd = strStart;
        while (strEnd < fnBody.length && fnBody[strEnd] !== q) {
            strEnd++;
        }

        if (strEnd >= fnBody.length) break;

        if (relOffset >= currentPos && relOffset <= strEnd + 1) {
            const value = fnBody.substring(strStart, strEnd);
            return extractClassesFromString(value, q);
        }

        currentPos = strEnd + 1;
    }

    return undefined;
}

function splitClasses(value: string): string[] {
    return value.split(/\s+/).filter(c => c.length > 0);
}

function extractClassesFromString(value: string, quoteChar: string): string[] {
    if (quoteChar !== '`') {
        return splitClasses(value);
    }

    const classes: string[] = [];
    let currentSegment = '';
    let braceDepth = 0;
    let inInterpolation = false;

    for (let i = 0; i < value.length; i++) {
        const char = value[i];
        if (!inInterpolation && char === '$' && i + 1 < value.length && value[i + 1] === '{') {
            inInterpolation = true;
            braceDepth = 1;
            i++;
            classes.push(...splitClasses(currentSegment));
            currentSegment = '';
        } else if (inInterpolation) {
            if (char === '{') {
                braceDepth++;
            } else if (char === '}') {
                braceDepth--;
            }
            if (braceDepth === 0) {
                classes.push(...extractStringLiteralsFromInterpolation(currentSegment));
                currentSegment = '';
                inInterpolation = false;
            } else {
                currentSegment += char;
            }
        } else {
            currentSegment += char;
        }
    }

    classes.push(...splitClasses(currentSegment));
    return classes;
}

function extractStringLiteralsFromInterpolation(text: string): string[] {
    const classes: string[] = [];
    const regex = /['"`]([^'"`\s]+)['"`]/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
        classes.push(...splitClasses(match[1]));
    }
    return classes;
}
